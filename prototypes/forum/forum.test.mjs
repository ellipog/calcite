import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { once } from 'node:events';
import { seed } from './data.mjs';
import { findTopics, similar } from './topics.mjs';
import { apply, view, InputError } from './forum.mjs';
import { forumServer } from './server.mjs';

const topic = { action: 'create', title: 'Ny tråd', text: 'Hvordan gjør jeg dette?', kind: 'Spørsmål', area: 'calcentials', version: '0.4.0' };

test('A direct comment is a single forum thread with an automatically updated preview', () => {
	const state = seed();
	const thread = apply(state, 'ada', { action: 'comment', area: 'calcentials', text: 'Hei!' });
	assert.equal(view(state, 'guest').threads[0].title, 'Hei!');
	apply(state, 'ada', { action: 'edit', thread, original: 'Hei!', text: 'Hei igjen!' });
	apply(state, 'eik', { action: 'reply', thread, text: 'Hei på deg.' });
	const posted = view(state, 'guest').threads.filter(t => t.id === thread);
	assert.equal(posted.length, 1);
	assert.equal(posted[0].area, 'calcentials');
	assert.equal(posted[0].title, 'Hei igjen!');
	assert.equal(posted[0].comments.length, 1);
});

test('A single plugin discussion is shared, solved and reported across test roles', () => {
	const state = seed();
	const thread = apply(state, 'gustav', topic);
	const get = user => view(state, user).threads.find(t => t.id === thread);
	assert.equal(get('guest').version, topic.version);
	assert.equal(get('gustav').following, true);
	apply(state, 'ada', { action: 'follow', thread });
	const comment = apply(state, 'eik', { action: 'reply', thread, text: 'Se i menyen.' });
	assert.equal(view(state, 'gustav').notices[0].comment, comment);
	assert.equal(view(state, 'ada').notices.length, 1);
	assert.equal(view(state, 'eik').notices.length, 0);
	apply(state, 'gustav', { action: 'read', thread });
	assert.equal(view(state, 'gustav').notices[0].read, true);
	assert.equal(view(state, 'ada').notices[0].read, false);
	const solve = { action: 'solve', thread, comment };
	assert.throws(() => apply(state, 'ada', solve), InputError);
	apply(state, 'gustav', solve);
	assert.equal(get('guest').solution, comment);
	apply(state, 'eik', solve);
	assert.equal(get('guest').solution, undefined);
	apply(state, 'eik', solve);
	const report = { action: 'report', thread, comment, reason: 'Test' };
	apply(state, 'ada', report);
	assert.throws(() => apply(state, 'ada', report), InputError);
	assert.equal(view(state, 'eik').reports.length, 0);
	assert.equal(view(state, 'liv').reports.length, 1);
	const moderate = { action: 'moderate', thread, comment };
	assert.throws(() => apply(state, 'eik', moderate), InputError);
	apply(state, 'liv', moderate);
	assert.equal(get('guest').solution, undefined);
	assert.equal(get('guest').comments.length, 0);
	assert.equal(view(state, 'liv').reports.length, 0);
	assert.equal(view(state, 'ada').notices.length, 0);
	apply(state, 'liv', moderate);
	assert.equal(get('guest').comments.length, 1);
	apply(state, 'liv', { action: 'moderate', thread });
	assert.equal(get('guest'), undefined);
	assert.throws(() => apply(state, 'gustav', { action: 'reply', thread, text: 'Test' }), InputError);
});

test('Guests, invalid versions, foreign replies, stale edits and ineligible votes are rejected', () => {
	const state = seed();
	assert.throws(() => apply(state, 'guest', topic), InputError);
	for (const invalid of [{ area: '__proto__' }, { title: '  ' }, { text: 'x'.repeat(4001) }, { area: 'drift' }, { version: '5.0' }]) {
		assert.throws(() => apply(state, 'gustav', { ...topic, ...invalid }), InputError);
	}
	const thread = apply(state, 'gustav', topic);
	assert.throws(() => apply(state, 'gustav', { action: 'solve', thread, comment: 2 }), InputError);
	assert.throws(() => apply(state, 'gustav', { action: 'vote', thread }), InputError);
	const edit = { action: 'edit', thread, original: topic.text, text: 'Oppdatert' };
	assert.throws(() => apply(state, 'ada', edit), InputError);
	apply(state, 'gustav', edit);
	assert.throws(() => apply(state, 'gustav', edit), InputError);
});

test('Guides and release discussions allow replies, unfollowing and one vote per member on suggestions', () => {
	for (const area of ['installere', '1.1.0']) {
		const state = seed();
		const thread = apply(state, 'gustav', { ...topic, area, kind: 'Forslag', version: '' });
		apply(state, 'gustav', { action: 'follow', thread });
		apply(state, 'eik', { action: 'reply', thread, text: 'Fint forslag' });
		assert.equal(view(state, 'gustav').notices.length, 0);
		for (const expected of [1, 0]) {
			apply(state, 'eik', { action: 'vote', thread });
			assert.equal(view(state, 'guest').threads[0].votes, expected);
		}
	}
});

test('Loopback HTTP rejects foreign writes and preserves simultaneous comments across restarts', async t => {
	const directory = mkdtempSync(join(tmpdir(), 'forum-test-'));
	let server, url;
	const start = async () => {
		server = forumServer(join(directory, 'state.json')).listen(0, '127.0.0.1');
		await once(server, 'listening');
		url = 'http://127.0.0.1:' + server.address().port;
	};
	const stop = () => new Promise(resolve => server.close(resolve));
	t.after(async () => { await stop(); rmSync(directory, { recursive: true }); });
	await start();
	const post = (body, origin = url) => fetch(url + '/api?user=ada', {
		method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json', Origin: origin },
	});
	assert.equal((await post(topic, 'https://example.org')).status, 403);
	assert.equal((await post({ ...topic, title: '' })).status, 400);
	const { result: thread } = await (await post(topic)).json();
	await Promise.all(['En', 'To'].map(async text => assert.equal((await post({ action: 'reply', thread, text })).status, 200)));
	await stop();
	await start();
	const saved = await (await fetch(url + '/api')).json();
	assert.deepEqual(saved.threads[0].comments.map(c => c.text).sort(), ['En', 'To']);
	assert.equal(saved.threads.length, seed().threads.length + 1);
	for (const path of ['/forum', '/plugins/calcentials', '/app.js', '/forum.css', '/guider/installere', '/utgivelser/1.1.0', '/discord']) assert.equal((await fetch(url + path)).status, 200);
	assert.equal((await fetch(url + '/server.mjs')).status, 404);
});

test('Repeating a write after a lost response creates one post and one alert', () => {
	const db = seed();
	for (const action of ['create', 'comment']) {
		const body = { ...topic, action, nonce: action + '-same-submission' };
		const thread = apply(db, 'ada', body);
		assert.equal(apply(db, 'ada', body), thread);
		const answer = { action: 'reply', thread, nonce: action + '-reply-after-restart', text: 'Hei' };
		const id = apply(db, 'eik', answer);
		const restored = JSON.parse(JSON.stringify(db));
		assert.equal(apply(restored, 'eik', answer), id);
		const page = view(restored, 'ada');
		assert.equal(page.threads.find(t => t.id === thread).comments.length, 1);
		assert.equal(page.notices.filter(n => n.thread === thread).length, 1);
		assert.equal(JSON.stringify(page).includes('nonce'), false);
		assert.notEqual(apply(restored, 'mia', answer), id);
	}
});

test('Repeated decisions in different tabs converge on the requested status', () => {
	const db = seed();
	const thread = apply(db, 'ada', topic);
	const comment = apply(db, 'eik', { action: 'reply', thread, text: 'Test' });
	const another = apply(db, 'eik', { action: 'reply', thread, text: 'Et annet svar' });
	const proposal = apply(db, 'ada', { ...topic, kind:'Forslag' });
	for (let i = 0; i < 2; i++) {
		apply(db, 'gustav', { action: 'follow', thread, enabled:true });
		apply(db, 'gustav', { action: 'vote', thread: proposal, enabled:true });
		apply(db, 'ada', { action: 'solve', thread, comment, enabled:true });
	}
	const item = id => view(db, 'gustav').threads.find(t => t.id === id);
	assert.equal(item(thread).following, true);
	assert.equal(item(proposal).votes, 1);
	assert.equal(item(thread).solution, comment);
	apply(db, 'ada', { action:'solve', thread, comment: another, enabled:true });
	apply(db, 'ada', { action:'solve', thread, comment, enabled:false });
	assert.equal(item(thread).solution, another);
	for (let i = 0; i < 2; i++) apply(db, 'liv', {action:'moderate', thread, comment: another, enabled:true});
	assert.equal(item(thread).comments.length, 1);
	assert.equal(item(thread).solution, undefined);
});

test('A direct response alerts the recipient once, honors visibility and only marks seen alerts read', () => {
	const db = seed();
	const thread = apply(db, 'ada', topic);
	const parent = apply(db, 'eik', { action:'reply', thread, text:'Test' });
	const body = {action:'reply', thread, text:'Enig', parent};
	const first = apply(db, 'gustav', body);
	apply(db, 'eik', {action:'follow', thread, enabled:true});
	apply(db, 'mia', body);
	apply(db, 'eik', {action:'read', thread, through:first});
	assert.deepEqual(view(db, 'eik').notices.map(n => n.read), [false,true]);
	assert.throws(() => apply(db,'mia',{...body,thread:1}), InputError);
	apply(db,'liv',{action:'moderate',thread,comment:parent,enabled:true});
	assert.throws(() => apply(db,'mia',body), InputError);
	apply(db,'liv',{action:'moderate',thread,enabled:true});
	assert.equal(view(db,'eik').notices.length,0);
});


test('Search identifies a matching response, hides moderated content and combines versions, participation and sorting', () => {
	const db = seed();
	const state = () => view(db, 'gustav');
	const find = (params, area) => findTopics(state(), area, null, new URLSearchParams(params));
	const [result] = find({q:'false Calcentials v0.5.0'});
	assert.equal(result.source.id, result.t.solution);
	assert.equal(find({versjon:'0.4.0',vis:'waiting'}, 'calcentials').length, 1);
	assert.equal(find({sort:'votes'})[0].t.kind, 'Forslag');
	assert.equal(find({vis:'mine'})[0].t.author, 'gustav');
	assert.equal(similar(state().threads,'calcentials','Hvordan bruke /homes?')[0].id, result.t.id);
	apply(db, 'liv', {action:'moderate', thread:result.t.id, comment:result.source.id, enabled:true});
	assert.equal(find({q:'menus'}).length,0);
	assert.ok(find({q:'Calcentials'}).every(x => !x.excerpt.includes('menus')));
	apply(db, 'liv', {action:'moderate', thread:result.t.id, enabled:true});
	assert.equal(similar(state().threads,'calcentials','/homes').length,0);
});
