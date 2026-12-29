// Optional end-to-end checks. This always creates its own loopback server and data.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { once } from 'node:events';
import { createRequire } from 'node:module';
import { forumServer } from './server.mjs';
const { chromium } = createRequire(import.meta.url)('playwright-core');

async function setup(t) {
	const dir = mkdtempSync(join(tmpdir(), 'calcite-web-'));
	const server = forumServer(join(dir, 'data.json')).listen(0, '127.0.0.1');
	await once(server,'listening');
	const url = 'http://127.0.0.1:' + server.address().port;
	const browser = await chromium.launch({channel:'chrome'});
	const context = await browser.newContext({baseURL:url});
	const errors = [];
	context.on('page', p => p.on('pageerror', e => errors.push(e.message)));
	context.on('request', request => {
		if (new URL(request.url()).origin !== url) errors.push('External request to ' + request.url());
	});
	context.setDefaultTimeout(5000);
	t.after(async () => {
		await browser.close();
		await new Promise(resolve => server.close(resolve));
		rmSync(dir, {recursive:true});
		assert.deepEqual(errors, []);
	});
	return context;
}

async function account(page, id, label) {
	await page.click('.account');
	await page.click('[data-user=' + id + ']');
	await page.locator('.account').filter({hasText:label}).waitFor();
}
test('A plugin question stays connected to its version, linked answer, search and alerts across tabs', async t => {
	const context = await setup(t);
	const p = await context.newPage();
	await p.goto('/plugins/calcentials');
	await p.selectOption('#release','0.4.0');
	await p.click('[data-action=new]');
	assert.equal(await p.inputValue('#create [name=version]'), '0.4.0');
	await p.fill('[name=title]', 'Hva skjer med /homes?');
	await p.locator('.similar a').first().waitFor();
	await p.fill('#create textarea', 'Prøve <b>ikke HTML</b>');
	await p.keyboard.press('Escape');
	await p.click('[data-action=new]');
	assert.equal(await p.inputValue('#create textarea'), 'Prøve <b>ikke HTML</b>');
	await p.click('#create button.primary');
	await p.waitForURL(/trad=/);
	await p.locator('.post p').filter({ hasText: '<b>ikke HTML</b>' }).waitFor();
	const id = new URL(p.url()).searchParams.get('trad');
	await p.goto('/forum');
	const other = await context.newPage();
	await other.goto('/discord');
	await account(other,'eik','Eik');
	await other.locator('.embed a').first().click();
	await other.waitForURL('**/forum/'+id);
	await other.fill('#reply-body','Det finner du i innstillingene.');
	await other.click('#reply button.primary');
	await other.locator('.role').filter({hasText:'Utvikler'}).waitFor();
	await p.bringToFront();
	await p.locator('.bell b').waitFor();
	await p.click('.bell');
	await p.locator('.listing').first().click();
	await p.click('[data-action=solve]');
	await p.locator('.best').waitFor();
	await p.goto('/forum');
	await p.click('[data-tab=solved]');
	await p.fill('#search','innstillingene 0.4.0');
	await p.locator('.thread-row mark').first().waitFor();
	assert.equal(await p.locator('.topic').count(),1);
	await p.click('.thread-row');
	await p.locator('.best.linked-post').waitFor();
	await p.click('.back');
	assert.equal(await p.inputValue('#search'),'innstillingene 0.4.0');
	assert.equal(await p.getAttribute('[data-tab=solved]','aria-pressed'),'true');
});
test('Recover a lost response without duplicates and keep a second user’s draft intact', async t => {
	const context = await setup(t);
	const p = await context.newPage();
	const other = await context.newPage();
	await p.goto('/forum/1');
	await other.goto('/forum/1');
	await account(other,'ada','Ada');
	await other.fill('#reply-body', 'Uferdig utkast');
	await p.bringToFront();
	await p.click('#post-2 [data-action=respond]');
	await p.fill('#reply-body','Direkte svar til utvikleren');
	await p.route('**/api?user=gustav', async route => {
		if (route.request().method() !== 'POST') return route.continue();
		await route.fetch();
		await route.abort();
	}, {times:1});
	await p.click('#reply button.primary');
	await p.waitForSelector('#notice.error');
	await p.reload();
	assert.equal(await p.inputValue('#reply-body'),'Direkte svar til utvikleren');
	await p.click('#reply button.primary');
	await p.locator('.parent[href="#post-2"]').waitFor();
	assert.equal(await p.locator('.post p').filter({hasText:'Direkte svar til utvikleren'}).count(),1);
	await other.bringToFront();
	assert.equal(await other.inputValue('#reply-body'),'Uferdig utkast');
	await other.reload();
	assert.equal(await other.inputValue('#reply-body'),'Uferdig utkast');
	await account(other,'eik','Eik');
	await other.goto('/varsler');
	await other.locator('.listing').first().waitFor();
	assert.equal(await other.locator('.listing').count(),1);
});
test('Mobile quick comments, inline replies, guest access and moderation', async t => {
	const context = await setup(t);
	const p = await context.newPage();
	await p.setViewportSize({width:360,height:780});
	for (const route of ['/plugins/calcentials','/guider/oppdatere','/utgivelser/1.1.0']) {
		await p.goto(route);
		await p.fill('#comment-body','En kommentar om ' + route);
		await p.click('#comment button');
		const row = p.locator('.topic').filter({hasText:'En kommentar om ' + route});
		await row.locator('.expand').click();
		await p.fill('#quick textarea','Svar i listen');
		await p.press('#quick textarea','Control+Enter');
		await row.locator('.short-reply').filter({hasText:'Svar i listen'}).waitFor();
	}
	await p.goto('/forum/1');
	await p.click('#post-2 [data-action=report]');
	await p.fill('#report textarea','En lokal test');
	await p.click('#report button');
	await p.getByText('Rapportert',{exact:true}).waitFor();
	await account(p,'liv','Liv');
	await p.click('[href="/moderering"]');
	await p.click('.report a');
	await p.click('#post-2 [data-action=moderate]');
	await p.getByText('Vis igjen',{exact:true}).waitFor();
	await account(p,'guest','Logg inn');
	await p.locator('.post').first().waitFor();
	assert.equal(await p.locator('#post-2,#reply').count(),0);
	await account(p,'liv','Liv');
	await p.click('#post-2 [data-action=moderate]');
	await p.getByText('Skjul',{exact:true}).first().waitFor();
	await p.goto('/forum');
	await p.click('[data-action=filters]');
	await p.selectOption('#sortFilter','votes');
	await p.locator('.topic').first().getByText('Forslag',{exact:true}).waitFor();
	for (const width of [320,390,590,768,871,1051,1360]) {
		await p.setViewportSize({width,height:850});
		for (const path of ['/forum','/plugins/calcentials','/forum/1','/discord']) {
			await p.goto(path);
			await p.waitForSelector('h1');
			await p.evaluate(() => document.fonts.ready);
			const overflow = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
			assert.ok(overflow <= 1, path + ' at width ' + width);
		}
	}
});

test('A filtered comment keeps the plugin version, renders code literally and links back to its post', async t => {
	const context = await setup(t);
	await context.grantPermissions(['clipboard-read','clipboard-write']);
	const p = await context.newPage();
	await p.goto('/plugins/calcentials');
	await p.selectOption('#release','0.4.0');
	const code = '<tag> & tekst\nmenus = false';
	const fence = String.fromCharCode(96).repeat(3);
	await p.fill('#comment-body', 'Et eksempel\n' + fence + 'toml\n' + code + '\n' + fence);
	await p.click('#comment button');
	const row = p.locator('.topic').filter({hasText:'Et eksempel'});
	await row.waitFor();
	assert.equal(await row.locator('.version').innerText(),'v0.4.0');
	await row.locator('a.thread-row').click();
	await p.click('[data-action=copy-code]');
	await p.getByText('Koden er kopiert.').waitFor();
	assert.equal(await p.evaluate(() => navigator.clipboard.readText()),code);
	assert.equal(await p.locator('tag').count(),0);
	await p.click('[data-action=permalink]');
	await p.getByText('Lenken er kopiert.').waitFor();
	const link = await p.evaluate(() => navigator.clipboard.readText());
	await p.goto(link);
	await p.locator('.post.linked-post').waitFor();
});

test('Votes, editing and following persist, including an independently saved inline draft', async t => {
	const context = await setup(t);
	const p = await context.newPage();
	await p.goto('/forum');
	await p.click('[data-id="5"]');
	await p.fill('#quick textarea','Ikke ferdig med dette ennå');
	await p.click('#quick a');
	await p.click('[data-action=vote]');
	await p.waitForSelector('[data-action=vote][aria-pressed=true]');
	await p.click('[data-action=follow]');
	await p.waitForSelector('[data-action=follow][aria-pressed=true]');
	await p.fill('#reply-body','Et svar');
	await p.click('#reply .primary');
	await p.click('[data-action=edit]');
	await p.fill('#edit textarea','Et redigert svar');
	await p.click('#edit button.primary');
	await p.getByText('Et redigert svar',{exact:true}).waitFor();
	await p.goto('/forum?vis=following');
	await p.click('[data-id="5"]');
	assert.equal(await p.inputValue('#quick textarea'),'Ikke ferdig med dette ennå');
	await p.click('#quick a');
	await p.waitForSelector('[data-action=vote][aria-pressed=true]');
	await p.click('[data-action=vote]');
	await p.waitForSelector('[data-action=vote][aria-pressed=false]');
});
