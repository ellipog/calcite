// Draws the top-level README's world generation chart into ../assets/readme/ and writes the table
// under it into README.md and its translations, both from bench/results. The chart comes in four
// PNGs, for GitHub's light and dark themes on a wide screen and on a phone. Each keeps its numbers in
// a text chunk, which readme.test.ts reads to tell when bench/results has moved on.
// Run from site/ after a benchmark: bun run readme

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';
import { LOCALES } from '../src/lib/i18n/config';
import { inkPNG, withPngText } from '../src/lib/png';
import { CHART_KEY, chartData, README, withTable, worldgen, worldgenTable } from '../src/lib/readme';
import { barPngUrl, buildPalette, even, FONT_DISPLAY_BOLD, FONT_DISPLAY_REG, FONT_MONO, hRuleUrl, Img } from './chart/render';

const ROOT = join(process.cwd(), '..');
const w = worldgen(), data = chartData(w);
type Bar = (typeof data.vanilla)[number];

/** Twice the size each is shown at: GitHub's README column is about 830 pixels wide, a phone's 360. */
const WIDE = { W: 1660, pad: 56, title: 60, sub: 29, panel: 37, note: 25, label: 30, bar: 42, gap: 14, name: 142 };
const PHONE = { W: 720, pad: 34, title: 50, sub: 26, panel: 34, note: 22, label: 28, bar: 38, gap: 13, name: 128 };

const fmt = (v: number) => v.toLocaleString('en-US');

/** "Minecraft 26.4.1 (Calcite), 26.4 (Pumpkin), 26.3 (others)", from the bars' versions. */
function versions(bars: Bar[]): string {
	const by = new Map<string, string[]>();
	for (const b of bars) by.set(b.version, [...(by.get(b.version) ?? []), b.name]);
	if (by.size === 1) return `Minecraft ${bars[0].version}`;
	return `Minecraft ${[...by].map(([v, names], i) => `${v} (${i && names.length > 1 ? 'others' : names.join(' and ')})`).join(', ')}`;
}

async function chart(s: typeof WIDE, invert: boolean): Promise<Buffer> {
	const pal = buildPalette(invert), phone = s === PHONE;
	const inner = s.W - 2 * s.pad - 4, colGap = 64;
	const panelW = even(phone ? inner : (inner - colGap) / 2);
	const most = Math.max(...data.vanilla.map((b) => b.rate), ...data.packs.map((b) => b.rate));
	const valueW = Math.ceil(5 * s.label * 0.62) + 14, full = panelW - s.name - valueW;
	const panelH = (n: number) => Math.ceil(s.panel * 1.1 + 10 + s.note * 1.35 + 20 + n * s.bar + (n - 1) * s.gap);
	const head = Math.ceil(s.title * 1.05 + 12 + s.sub * 1.35 * (phone ? 2 : 1));
	const panels = phone ? panelH(data.vanilla.length) + 34 + panelH(data.packs.length) : panelH(data.vanilla.length);
	const H = even(4 + s.pad + head + 30 + 2 + 30 + panels + s.pad);

	const panel = (title: string, bars: Bar[]) => (
		<div style={{ display: 'flex', flexDirection: 'column', width: panelW, height: panelH(bars.length) }}>
			<div style={{ display: 'flex', fontFamily: 'Bricolage', fontWeight: 800, fontSize: s.panel, lineHeight: 1.1, letterSpacing: '-0.02em' }}>{title}</div>
			<div style={{ display: 'flex', fontFamily: 'Bricolage', fontWeight: 400, fontSize: s.note, lineHeight: 1.35, height: s.note * 1.35, marginTop: 10, marginBottom: 20 }}>{versions(bars)}</div>
			{bars.map((b, i) => {
				const bar = barPngUrl(Math.max(4, (full * b.rate) / most), s.bar, i ? 'dither38' : 'solid', pal);
				return (
					<div key={b.name} style={{ display: 'flex', alignItems: 'center', height: s.bar, marginBottom: i < bars.length - 1 ? s.gap : 0 }}>
						<div style={{ display: 'flex', width: s.name, fontFamily: 'Bricolage', fontWeight: i ? 400 : 800, fontSize: s.label, lineHeight: 1 }}>{b.name}</div>
						<Img src={bar.src} width={bar.w} height={bar.h} />
						<div style={{ display: 'flex', marginLeft: 14, fontFamily: 'DM Mono', fontSize: s.label, lineHeight: 1 }}>{fmt(b.rate)}</div>
					</div>
				);
			})}
		</div>
	);

	const res = new ImageResponse(
		(
			<div style={{ width: s.W, height: H, display: 'flex', flexDirection: 'column', background: pal.paper, color: pal.ink, border: `2px solid ${pal.ink}`, padding: s.pad }}>
				<div style={{ display: 'flex', fontFamily: 'Bricolage', fontWeight: 800, fontSize: s.title, lineHeight: 1.05, letterSpacing: '-0.035em' }}>World generation</div>
				<div style={{ display: 'flex', fontFamily: 'Bricolage', fontWeight: 400, fontSize: s.sub, lineHeight: 1.35, marginTop: 12, width: inner, height: s.sub * 1.35 * (phone ? 2 : 1) }}>
					{`Chunks per second on ${data.threads} threads of an i9-13900K, Linux. Median of 3 runs.`}
				</div>
				<div style={{ display: 'flex', marginTop: 30, marginBottom: 30 }}>
					<Img src={hRuleUrl(inner, pal)} width={even(inner)} height={2} />
				</div>
				<div style={{ display: 'flex', flexDirection: phone ? 'column' : 'row', width: inner }}>
					{panel("Vanilla's terrain", data.vanilla)}
					<div style={{ display: 'flex', width: phone ? 2 : colGap, height: phone ? 34 : 2 }} />
					{panel('With Terralith and Terratonic', data.packs)}
				</div>
			</div>
		),
		{
			width: s.W,
			height: H,
			fonts: [
				{ name: 'Bricolage', data: FONT_DISPLAY_BOLD, weight: 800, style: 'normal' },
				{ name: 'Bricolage', data: FONT_DISPLAY_REG, weight: 400, style: 'normal' },
				{ name: 'DM Mono', data: FONT_MONO, weight: 400, style: 'normal' },
			],
		},
	);
	return withPngText(inkPNG(Buffer.from(await res.arrayBuffer()), pal.ink, pal.paper), CHART_KEY, JSON.stringify(data));
}

const dir = join(ROOT, 'assets/readme');
mkdirSync(dir, { recursive: true });
for (const [name, size] of [['worldgen', WIDE], ['worldgen-phone', PHONE]] as const)
	for (const dark of [false, true]) {
		const file = join(dir, `${name}${dark ? '-dark' : ''}.png`), png = await chart(size, dark);
		writeFileSync(file, png);
		console.log('wrote', file, `(${png.length} bytes)`);
	}

for (const locale of LOCALES) {
	const file = join(ROOT, README[locale]);
	writeFileSync(file, withTable(readFileSync(file, 'utf8'), README[locale], worldgenTable(locale, w)));
	console.log('wrote', file);
}
