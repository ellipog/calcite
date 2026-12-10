import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { threshold } from '../../src/lib/dither/bayer';
import { markBits } from '../../src/lib/dither/mark';
import { INK, PAPER } from '../../src/lib/dither/math';
import { bitsToPNG } from '../../src/lib/png';
import type { BetterDir, BreakdownSegment, DeltaMode, LineStyle, Palette, PanelSpec, Pattern, ReferenceLine, SeriesMeta } from './types';

const MODULE_DIR = dirname(fileURLToPath(import.meta.url));
const FONTS_DIR = join(MODULE_DIR, '../../src/app/fonts');

export const FONT_DISPLAY_BOLD = readFileSync(join(FONTS_DIR, 'BricolageGrotesque-ExtraBold.ttf'));
export const FONT_DISPLAY_REG = readFileSync(join(FONTS_DIR, 'BricolageGrotesque-Regular.woff'));
export const FONT_MONO = readFileSync(join(FONTS_DIR, 'DMMono-Regular.ttf'));

export function buildPalette(invert?: boolean, customInk?: string, customPaper?: string): Palette {
	if (customInk || customPaper) {
		const ink = customInk ?? (invert ? PAPER : INK);
		const paper = customPaper ?? (invert ? INK : PAPER);
		return { ink, paper, deep: ink, soft: ink };
	}
	if (invert) return { ink: PAPER, paper: INK, deep: '#DCE2FA', soft: '#B7C4F4' };
	return { ink: INK, paper: PAPER, deep: '#1A2766', soft: '#4A5689' };
}

export const even = (n: number) => Math.max(2, Math.round(n / 2) * 2);
export const pngUrl = (buf: Buffer) => `data:image/png;base64,${buf.toString('base64')}`;
export const monoPx = (text: string, fontSize: number) => Math.ceil(text.length * fontSize * 0.62);

export function Img({ src, width, height, style }: { src: string; width: number; height: number; style?: Record<string, unknown> }) {
	// eslint-disable-next-line @next/next/no-img-element
	return <img src={src} width={width} height={height} alt="" style={style} />;
}

export function hRuleUrl(widthPx: number, pal: Palette): string {
	const cols = Math.max(1, Math.floor(widthPx / 2));
	const bits = new Uint8Array(cols);
	for (let x = 0; x < cols; x++) bits[x] = x % 2 === 0 ? 1 : 0;
	return pngUrl(bitsToPNG(bits, cols, 1, 2, pal.ink, pal.paper));
}

export function vRuleUrl(heightPx: number, pal: Palette): string {
	const rows = Math.max(1, Math.floor(heightPx / 2));
	const bits = new Uint8Array(rows);
	for (let y = 0; y < rows; y++) bits[y] = y % 2 === 0 ? 1 : 0;
	return pngUrl(bitsToPNG(bits, 1, rows, 2, pal.ink, pal.paper));
}

export function markUrl(pal: Palette, cells = 18): string {
	return pngUrl(bitsToPNG(markBits(cells), cells, cells, 2, pal.ink, pal.paper));
}

export function fillCell(pattern: Pattern, x: number, y: number, cols: number, rows: number, customTone?: number): number {
	if (customTone !== undefined) return customTone > threshold(x, y, 8) ? 1 : 0;
	const edge = x === 0 || x === cols - 1 || y === 0 || y === rows - 1;
	switch (pattern) {
		case 'solid':
			return 1;
		case 'dither62':
			return 0.62 > threshold(x, y, 8) ? 1 : 0;
		case 'dither38':
			return 0.38 > threshold(x, y, 8) ? 1 : 0;
		case 'dither18':
			return edge || 0.18 > threshold(x, y, 8) ? 1 : 0;
		case 'dither8':
			return edge || 0.08 > threshold(x, y, 8) ? 1 : 0;
		case 'hatch':
			return edge || (x + y) % 4 < 2 ? 1 : 0;
		case 'outline':
			return edge ? 1 : 0;
	}
}

export function barPngUrl(widthPx: number, heightPx: number, pattern: Pattern, pal: Palette, customTone?: number): { src: string; w: number; h: number } {
	const cols = Math.max(1, Math.round(widthPx / 2));
	const rows = Math.max(1, Math.round(heightPx / 2));
	const bits = new Uint8Array(cols * rows);
	for (let y = 0; y < rows; y++) {
		for (let x = 0; x < cols; x++) {
			bits[y * cols + x] = fillCell(pattern, x, y, cols, rows, customTone);
		}
	}
	return { src: pngUrl(bitsToPNG(bits, cols, rows, 2, pal.ink, pal.paper)), w: cols * 2, h: rows * 2 };
}

export function swatchUrl(pattern: Pattern, pal: Palette, px = 14): string {
	return barPngUrl(px, px, pattern, pal).src;
}

export function normalizeRefs(ref?: ReferenceLine | ReferenceLine[]): ReferenceLine[] {
	if (!ref) return [];
	return Array.isArray(ref) ? ref : [ref];
}

export function inferDecimals(values: number[], explicit?: number): number {
	if (explicit !== undefined) return explicit;
	const finite = values.filter((v) => Number.isFinite(v));
	if (finite.length === 0) return 0;
	if (finite.every((v) => Math.abs(v - Math.round(v)) < 1e-6)) return 0;
	const maxAbs = Math.max(...finite.map((v) => Math.abs(v)));
	return maxAbs >= 100 ? 1 : maxAbs >= 10 ? 1 : 2;
}

export function fmtNum(v: number, decimals: number): string {
	return v.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
}

export function fmtVal(v: number, decimals: number, unit?: string): string {
	const num = fmtNum(v, decimals);
	if (!unit) return num;
	if (unit === '%' || unit === '×' || unit === 'x') return `${num}${unit}`;
	return `${num} ${unit}`;
}

export function computeDelta(
	before: number,
	after: number,
	better?: BetterDir,
	mode: DeltaMode = 'auto',
	unit?: string,
	decimals = 1,
): { text: string; improved: boolean } | null {
	if (!better || mode === 'none' || !Number.isFinite(before) || !Number.isFinite(after) || before === 0) return null;
	const improved = better === 'lower' ? after < before : after > before;
	if (Math.abs(after - before) < 1e-9) return { text: '0%', improved: false };

	const pct = ((after - before) / Math.abs(before)) * 100;
	const pctStr = `${pct > 0 ? '+' : ''}${Math.abs(pct) >= 10 ? Math.round(pct) : pct.toFixed(1)}%`;
	const ratio = better === 'lower' ? (after > 0 ? before / after : 0) : after / before;
	const multStr = ratio > 0 ? `${ratio >= 10 ? ratio.toFixed(1) : ratio >= 1.95 ? ratio.toFixed(1) : ratio.toFixed(2)}×` : pctStr;

	if (mode === 'diff') {
		const d = after - before;
		return { text: `${d > 0 ? '+' : ''}${fmtVal(d, decimals, unit)}`, improved };
	}
	if (!improved) return { text: pctStr, improved: false };
	if (mode === 'multiplier') return { text: multStr, improved: true };
	if (mode === 'percent') return { text: pctStr, improved: true };
	if (mode === 'both') return { text: `${multStr} (${pctStr})`, improved: true };
	return { text: ratio >= 1.5 ? multStr : pctStr, improved: true };
}

export function niceStep(range: number, targetTicks: number): number {
	if (range <= 0 || !Number.isFinite(range)) return 1;
	const rough = range / Math.max(1, targetTicks);
	const mag = Math.pow(10, Math.floor(Math.log10(rough)));
	const norm = rough / mag;
	const mult = norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 2.5 ? 2.5 : norm <= 5 ? 5 : 10;
	return mult * mag;
}

export function niceTicks(minVal: number, maxVal: number, target = 4): { min: number; max: number; ticks: number[] } {
	const lo = Math.min(minVal, maxVal);
	const hi = Math.max(minVal, maxVal);
	const step = niceStep(hi - lo || 1, target);
	const niceMin = Math.floor(lo / step) * step;
	const niceMax = Math.ceil(hi / step) * step;
	const ticks: number[] = [];
	const count = Math.round((niceMax - niceMin) / step);
	for (let i = 0; i <= count && ticks.length <= 12; i++) {
		const v = niceMin + i * step;
		ticks.push(Math.abs(v) < 1e-9 ? 0 : Number(v.toPrecision(10)));
	}
	return { min: niceMin, max: niceMax, ticks };
}

export function logTicks(minPositive: number, maxVal: number): { min: number; max: number; ticks: number[] } {
	const loExp = Math.floor(Math.log10(Math.max(1e-6, minPositive)));
	const hiExp = Math.ceil(Math.log10(Math.max(minPositive * 10, maxVal)));
	const ticks: number[] = [];
	for (let e = loExp; e <= hiExp; e++) {
		ticks.push(Number(Math.pow(10, e).toPrecision(10)));
	}
	return { min: ticks[0], max: ticks[ticks.length - 1], ticks };
}

export function percentile(sorted: number[], p: number): number {
	if (sorted.length === 0) return 0;
	const idx = (sorted.length - 1) * p;
	const lo = Math.floor(idx), hi = Math.ceil(idx);
	if (lo === hi) return sorted[lo];
	return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
}

export function normalizeSeries(series: (string | SeriesMeta)[]): Required<SeriesMeta>[] {
	const parsed = series.map((s) => (typeof s === 'string' ? { name: s } : s));
	const anyStrong = parsed.some((s) => s.strong !== undefined);
	const comparePatterns: Pattern[] = ['dither38', 'dither18', 'hatch', 'dither8', 'outline'];
	let compIdx = 0;
	return parsed.map((s, idx) => {
		const strong = anyStrong ? Boolean(s.strong) : parsed.length === 1 ? true : idx === parsed.length - 1;
		let pattern: Pattern;
		if (s.pattern) pattern = s.pattern;
		else if (strong) pattern = 'solid';
		else {
			pattern = comparePatterns[compIdx % comparePatterns.length];
			compIdx++;
		}
		return { name: s.name, strong, pattern };
	});
}

export function normalizeSegments(segments: (string | BreakdownSegment)[]): Required<BreakdownSegment>[] {
	const defaults: Pattern[] = ['solid', 'dither62', 'dither38', 'dither18', 'hatch', 'dither8', 'outline'];
	return segments.map((s, idx) => {
		if (typeof s === 'string') return { name: s, pattern: defaults[idx % defaults.length] };
		return { name: s.name, pattern: s.pattern ?? defaults[idx % defaults.length] };
	});
}

export function LineSwatch({ style, pal }: { style: LineStyle; pal: Palette }) {
	const cols = 10, rows = 5;
	const bits = new Uint8Array(cols * rows);
	const cy = 2;
	for (let x = 0; x < cols; x++) {
		const on =
			style === 'solid'
				? true
				: style === 'dotted'
					? x % 2 === 0
					: style === 'dashed'
						? x % 5 < 3
						: x < 4 || x === 6 || x === 7;
		if (on) bits[cy * cols + x] = 1;
	}
	return <Img src={pngUrl(bitsToPNG(bits, cols, rows, 2, pal.ink, pal.paper))} width={cols * 2} height={rows * 2} />;
}

export function PanelHeader({
	title,
	subtitle,
	legend,
	width,
	pal,
}: {
	title?: string;
	subtitle?: string;
	legend?: { name: string; pattern?: Pattern; lineStyle?: LineStyle }[];
	width: number;
	pal: Palette;
}) {
	if (!title && !subtitle && (!legend || legend.length === 0)) return null;
	const hasLegend = Boolean(legend && legend.length > 0);
	const stackSubtitle = Boolean(title && subtitle && hasLegend && width < 680);
	return (
		<div style={{ display: 'flex', flexDirection: 'column', width, marginBottom: 12 }}>
			<div style={{ display: 'flex', alignItems: 'center', justifyContent: title || subtitle ? 'space-between' : 'flex-end', gap: 14 }}>
				{(title || (subtitle && !stackSubtitle)) && (
					<div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
						{title && (
							<span style={{ fontFamily: 'Bricolage', fontWeight: 800, fontSize: 20, lineHeight: 1.1, letterSpacing: '-0.025em', color: pal.ink, whiteSpace: 'nowrap' }}>
								{title}
							</span>
						)}
						{subtitle && !stackSubtitle && (
							<span style={{ fontFamily: 'DM Mono', fontSize: 12, lineHeight: 1.2, color: pal.soft }}>
								{subtitle}
							</span>
						)}
					</div>
				)}
				{hasLegend && (
					<div style={{ display: 'flex', alignItems: 'center', gap: 14, flexShrink: 0 }}>
						{legend!.map((item) => (
							<div key={item.name} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
								{item.pattern && <Img src={swatchUrl(item.pattern, pal, 14)} width={14} height={14} />}
								{item.lineStyle && <LineSwatch style={item.lineStyle} pal={pal} />}
								<span style={{ fontFamily: 'DM Mono', fontSize: 12, lineHeight: 1, color: pal.deep, whiteSpace: 'nowrap' }}>{item.name}</span>
							</div>
						))}
					</div>
				)}
			</div>
			{stackSubtitle && (
				<span style={{ fontFamily: 'DM Mono', fontSize: 11, lineHeight: 1.2, color: pal.soft, marginTop: 4 }}>
					{subtitle}
				</span>
			)}
			{title && (
				<div style={{ display: 'flex', marginTop: 8 }}>
					<Img src={hRuleUrl(width, pal)} width={even(width)} height={2} />
				</div>
			)}
		</div>
	);
}

export function panelHeaderHeight(panel: PanelSpec, hasLegend: boolean, compact = false): number {
	const hasTitle = Boolean(panel.title);
	const hasSub = Boolean(panel.subtitle);
	if (!hasTitle && !hasSub && !hasLegend) return 0;
	if (!hasTitle) return 26;
	return hasSub && hasLegend && compact ? 60 : 44;
}
