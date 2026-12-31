import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { countNumbers, modelBands, modelName, modelsIn, pullsWith, readCounted, readPull, readRun, sameModel, type Counted, type GithubNumbers } from './github';
import { catchUp, githubNumbers, isKey, listen, merged, take, tell } from './github-live';
import { LOCALES } from './i18n/config';
import { getGithubDict } from './i18n/github';

const at = (iso: string) => Date.parse(iso) / 1000;
const file = {
	counted: at('2026-12-29T00:25:00Z'),
	first: '2026-11-20',
	before: { merged: 100, people: [{ login: 'someone', id: 1, merged: 90 }], models: [{ day: '2026-11-20', models: { none: 2.5 } }] },
	pulls: [
		[10, at('2026-12-28T10:00:00Z'), at('2026-12-28T10:30:00Z'), 'someone', 1, ['a', 'b']],
		[11, at('2026-12-28T10:00:00Z'), at('2026-12-28T11:00:00Z'), '', 0, []],
	],
	runs: [
		[1, at('2026-12-28T10:00:00Z'), 1, 12],
		[2, at('2026-12-28T10:00:00Z'), 1, 1],
		[3, at('2026-12-28T10:00:00Z'), 0, 40],
	],
};
const pullOf = (number: number, mergedAt: string | null, body = 'AI-Models: b') => ({
	number,
	created_at: '2026-12-29T09:00:00Z',
	merged_at: mergedAt,
	updated_at: mergedAt,
	body,
	user: { login: 'newcomer', id: 2, type: 'User' },
});
const runOf = (id: number, conclusion = 'success') => ({
	id,
	path: '.github/workflows/rig.yml',
	event: 'pull_request',
	status: 'completed',
	conclusion,
	created_at: '2026-12-29T09:00:00Z',
	run_started_at: '2026-12-29T09:00:00Z',
	updated_at: '2026-12-29T09:20:30Z',
});

test('reads the list, and nothing when a part is missing or wrong', () => {
	const c = readCounted(file);
	assert.equal(c?.pulls[0].login, 'someone');
	assert.deepEqual(c?.runs[2], { id: 3, started: file.runs[2][1], passed: false, minutes: 40 });
	for (const wrong of [
		null,
		'x',
		{},
		{ ...file, first: '29.12.2026' },
		{ ...file, pulls: [] },
		{ ...file, pulls: [null] },
		{ ...file, pulls: [[1, 2, 3, 'a/b', 1, []]] },
		{ ...file, pulls: [[1, 2, 3, 'a', 1, ['<b>']]] },
		{ ...file, runs: [[1, 2, 3]] },
		{ ...file, before: { ...file.before, models: [{ day: '2026-12-28', models: { a: 0 } }] } },
	]) {
		assert.equal(readCounted(wrong), null);
	}
});

test('counts up to now', () => {
	const n = countNumbers(readCounted(file) as Counted, at('2026-12-29T12:00:00Z'));
	assert.equal(n.merged, 102);
	assert.deepEqual(n.week, { merged: 2, minutes: 60 });
	assert.deepEqual(n.ci, { passed: 2, failed: 1, minutes: 12, slow: 12 }, 'the short run counts as passed, not as a time');
	assert.equal(n.days.length, 28);
	assert.deepEqual(n.days.slice(-2), [{ day: '2026-12-28', merged: 2 }, { day: '2026-12-29', merged: 0 }]);
	assert.equal(n.hours[10], 1, 'Monday at 10');
	assert.equal(n.hours[11], 1, 'Monday at 11');
	assert.deepEqual(n.models, [{ day: '2026-11-20', models: { none: 2.5 } }, { day: '2026-12-28', models: { a: 0.5, b: 0.5 } }]);
	assert.deepEqual(n.people, [{ login: 'someone', id: 1, merged: 91 }], 'without the bot');
	assert.equal(countNumbers(readCounted(file) as Counted, at('2027-01-05T12:00:00Z')).week.merged, 0, 'a week later');
});

test('reads the models a pull request names, as tools/github_stats.calx does', () => {
	assert.deepEqual(modelsIn('AI-Models: gpt-5.4\n\nText\n\nai-models: Claude Opus 5.6, openai/gpt-6.3-astra, claude-opus-5-6\r\n'), ['claude-opus-5-6', 'gpt-6-3-astra']);
	assert.deepEqual(modelsIn('AI-Models: None'), ['none']);
	assert.deepEqual(modelsIn('AI-Models:\nText'), []);
	assert.deepEqual(modelsIn('No line'), []);
});

test("reads GitHub's own pull requests and runs", () => {
	assert.equal(readPull(pullOf(1, null)), null, 'closed without a merge');
	assert.equal(readPull({ ...pullOf(1, '2026-12-29T10:00:00Z'), user: { login: 'x[bot]', id: 3, type: 'Bot' } })?.login, '');
	assert.equal(readRun(runOf(1))?.minutes, 20);
	assert.equal(readRun(runOf(1, 'cancelled')), null);
	assert.equal(readRun({ ...runOf(1), event: 'push' }), null);
	assert.equal(readRun({ ...runOf(1), path: '.github/workflows/panel.yml' }), null);
});

test('puts newer ones in, and leaves out what the sums hold already', () => {
	const c = readCounted(file) as Counted;
	const pull = (number: number, day: string) => ({ pull: { number, opened: at(day), merged: at(day), login: '', id: 0, models: [], title: '' } });
	assert.deepEqual(merged(c, [pull(10, '2026-12-28T12:00:00Z'), pull(12, '2026-12-29T12:00:00Z'), pull(1, '2026-11-20T12:00:00Z')]).pulls.map((p) => p.number), [10, 11, 12]);
});

test('takes only the key with the right hash', () => {
	const hash = createHash('sha256').update('k').digest('hex');
	assert.ok(isKey('k', hash));
	assert.ok(!isKey('x', hash));
	assert.ok(!isKey(null, hash));
	assert.ok(!isKey('k'));
});

test('counts what the webhook says and what was missed, and tells the open pages', async () => {
	const real = globalThis.fetch;
	let away = true, asked = 0;
	globalThis.fetch = (async (url: string) => {
		if (away) return new Response('busy', { status: 503 });
		if (url.includes('raw.githubusercontent.com')) return Response.json(file);
		asked++;
		if (url.includes('/pulls?')) return Response.json([pullOf(20, '2026-12-29T09:30:00Z'), pullOf(12, '2026-12-29T09:30:00Z', 'AI-Models: old')]);
		return Response.json({ workflow_runs: [runOf(4)] });
	}) as unknown as typeof fetch;
	const repository = { full_name: 'ellipog/calcite' };
	try {
		assert.equal(await githubNumbers(), null);
		away = false;
		const before = await githubNumbers();
		assert.equal(before?.numbers.merged, 102);

		const told: string[] = [];
		const end = listen({ send: (v) => told.push(v), close: () => {} });
		assert.ok(take('pull_request', { action: 'closed', repository, pull_request: pullOf(12, '2026-12-29T09:30:00Z') }));
		assert.ok(take('workflow_run', { action: 'completed', repository, workflow_run: runOf(5, 'failure') }));
		assert.ok(!take('pull_request', { action: 'opened', repository, pull_request: pullOf(13, null) }));
		assert.ok(!take('pull_request', { action: 'closed', repository: { full_name: 'x/y' }, pull_request: pullOf(14, '2026-12-29T09:30:00Z') }));
		assert.ok(!take('ping', { repository }));
		tell();
		const now = await githubNumbers();
		assert.equal(now?.numbers.merged, 103);
		assert.notEqual(now?.version, before?.version);
		assert.deepEqual(told, [now?.version]);
		end?.();

		await catchUp();
		await catchUp();
		assert.equal(asked, 2, 'asked once');
		const all = await githubNumbers();
		assert.equal(all?.numbers.merged, 104);
		assert.ok(!all?.numbers.models.some((d) => 'old' in d.models), "the webhook's own is kept");

		away = true;
		assert.equal((await githubNumbers())?.numbers.merged, 104, 'the last list stays when GitHub is away');
	} finally {
		globalThis.fetch = real;
	}
});

test('counts a model once, however it is named', () => {
	assert.equal(sameModel('gemini-4-neon-high'), 'gemini-neon');
	assert.equal(sameModel('gemini-4-helium'), 'gemini-helium');
	for (const id of ['gpt-6-3-astra', 'gemini-neon', 'gemini-3-5-pro', 'high', 'none']) assert.equal(sameModel(id), id);
	assert.deepEqual(readPull(pullOf(1, '2026-12-29T10:00:00Z', 'AI-Models: Gemini Neon, gemini-4-neon-high, gpt-5.4'))?.models, ['gemini-neon', 'gpt-5-4']);
	const c = readCounted({
		...file,
		before: { ...file.before, models: [{ day: '2026-11-20', models: { 'gemini-neon': 1.5, 'gemini-4-neon': 1 } }] },
		pulls: [[10, at('2026-12-28T10:00:00Z'), at('2026-12-28T10:30:00Z'), '', 0, ['gemini-helium', 'gemini-4-helium']]],
	});
	assert.deepEqual(c?.before.models[0].models, { 'gemini-neon': 2.5 });
	assert.deepEqual(c?.pulls[0].models, ['gemini-helium']);
});

test('names a model from its id', () => {
	assert.equal(modelName('claude-opus-5-6'), 'Claude Opus 5.6');
	assert.equal(modelName('gpt-6-3-astra'), 'GPT 6.3 Astra');
	assert.equal(modelName('deepseek-v4-1-flash'), 'DeepSeek V4.1 Flash');
	assert.equal(modelName('new-model-7'), 'New Model 7');
});

test('fills every day, with the least used models together', () => {
	const days: GithubNumbers['models'] = [
		{ day: '2026-12-28', models: { a: 6, b: 2, c: 1, d: 1 } },
		{ day: '2026-12-29', models: { b: 5 } },
	];
	const { bands, shares } = modelBands(days, 2);
	assert.deepEqual(bands, ['b', 'a', null]);
	for (const s of shares) assert.ok(Math.abs(s.reduce((x, v) => x + v, 0) - 1) < 1e-9);
	assert.ok(Math.abs(shares[0][2] - 0.2) < 1e-9);
	assert.deepEqual(shares[1], [1, 0, 0]);
	assert.deepEqual(modelBands(days, 3).bands, ['b', 'a', 'c', 'd']);
	const also = modelBands(days, 1, 'd');
	assert.deepEqual(also.bands, ['b', 'd', null], 'a picked one has its own band');
	assert.ok(Math.abs(also.shares[0][1] - 0.1) < 1e-9);
	assert.deepEqual(modelBands(days, 2, 'b').bands, ['b', 'a', null]);
	assert.deepEqual(modelBands(days, 2, 'gone').bands, ['b', 'a', null]);
});

test('every language has the same text, with the same values in it', () => {
	const texts = (v: unknown): string[] => (typeof v === 'string' ? [v] : Object.values(v as object).flatMap(texts));
	const fields = (t: string) => [...t.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
	const english = texts(getGithubDict('en'));
	for (const locale of LOCALES) {
		const said = texts(getGithubDict(locale));
		assert.equal(said.length, english.length, locale);
		said.forEach((t, i) => {
			assert.ok(t.trim(), `${locale}: ${english[i]}`);
			assert.deepEqual(fields(t), fields(english[i]), `${locale}: ${t}`);
		});
	}
});

test("lists a model's pull requests, newest first", () => {
	const now = at('2026-12-29T12:00:00Z');
	const c = readCounted({
		...file,
		pulls: [
			[9, at('2026-11-28T10:00:00Z'), at('2026-11-28T10:30:00Z'), 'someone', 1, ['b'], 'Too old'],
			...file.pulls,
			[12, at('2026-12-29T09:00:00Z'), at('2026-12-29T10:00:00Z'), 'someone', 1, ['b'], 'Say "hi"'],
		],
	}) as Counted;
	assert.deepEqual(pullsWith(c.pulls, 'b', 1, now), { total: 2, pulls: [{ number: 12, title: 'Say "hi"', login: 'someone', merged: at('2026-12-29T10:00:00Z') }] });
	assert.deepEqual(pullsWith(c.pulls, 'b', 9, now).pulls.map((p) => [p.number, p.title]), [[12, 'Say "hi"'], [10, '']]);
	assert.deepEqual(countNumbers(c, now).named, { a: 1, b: 2 });
	assert.equal(readPull({ ...pullOf(1, '2026-12-29T10:00:00Z'), title: 'Add it' })?.title, 'Add it');
});
