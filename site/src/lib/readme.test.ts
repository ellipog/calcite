import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { INTL_LOCALE, LOCALES, type Locale } from './i18n/config';
import { pngText } from './png';
import { CHART_FILES, CHART_KEY, chartData, num, README, withTable, worldgen, worldgenTable } from './readme';
import { read } from './repo';

const AGAIN = 'run `bun run readme` in site/';

test('the README chart shows what bench/results says', () => {
	const now = JSON.stringify(chartData());
	for (const file of CHART_FILES) {
		const drawn = pngText(readFileSync(join(process.cwd(), '..', file)), CHART_KEY);
		assert.equal(drawn, now, `${file} was drawn from other numbers than bench/results has: ${AGAIN}`);
	}
});

test('the table in every README shows what bench/results says', () => {
	const w = worldgen();
	for (const locale of LOCALES) {
		const path = README[locale], text = read(path);
		assert.equal(text, withTable(text, path, worldgenTable(locale, w)), `${path}: the world generation table is out of date: ${AGAIN}`);
	}
});

test('a README without the comments its table goes between fails', () => {
	assert.throws(() => withTable('# Calcite\n', 'README.md', '| a |'), /README\.md: no "<!-- worldgen/);
});

const BENCH = 'bench/README.md', CLIENT = 'bench/results/client-linux.json';
const plain = (t: string) => t.replace(/[  ]/g, ' ');
const literal = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function inBench(at: RegExp): string {
	const m = at.exec(read(BENCH));
	assert.ok(m, `${BENCH}: nothing matches ${at}, which readme.test.ts reads the README's benchmarks from`);
	return m[1];
}

/** The rows of a README's second table of benchmarks: what each has to say, as its locale writes it. */
function rows(locale: Locale): { what: string; source: string; says: string[]; ordered?: boolean }[] {
	const run = JSON.parse(read(CLIENT)).runs.find((r: { speed: number }) => r.speed === 25);
	const [mean, least] = run.flight.had_of_view as [number, number];
	const n = (v: number, decimals = 0) => num(locale, v, decimals);
	const pct = (v: number) => new Intl.NumberFormat(INTL_LOCALE[locale], { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(v / 100);
	const light = [...read(BENCH).matchAll(/^\| Terrain, [^|]+\| [\d.]+ ms \| [\d.]+ ms \| ([\d.]+)× as fast \|$/gm)].map((m) => +m[1]);
	assert.ok(light.length, `${BENCH}: no rows for terrain in the light table`);
	return [
		{ what: "the client's join", source: CLIENT, says: [n(run.view), `Minecraft ${inBench(/Minecraft ([\d.]+), recorded in \[`results\/client-linux\.json`\]/)}`, n(run.join.chunks), n(run.join.client_had_all_s, 1)] },
		{ what: "the client's flight", source: CLIENT, says: [n(run.flight.blocks_a_second), n(run.speed), pct(mean), pct(least)] },
		{ what: "the server's memory", source: CLIENT, says: ['idle', 'joined', 'peak'].map((k) => `${n(run.memory_mib[k])} MiB`), ordered: true },
		{ what: 'the light', source: BENCH, says: [`Minecraft ${inBench(/^## Light$[^]*?Minecraft ([\d.]+), at commit/m)}`, n(Math.min(...light), 1), n(Math.max(...light), 1)] },
	];
}

/** Asserts that a text has each of some values, not as part of a longer number, and in this order if
 *  it's `ordered`. */
function says(text: string, values: string[], where: string, source: string, ordered = false) {
	let from = 0;
	for (const v of values) {
		const m = new RegExp(`(?<![\\d.,]|\\d )${literal(plain(v))}(?!\\d|[.,]\\d)`).exec(text.slice(from));
		assert.ok(m, `${where} should say "${v}"${from ? ` after "${values[values.indexOf(v) - 1]}"` : ''}, from ${source}`);
		if (ordered) from += m.index + m[0].length;
	}
}

test('the measurements every README names are what bench/results and bench/README.md say', () => {
	const w = worldgen(), [calcite, pumpkin, ...java] = w.vanilla.map((b) => b.version);
	assert.equal(new Set([...java, ...w.packs.map((b) => b.version)]).size, 1, 'bench/results: the servers other than Calcite and Pumpkin ran more than one Minecraft version, so the READMEs have to name each');
	for (const locale of LOCALES) {
		const path = README[locale], text = plain(read(path));
		const chart = text.indexOf('assets/readme/worldgen'), table = text.indexOf('<!-- /worldgen -->'), end = text.indexOf('```calx');
		assert.ok(chart > 0 && table > chart && end > table, `${path}: its benchmarks should come as the chart, the table and then the rest, before the plugin example`);

		// the chart's description has the numbers of the group that isn't in the table
		const alt = /alt="([^"]+)" src="[^"]*assets\/readme\/worldgen\.png"/.exec(text)?.[1] ?? '';
		says(alt, chartData(w).packs.map((b) => num(locale, b.rate)), `${path}: the chart's alt text`, 'bench/results/terralith-linux.json and others-linux.json', true);

		// "Calcite ran Minecraft 26.4.1, Pumpkin 26.4 and the others 26.3", in any language
		const ran = new RegExp(`Calcite\\D{1,24}${literal(calcite)}\\D{1,6}Pumpkin\\D{1,12}${literal(pumpkin)}\\D{1,24}${literal(java[0])}(?!\\d|\\.\\d)`);
		assert.match(text.slice(table, end), ran, `${path}: it should say under the table which Minecraft versions bench/results measured: Calcite ${calcite}, Pumpkin ${pumpkin} and the others ${java[0]}`);

		const lines = text.slice(table, end).split('\n').filter((l) => l.startsWith('| ')).slice(2);
		const want = rows(locale);
		assert.equal(lines.length, want.length, `${path}: its second table of benchmarks should have ${want.length} rows: ${want.map((r) => r.what).join(', ')}. For another row, add what it says to rows() in site/src/lib/readme.test.ts`);
		want.forEach((r, i) => says(lines[i], r.says, `${path}: the row about ${r.what}`, r.source, r.ordered));
	}
});
