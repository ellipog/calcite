// What the top-level README and its translations show from bench/results: the world generation
// chart's numbers (scripts/readme.tsx draws it) and the table under it, which that script writes
// between the two `worldgen` comments of each README. readme.test.ts checks that both, and the other
// measurements the READMEs name, are still what bench/results and bench/README.md say.

import { DOCS_DIR, INTL_LOCALE, LOCALES, type Locale } from '@/lib/i18n/config';
import { read } from '@/lib/repo';

export const README: Record<Locale, string> = Object.fromEntries(
	LOCALES.map((l) => [l, l === 'en' ? 'README.md' : `docs/i18n/README.${DOCS_DIR[l]}.md`]),
) as Record<Locale, string>;

/** The PNG text chunk the chart keeps its numbers in, so a test can read them back. */
export const CHART_KEY = 'calcite-worldgen';
export const CHART_FILES = ['worldgen.png', 'worldgen-dark.png', 'worldgen-phone.png', 'worldgen-phone-dark.png'].map((f) => `assets/readme/${f}`);

export interface Bench {
	name: string;
	/** The Minecraft version it generated for. */
	version: string;
	/** Chunks a second by thread count, as measured. */
	rates: Record<number, number>;
}
export interface Worldgen {
	vanilla: Bench[];
	packs: Bench[];
}

interface Run {
	threads: number;
	chunks_per_second: number;
}
const results = (f: string) => JSON.parse(read(`bench/results/${f}`));
const rates = (runs: Run[]) => Object.fromEntries(runs.map((r) => [r.threads, r.chunks_per_second]));

/** World generation on Linux, without packs and with Terralith and Terratonic, Calcite first. */
export function worldgen(): Worldgen {
	const calcite = results('worldgen-linux.json'), pumpkin = results('pumpkin-worldgen-linux.json'), java = results('others-worldgen-linux.json');
	const packs = results('terralith-linux.json'), packsJava = results('others-linux.json');
	// the results name the commit Calcite was built from, and bench/README.md which Minecraft that was
	const at = /Calcite \(Minecraft ([\d.]+), commit (\w{7})/.exec(read('bench/README.md'));
	if (!at || !String(calcite.commit).startsWith(at[2]))
		throw new Error(`bench/README.md: its world generation results should say "Calcite (Minecraft <version>, commit ${String(calcite.commit).slice(0, 7)}", as bench/results/worldgen-linux.json is from that commit`);
	const version = (text: string) => /(?:^|\+)(?:mc)?(\d+\.\d+(?:\.\d+)?)/.exec(text)?.[1] ?? '';
	const others = (r: typeof java): Bench[] => {
		const mc = version(String(r.files.paper.version));
		return [
			{ name: 'C2ME', version: version(String(r.files.c2me.version).replace(/^[^+]*/, '')), rates: rates(r.servers.c2me.runs) },
			{ name: 'Paper', version: mc, rates: rates(r.servers.paper.runs) },
			{ name: 'Vanilla', version: mc, rates: rates(r.servers.vanilla.runs) },
		];
	};
	return {
		vanilla: [
			{ name: 'Calcite', version: at[1], rates: rates(calcite.runs) },
			{ name: 'Pumpkin', version: version(String(pumpkin.pumpkin.version).replace(/^[^+]*/, '')), rates: rates(pumpkin.runs) },
			...others(java),
		],
		packs: [{ name: 'Calcite', version: version(String(packs.packs[0].version).replace(/^[^+]*/, '')), rates: rates(packs.runs) }, ...others(packsJava)],
	};
}

/** The chart's numbers as its PNGs keep them: what's drawn, rounded as it's drawn. */
export const CHART_THREADS = 32;
export function chartData(w = worldgen()) {
	const drawn = (list: Bench[]) => list.map((b) => ({ name: b.name, version: b.version, rate: Math.round(b.rates[CHART_THREADS]) }));
	return { threads: CHART_THREADS, vanilla: drawn(w.vanilla), packs: drawn(w.packs) };
}

const TABLE_THREADS = [1, 8, 32];
const TABLE: Record<Locale, { server: string; vanilla: string; threads: (n: number) => string }> = {
	en: { server: 'Server', vanilla: 'Vanilla', threads: (n) => (n === 1 ? '1 thread' : `${n} threads`) },
	zh: { server: '服务端', vanilla: '原版', threads: (n) => `${n} 线程` },
	ja: { server: 'サーバー', vanilla: 'バニラ', threads: (n) => `${n} スレッド` },
	es: { server: 'Servidor', vanilla: 'Vanilla', threads: (n) => (n === 1 ? '1 hilo' : `${n} hilos`) },
	pt: { server: 'Servidor', vanilla: 'Vanilla', threads: (n) => (n === 1 ? '1 thread' : `${n} threads`) },
	nb: { server: 'Server', vanilla: 'Vanilla', threads: (n) => (n === 1 ? '1 tråd' : `${n} tråder`) },
	sv: { server: 'Server', vanilla: 'Vanilla', threads: (n) => (n === 1 ? '1 tråd' : `${n} trådar`) },
};

/** A number as a locale writes it, to so many decimals. */
export const num = (locale: Locale, v: number, decimals = 0) =>
	new Intl.NumberFormat(INTL_LOCALE[locale], { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(v);

/** The README's table: chunks a second without packs, by server and threads. */
export function worldgenTable(locale: Locale, w = worldgen()): string {
	const t = TABLE[locale];
	return [
		`| ${t.server} | ${TABLE_THREADS.map(t.threads).join(' | ')} |`,
		`| --- | ${TABLE_THREADS.map(() => '---:').join(' | ')} |`,
		...w.vanilla.map((b, i) => {
			const cells = [b.name === 'Vanilla' ? t.vanilla : b.name, ...TABLE_THREADS.map((n) => num(locale, b.rates[n]))];
			return `| ${cells.map((c) => (i ? c : `**${c}**`)).join(' | ')} |`;
		}),
	].join('\n');
}

const OPEN = '<!-- worldgen: written by `bun run readme` in site/ from bench/results -->', CLOSE = '<!-- /worldgen -->';

/** A README with its table written anew. */
export function withTable(text: string, path: string, table: string): string {
	const a = text.indexOf(OPEN), b = text.indexOf(CLOSE);
	if (a < 0 || b < a) throw new Error(`${path}: no "${OPEN}" and "${CLOSE}" comments for the world generation table to go between`);
	return `${text.slice(0, a)}${OPEN}\n\n${table}\n\n${text.slice(b)}`;
}
