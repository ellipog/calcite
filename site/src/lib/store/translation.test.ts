import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LOCALES } from '@/lib/i18n/config';
import { getStoreDict } from '@/lib/i18n/store';
import { parse, type Block } from '@/lib/markdown';
import { projectOf } from './catalogue';
import { NEWEST } from './fixtures/listings';
import { localized, sourceOf, type ApiListing } from './listing';
import { rank } from './search';
import { look, pageSources, pick, start, stateOf, subscribe, summarySources, translateBlocks, translateProject, translateSummary, translateText, translateTo, type Translate } from './translation';

/** Turns the words around, as another language's order can, and leaves the numbered marks whole. */
const turned: Translate = async (text) => (/\{\/\d+\}/.test(text) ? text.replace(/[a-z]+/gi, (w) => w.toUpperCase()) : text.split(' ').reverse().join(' ').toUpperCase());

const chinese = (more: Partial<ApiListing> = {}): ApiListing => ({ ...NEWEST[0], entry: { ...NEWEST[0].entry, summary: '为服务器添加全息文字。' }, translations: { en: { summary: 'Adds holograms.' } }, ...more });

test('a text is Chinese or Japanese by its script, and English when it only names one', () => {
	assert.equal(sourceOf('为 Calcite 服务器添加 FancyHolograms。'), 'zh');
	assert.equal(sourceOf('サーバーに家を追加します。'), 'ja');
	assert.equal(sourceOf('Shows its menus in English and 中文.'), 'en');
	assert.equal(sourceOf(''), 'en');
});

test('a reader gets their own language, then English, then the default, with the language it is in', () => {
	assert.deepEqual(localized(chinese({ translations: { nb: { summary: 'Hologrammer.' }, en: { summary: 'Adds holograms.' } } }), 'summary', 'nb'), { text: 'Hologrammer.' });
	assert.deepEqual(localized(chinese(), 'summary', 'nb'), { text: 'Adds holograms.', from: 'en' });
	assert.deepEqual(localized(chinese(), 'summary', 'zh'), { text: '为服务器添加全息文字。' });
	assert.deepEqual(localized(chinese({ translations: {} }), 'summary', 'en'), { text: '为服务器添加全息文字。', from: 'zh' });
	assert.equal(localized({ ...NEWEST[0], description: null, translations: {} }, 'description', 'nb'), null);
});

test('names, commands, addresses and values stay as written in a translated text', async () => {
	assert.equal(await translateText('Homes for Calcite and Bedrock: run /home set <name> or see https://example.com/a {n}', 'en', 'Homes', turned), '{n} https://example.com/a SEE OR <name> SET /home RUN Bedrock: AND Calcite FOR Homes');
	assert.equal(await translateText('Fly and/or reach', 'en', 'Homes', turned), 'REACH AND/OR FLY');
	assert.equal(await translateText('one two\n\n1.2.3\nthree four', 'en', '', turned), 'TWO ONE\n\n1.2.3\nFOUR THREE');
	assert.equal(await translateText('Costs $1 and $& more', 'en', 'C++ (tools)', turned), 'MORE $& AND $1 COSTS');
});

test('a description keeps its code, links and shape, wherever the words around them move', async () => {
	const list = parse('# Set homes\n\nSet `max-homes` in `config.toml` now.\n\n- see **the [guide](https://example.com/guide)** first\n\n> a `b`\n\n| key | what |\n|---|---|\n| `x` | the x |\n\n```\nleave me\n```');
	const out = await translateBlocks(list, 'en', 'Homes', turned);
	const at = <T extends Block['t']>(t: T) => out.find((b): b is Extract<Block, { t: T }> => b.t === t)!;
	assert.deepEqual(out.map((b) => b.t), list.map((b) => b.t));
	assert.deepEqual(at('h').c, [{ t: 'text', v: 'HOMES SET' }]);
	assert.deepEqual(at('p').c, [{ t: 'text', v: 'NOW. ' }, { t: 'code', v: 'config.toml' }, { t: 'text', v: ' IN ' }, { t: 'code', v: 'max-homes' }, { t: 'text', v: ' SET' }]);
	assert.deepEqual(at('list').items[0], [{ t: 'p', c: [{ t: 'text', v: 'SEE ' }, { t: 'strong', c: [{ t: 'text', v: 'THE ' }, { t: 'link', href: 'https://example.com/guide', c: [{ t: 'text', v: 'GUIDE' }] }] }, { t: 'text', v: ' FIRST' }] }]);
	assert.deepEqual(at('table').rows, [[[{ t: 'code', v: 'x' }], [{ t: 'text', v: 'X THE' }]]]);
	assert.deepEqual(at('code'), list.find((b) => b.t === 'code'));
});

test('a code or link the translator loses, doubles or tears is put back', async () => {
	const list = parse('Set `a` and **see `b`** now');
	const marks = /\{\/?\d+\}/g;
	const broken: Record<string, Translate> = {
		lost: async (t) => t.replace(marks, '').toUpperCase(),
		doubled: async (t) => `${t.toUpperCase()} {1}`,
		torn: async (t) => t.toUpperCase().replace('{/2}', '').replace('{2}', '{/2}{2}'),
		unknown: async (t) => `${t.toUpperCase()} {99}`,
	};
	for (const [how, translate] of Object.entries(broken)) {
		const [p] = await translateBlocks(list, 'en', '', async (t, from) => (marks.test(t) ? translate(t, from) : t.toUpperCase()));
		assert.deepEqual(p, { t: 'p', c: [{ t: 'text', v: 'SET ' }, { t: 'code', v: 'a' }, { t: 'text', v: ' AND ' }, { t: 'strong', c: [{ t: 'text', v: 'SEE ' }, { t: 'code', v: 'b' }] }, { t: 'text', v: ' NOW' }] }, how);
		marks.lastIndex = 0;
	}
	const lost: Translate = async (t) => t.replace(marks, '').replaceAll('home', 'hjem').replaceAll('Bedrock', 'Berggrunn');
	assert.equal(await translateText('Run /home set <home> on Bedrock, then go home', 'en', '', lost), 'Run /home set <home> on Bedrock, then go hjem');
});

test('a page translates only what is in another language, and search finds both texts', async () => {
	const release = chinese();
	const noted = { ...release, entry: { ...release.entry, notes: '修复错误。' } };
	const nb = projectOf([noted], 'nb');
	assert.deepEqual(pageSources(nb, 'nb'), ['en', 'zh']);
	assert.deepEqual(summarySources([nb]), ['en']);
	const shown = await translateProject(nb, 'nb', async (t, from) => `${from}:${t}`);
	assert.equal(shown.listing.directory.summary, 'en:Adds holograms.');
	assert.equal(shown.releases[0].notes, 'zh:修复错误。');
	assert.equal(shown.name, nb.name);
	const found = await translateSummary(nb, async () => 'Svevende tekst.');
	for (const query of ['svevende', 'holograms']) assert.equal(rank([found], query, 'auto', () => []).length, 1, query);

	const zh = projectOf([noted], 'zh');
	assert.deepEqual(pageSources(zh, 'zh'), []);
	assert.equal(await translateSummary(zh, turned), zh);
});

test('the browser downloads a language after a click, and then translates each text once', async () => {
	const world = globalThis as { Translator?: unknown };
	const asked: string[] = [];
	const said: string[] = [];
	let has = 'downloadable';
	let fails = true;
	await look('en', 'pl');
	assert.equal(stateOf('en', 'pl'), undefined, 'no Translator API');
	world.Translator = {
		availability: async (p: { targetLanguage: string }) => (p.targetLanguage === 'ja' ? 'unavailable' : has),
		create: async (o: { sourceLanguage: string; targetLanguage: string; monitor: (m: EventTarget) => void }) => {
			asked.push(`${o.sourceLanguage}>${o.targetLanguage}`);
			if (fails) throw new Error('offline');
			const m = new EventTarget();
			o.monitor(m);
			m.dispatchEvent(Object.assign(new Event('downloadprogress'), { loaded: 0.5 }));
			return { translate: async (t: string) => { said.push(t); return `${o.targetLanguage}:${t}`; } };
		},
	};
	const seen: unknown[] = [];
	const stop = subscribe(() => seen.push(stateOf('en', 'nb')));
	try {
		await look('en', 'ja');
		assert.equal(stateOf('en', 'ja'), undefined, 'a pair it can’t translate');
		await look('en', 'nb');
		assert.deepEqual([stateOf('en', 'nb'), asked], [{ is: 'ask' }, []], 'nothing is downloaded by itself');
		assert.equal(await translateTo('nb')('Hi', 'en'), 'Hi');
		await start('en', 'nb');
		assert.deepEqual(stateOf('en', 'nb'), { is: 'ask', failed: true });
		fails = false;
		await Promise.all([start('en', 'nb'), start('en', 'nb')]);
		assert.deepEqual(asked, ['en>no', 'en>no'], 'a second click while it downloads does nothing');
		assert.deepEqual(seen.slice(-3), [{ is: 'loading', done: 0 }, { is: 'loading', done: 0.5 }, { is: 'ready' }]);
		assert.deepEqual(await Promise.all([translateTo('nb')('Hi', 'en'), translateTo('nb')('Hi', 'en')]), ['no:Hi', 'no:Hi']);
		assert.deepEqual(said, ['Hi']);
		await pick('en');
		await pick('sv');
		assert.deepEqual(stateOf('en', 'sv'), { is: 'ready' }, 'picking a language is the click');
		const page = look('en', 'es');
		await Promise.all([pick('es'), page]);
		assert.deepEqual(stateOf('en', 'es'), { is: 'ready' }, 'also while the page is finding out');
		has = 'available';
		await look('en', 'de');
		assert.deepEqual(stateOf('en', 'de'), { is: 'ready' }, 'a language it has needs no click');
		fails = true;
		await look('en', 'pt');
		assert.deepEqual(stateOf('en', 'pt'), { is: 'ask' }, 'no error for what nobody clicked');
	} finally {
		stop();
		delete world.Translator;
	}
});

test('the download says how far it is in every language', () => {
	for (const locale of LOCALES) assert.match(getStoreDict(locale).translation.loading, /\{n\}/, locale);
});
