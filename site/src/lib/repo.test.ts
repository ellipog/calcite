import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LOCALES } from './i18n/config';
import { decisionFile, decisionRows, decisions, docs, phases, samples, writtenDates } from './repo';

const PLAN = `| Phase | Builds | Gate |
| --- | --- | --- |
| 0 | A socket | It answers |
| 1 | A world | It loads |
| 2 | Mobs | They walk |

## Phase 0: Socket

- **P0.1** Open it.
- [x] **G0.1** It answers.

## Phase 1: World

- [x] **G1.1** It loads.
- [ ] **G1.2** It saves.

## Phase 2: Mobs

- [x] **G2.1** They walk.
`;

test('a phase of the plan has passed once every gate before and in it is ticked', () => {
	const states = (plan: string) => phases(plan).phases.map((p) => p.state);
	assert.equal(phases(PLAN).passed, 0);
	assert.deepEqual(states(PLAN), ['done', 'now', 'next']);
	assert.deepEqual(phases(PLAN).phases[1].gates.map((g) => g.done), [true, false]);
	assert.deepEqual(phases(PLAN).phases[0].tasks, [{ id: 'P0.1', text: 'Open it.' }]);
	const all = PLAN.replace('[ ]', '[x]');
	assert.equal(phases(all).passed, 2);
	assert.deepEqual(states(all), ['done', 'done', 'done']);
	assert.deepEqual(states(PLAN.replaceAll('[x]', '[ ]')), ['now', 'next', 'next']);
});

test('the change dates written for a build without git are read, and nothing else is a date', () => {
	const text = JSON.stringify({ 'docs/a.md': '2026-12-24T18:01:02+01:00', 'docs/b.md': '2026-12-24T17:01:02Z', 'docs/c.md': 'yesterday', 'docs/d.md': '2026-13-45T00:00:00Z', 'docs/e.md': 5 });
	assert.deepEqual([...writtenDates(text)], [['docs/a.md', '2026-12-24T18:01:02+01:00'], ['docs/b.md', '2026-12-24T17:01:02Z']]);
	for (const bad of ['', '{"docs/a.md":"2026-', '[]', 'null', '"x"']) assert.equal(writtenDates(bad).size, 0, bad);
});

test('a plan whose phases or gates have another form fails', () => {
	assert.throws(() => phases('# Plan\n'), /docs\/PLAN\.md: no table of phases/);
	assert.throws(() => phases(PLAN.replace('## Phase 1:', '## Stage 1:')), /docs\/PLAN\.md: no gates under "## Phase 1:"/);
	assert.throws(() => phases(PLAN.replace('- [x] **G2.1**', '- **G2.1**')), /docs\/PLAN\.md: no gates under "## Phase 2:"/);
});

test('docs/PLAN.md has the ten phases', () => {
	const { passed, phases: list } = phases();
	assert.deepEqual(list.map((p) => p.n), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
	assert.ok(passed >= 6, 'phases 0 to 6 have passed their gates');
});

test('a decision is found as a row and as a file of its own', () => {
	const row = (choice: string) => decisionRows(`| D7 | 2026-10-26 | Platforms | ${choice} | Phase 3 |\n`);
	assert.deepEqual(row('Windows and Linux'), [['D7', { said: 'Platforms: Windows and Linux', path: 'docs/decisions.md' }]]);
	assert.equal(row('Windows '.repeat(50))[0][1].said, 'Platforms');
	const text = '# D7: Windows and Linux\n\n- **Date:** 2026-10-26\n';
	assert.deepEqual(decisionFile(text, 'docs/decisions/D7.md'), [['D7', { said: 'Windows and Linux', path: 'docs/decisions/D7.md' }]]);
	assert.deepEqual(decisionFile(`# Decisions\n\n${text}`, 'docs/decisions/D7.md'), [], 'only the first heading names it');
	const all = decisions();
	assert.ok(all.get('D16')?.said.startsWith('Plugin instances: '));
	assert.equal(all.get('D2306')?.path, 'docs/decisions.md');
	assert.deepEqual(all.get('D2560'), { said: 'A new decision is a file of its own', path: 'docs/decisions/D2560.md' });
});

test('plugin guide pages use the Plugins sidebar heading in every locale', () => {
	const labels = { en: 'Plugins', es: 'Plugins', ja: 'プラグイン', pt: 'Plugins', nb: 'Plugins', sv: 'Pluginer', de: 'Plugins', pl: 'Wtyczki', ru: 'Плагины', zh: '插件' };
	for (const locale of LOCALES) {
		for (const slug of ['host-api', 'worlds-and-blocks']) {
			assert.equal(docs(locale).find((page) => page.slug === slug)?.group, labels[locale], `${locale}: ${slug}`);
		}
	}
});

test('translated sample tables load the same plugin sources as English', () => {
	const sources = (locale: (typeof LOCALES)[number]) => samples(locale).map(({ id, path, code }) => ({ id, path, code }));
	const expected = sources('en');
	assert.equal(expected.length, 6);
	for (const locale of LOCALES) assert.deepEqual(sources(locale), expected, locale);
});
