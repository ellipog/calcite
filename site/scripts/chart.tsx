// Renders Calcite-styled PNG charts (cobalt #1838D0 on paper #F8F8F5, 8x8 Bayer dithering,
// Bricolage Grotesque + DM Mono, square corners, 2x2 dot grid) for PRs, issues and benchmarks.
//
// Run from site/:
//   bun run chart -- spec.json [--out out.png] [--width 1200] [--invert | --both] [--frame solid|dotted|none]
//   bun run chart -- a.json b.json --out-dir ./out [--both]
//   bun run chart -- --type compare --title "Warm boot" --unit ms --better lower \
//     --series "main,This PR" --row "Done:664.8,34.3" --row "First list:766.3,139.1" --out boot.png
//   bun run chart -- --csv data.csv --type line --title "Scaling" --out scaling.png
//   bun run chart -- --help

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { ReactNode } from 'react';
import { ImageResponse } from 'next/og';
import {
	estimateBarHeight,
	estimateBreakdownHeight,
	estimateColumnsHeight,
	estimateCompareHeight,
	estimateLineHeight,
	estimateRangeHeight,
	renderBarPanel,
	renderBreakdownPanel,
	renderColumnsPanel,
	renderComparePanel,
	renderLinePanel,
	renderRangePanel,
} from './chart/panels-basic';
import {
	estimateDeltaHeight,
	estimateHeatmapHeight,
	estimateHistogramHeight,
	estimateScatterHeight,
	estimateTableHeight,
	estimateWaterfallHeight,
	renderDeltaPanel,
	renderHeatmapPanel,
	renderHistogramPanel,
	renderScatterPanel,
	renderTablePanel,
	renderWaterfallPanel,
} from './chart/panels-extra';
import {
	buildPalette,
	even,
	FONT_DISPLAY_BOLD,
	FONT_DISPLAY_REG,
	FONT_MONO,
	hRuleUrl,
	Img,
	markUrl,
	monoPx,
	vRuleUrl,
} from './chart/render';
import type { BaseSpec, BetterDir, ChartSpec, DeltaMode, FrameStyle, Palette, PanelSpec, ReferenceLine, StatTile } from './chart/types';

export * from './chart/types';

const PAD_X = 42;
const PAD_TOP = 34;
const PAD_BOTTOM = 28;
const BORDER = 2;

function estimatePanelHeight(panel: PanelSpec, compact: boolean): number {
	switch (panel.type) {
		case 'bar':
			return estimateBarHeight(panel);
		case 'compare':
		case 'grouped-bar':
			return estimateCompareHeight(panel, compact);
		case 'line':
			return estimateLineHeight(panel, compact);
		case 'columns':
			return estimateColumnsHeight(panel, compact);
		case 'breakdown':
			return estimateBreakdownHeight(panel);
		case 'range':
			return estimateRangeHeight(panel, compact);
		case 'delta':
			return estimateDeltaHeight(panel, compact);
		case 'waterfall':
			return estimateWaterfallHeight(panel, compact);
		case 'scatter':
			return estimateScatterHeight(panel, compact);
		case 'heatmap':
			return estimateHeatmapHeight(panel, compact);
		case 'histogram':
			return estimateHistogramHeight(panel, compact);
		case 'table':
			return estimateTableHeight(panel);
	}
}

function renderPanel(panel: PanelSpec, width: number, pal: Palette, compact: boolean): ReactNode {
	switch (panel.type) {
		case 'bar':
			return renderBarPanel(panel, width, pal);
		case 'compare':
		case 'grouped-bar':
			return renderComparePanel(panel, width, pal);
		case 'line':
			return renderLinePanel(panel, width, pal, compact);
		case 'columns':
			return renderColumnsPanel(panel, width, pal, compact);
		case 'breakdown':
			return renderBreakdownPanel(panel, width, pal);
		case 'range':
			return renderRangePanel(panel, width, pal);
		case 'delta':
			return renderDeltaPanel(panel, width, pal);
		case 'waterfall':
			return renderWaterfallPanel(panel, width, pal, compact);
		case 'scatter':
			return renderScatterPanel(panel, width, pal, compact);
		case 'heatmap':
			return renderHeatmapPanel(panel, width, pal);
		case 'histogram':
			return renderHistogramPanel(panel, width, pal, compact);
		case 'table':
			return renderTablePanel(panel, width, pal);
	}
}

function resolveGridRows(spec: ChartSpec): PanelSpec[][] {
	if ('rowsLayout' in spec && Array.isArray(spec.rowsLayout)) {
		return spec.rowsLayout;
	}
	if ('panels' in spec && Array.isArray(spec.panels)) {
		const layout = spec.layout ?? (spec.panels.length === 2 ? 'row' : spec.panels.length >= 3 ? 'grid' : 'column');
		if (layout === 'row') return [spec.panels];
		if (layout === 'column') return spec.panels.map((p) => [p]);
		const rows: PanelSpec[][] = [];
		for (let i = 0; i < spec.panels.length; i += 2) rows.push(spec.panels.slice(i, i + 2));
		return rows;
	}
	const single = { ...(spec as PanelSpec) };
	delete single.title;
	delete single.subtitle;
	return [[single]];
}

export async function renderChartPNG(spec: ChartSpec): Promise<Buffer> {
	const pal = buildPalette(spec.invert, spec.ink, spec.paper);
	const frame: FrameStyle = spec.frame ?? 'solid';
	const borderPx = frame === 'none' ? 0 : BORDER;
	const W = even(spec.width ?? 1200);
	const innerW = W - borderPx * 2 - PAD_X * 2;
	const showMark = spec.mark !== false;

	const gridRows = resolveGridRows(spec);
	const colGap = 36;
	const rowGap = 24;

	const rowPlan = gridRows.map((rowPanels) => {
		const compact = rowPanels.length > 1;
		const totalWeight = rowPanels.reduce((a, p) => a + (p.weight ?? 1), 0);
		const avail = innerW - (rowPanels.length - 1) * (colGap + 2);
		const widths = rowPanels.map((p) => even((avail * (p.weight ?? 1)) / totalWeight));
		const height = Math.max(...rowPanels.map((p) => estimatePanelHeight(p, compact)));
		return { panels: rowPanels, widths, height, compact };
	});

	const panelsBlockH = rowPlan.reduce((a, r) => a + r.height, 0) + Math.max(0, rowPlan.length - 1) * (rowGap * 2 + 2);

	const headerH = spec.subtitle ? 68 : 42;
	const statsH = spec.stats && spec.stats.length > 0 ? 104 : 0;
	const footerLines = spec.footer ? Math.max(1, Math.ceil(monoPx(spec.footer, 12) / innerW)) : 0;
	const footerH = spec.footer ? 16 + 2 + 14 + footerLines * 17 : 0;

	const autoH =
		borderPx * 2 +
		PAD_TOP +
		headerH +
		18 +
		2 +
		(statsH > 0 ? 18 + statsH + 18 + 2 : 0) +
		22 +
		panelsBlockH +
		footerH +
		PAD_BOTTOM;
	const H = even(spec.height ?? autoH);

	const fullRule = hRuleUrl(innerW, pal);
	const mark = showMark ? markUrl(pal, 18) : null;

	const resp = new ImageResponse(
		(
			<div
				style={{
					width: W,
					height: H,
					display: 'flex',
					position: 'relative',
					background: pal.paper,
					color: pal.ink,
					border: frame === 'solid' ? `${BORDER}px solid ${pal.ink}` : 'none',
				}}
			>
				{frame === 'dotted' && <Img src={hRuleUrl(W, pal)} width={W} height={2} style={{ position: 'absolute', left: 0, top: 0 }} />}
				{frame === 'dotted' && <Img src={hRuleUrl(W, pal)} width={W} height={2} style={{ position: 'absolute', left: 0, bottom: 0 }} />}
				{frame === 'dotted' && <Img src={vRuleUrl(H, pal)} width={2} height={H} style={{ position: 'absolute', left: 0, top: 0 }} />}
				{frame === 'dotted' && <Img src={vRuleUrl(H, pal)} width={2} height={H} style={{ position: 'absolute', right: 0, top: 0 }} />}

				<div
					style={{
						width: '100%',
						height: '100%',
						display: 'flex',
						flexDirection: 'column',
						paddingLeft: PAD_X + (frame === 'dotted' ? BORDER : 0),
						paddingRight: PAD_X + (frame === 'dotted' ? BORDER : 0),
						paddingTop: PAD_TOP + (frame === 'dotted' ? BORDER : 0),
						paddingBottom: PAD_BOTTOM + (frame === 'dotted' ? BORDER : 0),
					}}
				>

				{/* Header */}
				<div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', width: innerW, minHeight: headerH }}>
					<div style={{ display: 'flex', flexDirection: 'column', maxWidth: showMark ? innerW - 64 : innerW }}>
						<span style={{ fontFamily: 'Bricolage', fontWeight: 800, fontSize: 34, lineHeight: 1.05, letterSpacing: '-0.035em', color: pal.ink }}>
							{spec.title}
						</span>
						{spec.subtitle && (
							<span style={{ fontFamily: 'DM Mono', fontSize: 13, lineHeight: 1.35, color: pal.deep, marginTop: 8 }}>
								{spec.subtitle}
							</span>
						)}
					</div>
					{mark && <Img src={mark} width={36} height={36} />}
				</div>

				<div style={{ display: 'flex', marginTop: 18 }}>
					<Img src={fullRule} width={even(innerW)} height={2} />
				</div>

				{/* Optional KPI stat strip */}
				{spec.stats && spec.stats.length > 0 && (
					<div style={{ display: 'flex', flexDirection: 'column', width: innerW }}>
						<div style={{ display: 'flex', alignItems: 'stretch', width: innerW, height: statsH, marginTop: 18, marginBottom: 18 }}>
							{spec.stats.map((st, idx) => (
								<div key={`${st.label}-${idx}`} style={{ display: 'flex', flex: 1, alignItems: 'stretch' }}>
									{idx > 0 && (
										<div style={{ display: 'flex', marginRight: 22 }}>
											<Img src={vRuleUrl(statsH, pal)} width={2} height={statsH} />
										</div>
									)}
									<div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', paddingRight: idx < spec.stats!.length - 1 ? 18 : 0 }}>
										<span style={{ fontFamily: 'DM Mono', fontSize: 11, letterSpacing: '0.06em', textTransform: 'uppercase', lineHeight: 1, color: pal.soft }}>
											{st.label}
										</span>
										<span style={{ fontFamily: 'Bricolage', fontWeight: 800, fontSize: 44, lineHeight: 1, letterSpacing: '-0.035em', color: pal.ink, marginTop: 8, marginBottom: 6 }}>
											{st.value}
										</span>
										{st.note && (
											<span style={{ fontFamily: 'DM Mono', fontSize: 12, lineHeight: 1.2, color: pal.deep }}>
												{st.note}
											</span>
										)}
									</div>
								</div>
							))}
						</div>
						<Img src={fullRule} width={even(innerW)} height={2} />
					</div>
				)}

				{/* Panel rows */}
				<div style={{ display: 'flex', flexDirection: 'column', marginTop: 22, width: innerW }}>
					{rowPlan.map((row, rIdx) => {
						const vRule = row.panels.length > 1 ? vRuleUrl(row.height, pal) : null;
						return (
							<div key={rIdx} style={{ display: 'flex', flexDirection: 'column', width: innerW }}>
								{rIdx > 0 && (
									<div style={{ display: 'flex', marginTop: rowGap, marginBottom: rowGap }}>
										<Img src={fullRule} width={even(innerW)} height={2} />
									</div>
								)}
								<div style={{ display: 'flex', alignItems: 'flex-start', width: innerW }}>
									{row.panels.map((p, cIdx) => (
										<div key={cIdx} style={{ display: 'flex', alignItems: 'flex-start' }}>
											{cIdx > 0 && vRule && (
												<div style={{ display: 'flex', marginLeft: colGap / 2, marginRight: colGap / 2 }}>
													<Img src={vRule} width={2} height={even(row.height)} />
												</div>
											)}
											{renderPanel(p, row.widths[cIdx], pal, row.compact)}
										</div>
									))}
								</div>
							</div>
						);
					})}
				</div>

				{/* Footer */}
				{spec.footer && (
					<div style={{ display: 'flex', flexDirection: 'column', width: innerW, marginTop: 'auto', paddingTop: 16 }}>
						<Img src={fullRule} width={even(innerW)} height={2} />
						<span style={{ fontFamily: 'DM Mono', fontSize: 12, lineHeight: 1.4, color: pal.soft, marginTop: 12 }}>
							{spec.footer}
						</span>
					</div>
				)}
				</div>
			</div>
		),
		{
			width: W,
			height: H,
			fonts: [
				{ name: 'Bricolage', data: FONT_DISPLAY_BOLD, weight: 800, style: 'normal' },
				{ name: 'Bricolage', data: FONT_DISPLAY_REG, weight: 400, style: 'normal' },
				{ name: 'DM Mono', data: FONT_MONO, weight: 400, style: 'normal' },
			],
		},
	);

	return Buffer.from(await resp.arrayBuffer());
}

// ---- CSV ingestion helper ----

function parseCsvTable(text: string): { headers: string[]; rows: string[][] } {
	const lines = text
		.split(/\r?\n/)
		.map((l) => l.trim())
		.filter((l) => l.length > 0 && !l.startsWith('#'));
	if (lines.length === 0) throw new Error('CSV file is empty');
	const splitRow = (line: string) => {
		const sep = line.includes('\t') && !line.includes(',') ? '\t' : ',';
		return line.split(sep).map((c) => c.trim().replace(/^"(.*)"$/, '$1'));
	};
	return { headers: splitRow(lines[0]), rows: lines.slice(1).map(splitRow) };
}

function panelFromCsv(
	csvPath: string,
	type: PanelSpec['type'],
	opts: { unit?: string; better?: BetterDir; deltaMode?: DeltaMode; normalize?: boolean; xScale?: 'linear' | 'even'; yScale?: 'linear' | 'log'; refs?: ReferenceLine[]; bins?: number },
): PanelSpec {
	const { headers, rows } = parseCsvTable(readFileSync(resolve(csvPath), 'utf8'));
	if (type === 'histogram') {
		const colIdx = headers.length > 1 && Number.isNaN(Number(rows[0]?.[0])) ? 1 : 0;
		const samples = rows.map((r) => Number(r[colIdx])).filter(Number.isFinite);
		return { type: 'histogram', samples, bins: opts.bins, unit: opts.unit, reference: opts.refs };
	}
	if (type === 'table') {
		return { type: 'table', columns: headers, rows };
	}
	if (type === 'line') {
		const series = headers.slice(1).map((name, si) => ({
			name,
			strong: si === 0,
			points: rows.map((r) => [Number(r[0]), Number(r[si + 1])] as [number, number]).filter(([x, y]) => Number.isFinite(x) && Number.isFinite(y)),
		}));
		return { type: 'line', series, yUnit: opts.unit, xScale: opts.xScale, yScale: opts.yScale, reference: opts.refs };
	}
	if (type === 'heatmap') {
		return {
			type: 'heatmap',
			cols: headers.slice(1),
			rows: rows.map((r) => ({ name: r[0], values: r.slice(1).map((v) => (v === '' || v === '-' ? null : Number(v))) })),
			unit: opts.unit,
		};
	}
	if (type === 'bar') {
		return {
			type: 'bar',
			unit: opts.unit,
			reference: opts.refs,
			rows: rows.map((r, idx) => ({ name: r[0], value: Number(r[1]), strong: idx === 0 })),
		};
	}
	if (type === 'columns') {
		return {
			type: 'columns',
			series: headers.slice(1),
			unit: opts.unit,
			better: opts.better,
			deltaMode: opts.deltaMode,
			yScale: opts.yScale,
			reference: opts.refs,
			categories: rows.map((r) => ({ name: r[0], values: r.slice(1).map(Number) })),
		};
	}
	if (type === 'breakdown') {
		return {
			type: 'breakdown',
			segments: headers.slice(1),
			unit: opts.unit,
			normalize: opts.normalize,
			better: opts.better,
			deltaMode: opts.deltaMode,
			reference: opts.refs,
			rows: rows.map((r, idx) => ({ name: r[0], values: r.slice(1).map(Number), strong: idx === rows.length - 1 })),
		};
	}
	if (type === 'delta') {
		return {
			type: 'delta',
			unit: opts.unit,
			better: opts.better,
			rows: rows.map((r) => ({ name: r[0], value: Number(r[1]) })),
		};
	}
	return {
		type: 'compare',
		series: headers.slice(1),
		unit: opts.unit,
		better: opts.better,
		deltaMode: opts.deltaMode,
		reference: opts.refs,
		rows: rows.map((r) => ({ name: r[0], values: r.slice(1).map(Number) })),
	};
}

// ---- CLI ----

const HELP = `Usage:
  bun run chart -- spec.json [--out out.png] [--width N] [--height N] [--invert | --both] [--frame solid|dotted|none] [--no-mark]
  bun run chart -- a.json b.json ... [--out-dir dir/] [--both]
  bun run chart -- --csv data.csv --type line|compare|bar|columns|heatmap|histogram|table --title "..." --out out.png [--both]

Options:
  --both     Render both light (<name>.png) and inverted dark (<name>-dark.png) PNGs
  --invert   Render only the inverted dark theme PNG

Quick inline mode (no JSON file needed):
  bun run chart -- --type compare --title "Warm boot" --unit ms --better lower \\
    --series "main,This PR" --row "Done:664.8,34.3" --row "First list:766.3,139.1" --out boot.png

Panel types (single panel, "panels": [...], or arbitrary "rowsLayout": [[...], [...]]):
  bar        Horizontal ranked bars (rows: [{ name, value, strong?, delta?, note? }])
  compare    Grouped before/after bars (series, rows: [{ name, values }], better: lower|higher)
  line       Line/area chart (series: [{ name, points, band?, strong?, style? }], xScale: linear|even, yScale: linear|log, annotations)
  columns    Vertical single or grouped columns (series?, categories, yScale: linear|log)
  breakdown  Stacked horizontal bars (segments, rows, normalize?)
  range      Horizontal min/median/p95/max whiskers (rows: [{ name, min, p50, p95?, max, delta? }])
  delta      Diverging +/- change bars centered on zero (rows: [{ name, value }], better: lower|higher)
  waterfall  Cumulative attribution steps (steps: [{ name, value, kind?: start|delta|total }])
  scatter    2D tradeoff plot with optional movement arrows (points, arrows: [{ from, to, label? }])
  heatmap    2D Bayer-dithered intensity matrix (cols, rows: [{ name, values }], dense: high|low)
  histogram  Distribution bars from raw samples[] (auto p50/p95/p99) or buckets[]
  table      Calcite-styled metrics table (columns, rows, align?)

Top-level options:
  title, subtitle, footer, stats: [{ label, value, note? }], width, height, mark, invert, frame: solid|dotted|none, ink, paper
`;

interface Job {
	spec: ChartSpec;
	outPath: string;
}

function darkVariantPath(lightPath: string): string {
	const ext = extname(lightPath) || '.png';
	const stem = basename(lightPath, ext);
	if (stem.endsWith('-dark')) {
		throw new Error(`--both expects the light output path without a -dark suffix (got ${lightPath})`);
	}
	return join(dirname(lightPath), `${stem}-dark${ext}`);
}

function expandThemeJobs(jobs: Job[], both: boolean): Job[] {
	if (!both) return jobs;
	const expanded: Job[] = [];
	for (const job of jobs) {
		expanded.push({ spec: { ...job.spec, invert: false }, outPath: job.outPath });
		expanded.push({ spec: { ...job.spec, invert: true }, outPath: darkVariantPath(job.outPath) });
	}
	return expanded;
}

function parseCLI(argv: string[]): Job[] {
	const specFiles: string[] = [];
	let outPath: string | undefined;
	let outDir: string | undefined;
	let csvFile: string | undefined;
	let type: PanelSpec['type'] = 'bar';
	let title = '';
	let subtitle: string | undefined;
	let footer: string | undefined;
	let unit: string | undefined;
	let better: BetterDir | undefined;
	let deltaMode: DeltaMode | undefined;
	let width: number | undefined;
	let height: number | undefined;
	let bins: number | undefined;
	let invert = false;
	let both = false;
	let mark = true;
	let frame: FrameStyle | undefined;
	let normalize = false;
	let xScale: 'linear' | 'even' | undefined;
	let yScale: 'linear' | 'log' | undefined;
	let seriesNames: string[] = [];
	const rawRows: string[] = [];
	const rawStats: string[] = [];
	const rawRefs: string[] = [];

	for (let i = 0; i < argv.length; i++) {
		const a = argv[i];
		const next = () => {
			if (i + 1 >= argv.length) throw new Error(`missing value for ${a}`);
			return argv[++i];
		};
		if (a === '-h' || a === '--help') {
			console.log(HELP);
			process.exit(0);
		} else if (a === '-o' || a === '--out') outPath = next();
		else if (a === '--out-dir') outDir = next();
		else if (a === '--csv') csvFile = next();
		else if (a === '--type') type = next() as PanelSpec['type'];
		else if (a === '--title') title = next();
		else if (a === '--subtitle') subtitle = next();
		else if (a === '--footer') footer = next();
		else if (a === '--unit') unit = next();
		else if (a === '--better') better = next() as BetterDir;
		else if (a === '--delta') deltaMode = next() as DeltaMode;
		else if (a === '--width') width = Number(next());
		else if (a === '--height') height = Number(next());
		else if (a === '--bins') bins = Number(next());
		else if (a === '--invert') invert = true;
		else if (a === '--both') both = true;
		else if (a === '--theme') invert = next() === 'invert';
		else if (a === '--frame') frame = next() as FrameStyle;
		else if (a === '--no-mark') mark = false;
		else if (a === '--normalize') normalize = true;
		else if (a === '--x-scale') xScale = next() as 'linear' | 'even';
		else if (a === '--y-scale') yScale = next() as 'linear' | 'log';
		else if (a === '--series' || a === '--segments') seriesNames = next().split(',').map((s) => s.trim()).filter(Boolean);
		else if (a === '--row' || a === '--cat' || a === '--step') rawRows.push(next());
		else if (a === '--stat') rawStats.push(next());
		else if (a === '--ref') rawRefs.push(next());
		else if (!a.startsWith('-')) specFiles.push(a);
		else throw new Error(`unknown argument: ${a}`);
	}

	if (both && invert) {
		throw new Error('cannot combine --both with --invert');
	}

	const overrides = {
		...(width !== undefined ? { width } : {}),
		...(height !== undefined ? { height } : {}),
		...(invert ? { invert: true } : {}),
		...(frame !== undefined ? { frame } : {}),
		...(!mark ? { mark: false } : {}),
	};

	if (specFiles.length > 0) {
		return expandThemeJobs(
			specFiles.map((file) => {
				const abs = resolve(file);
				const loaded = JSON.parse(readFileSync(abs, 'utf8')) as ChartSpec;
				const stem = basename(abs, extname(abs));
				const target = outPath && specFiles.length === 1 ? resolve(outPath) : outDir ? resolve(join(outDir, `${stem}.png`)) : resolve(join(dirname(abs), `${stem}.png`));
				return { spec: { ...loaded, ...overrides }, outPath: target };
			}),
			both,
		);
	}

	const stats: StatTile[] | undefined =
		rawStats.length > 0
			? rawStats.map((s) => {
					const [label, value, note] = s.split(':').map((p) => p.trim());
					return { label, value, ...(note ? { note } : {}) };
				})
			: undefined;

	const refs: ReferenceLine[] | undefined =
		rawRefs.length > 0
			? rawRefs.map((r) => {
					const [v, label] = r.split(':').map((p) => p.trim());
					return { value: Number(v), ...(label ? { label } : {}) };
				})
			: undefined;

	const base: BaseSpec = { title: title || 'Chart', subtitle, footer, stats, width, height, mark, invert, frame };

	if (csvFile) {
		const panel = panelFromCsv(csvFile, type, { unit, better, deltaMode, normalize, xScale, yScale, refs, bins });
		const target = outPath ? resolve(outPath) : resolve(join(dirname(resolve(csvFile)), `${basename(csvFile, extname(csvFile))}.png`));
		return expandThemeJobs([{ spec: { ...base, ...panel }, outPath: target }], both);
	}

	if (!title || rawRows.length === 0) {
		throw new Error('pass spec.json file(s), --csv file.csv, or --title with one or more --row flags (run with --help)');
	}

	let panel: PanelSpec;
	if (type === 'bar') {
		panel = {
			type: 'bar',
			unit,
			reference: refs,
			rows: rawRows.map((raw, idx) => {
				const [name, rest] = raw.split(':');
				const parts = (rest ?? '').split(',');
				return { name: name.trim(), value: Number(parts[0]), strong: idx === 0, ...(parts[1] ? { delta: parts[1].trim() } : {}) };
			}),
		};
	} else if (type === 'compare' || type === 'grouped-bar') {
		panel = {
			type: 'compare',
			series: seriesNames.length > 0 ? seriesNames : ['main', 'This PR'],
			unit,
			better,
			deltaMode,
			reference: refs,
			rows: rawRows.map((raw) => {
				const [name, rest] = raw.split(':');
				return { name: name.trim(), values: (rest ?? '').split(',').map((v) => Number(v.trim())) };
			}),
		};
	} else if (type === 'columns') {
		panel = {
			type: 'columns',
			series: seriesNames.length > 0 ? seriesNames : undefined,
			unit,
			better,
			deltaMode,
			yScale,
			reference: refs,
			categories: rawRows.map((raw) => {
				const [name, rest] = raw.split(':');
				return { name: name.trim(), values: (rest ?? '').split(',').map((v) => Number(v.trim())) };
			}),
		};
	} else if (type === 'breakdown') {
		panel = {
			type: 'breakdown',
			segments: seriesNames.length > 0 ? seriesNames : ['Part 1', 'Part 2'],
			unit,
			normalize,
			better,
			deltaMode,
			reference: refs,
			rows: rawRows.map((raw, idx) => {
				const [name, rest] = raw.split(':');
				return { name: name.trim(), values: (rest ?? '').split(',').map((v) => Number(v.trim())), strong: idx === rawRows.length - 1 };
			}),
		};
	} else if (type === 'range') {
		panel = {
			type: 'range',
			unit,
			reference: refs,
			rows: rawRows.map((raw, idx) => {
				const [name, rest] = raw.split(':');
				const nums = (rest ?? '').split(',').map((v) => Number(v.trim()));
				return nums.length >= 4
					? { name: name.trim(), min: nums[0], p50: nums[1], p95: nums[2], max: nums[3], strong: idx === rawRows.length - 1 }
					: { name: name.trim(), min: nums[0], p50: nums[1], max: nums[2], strong: idx === rawRows.length - 1 };
			}),
		};
	} else if (type === 'delta') {
		panel = {
			type: 'delta',
			unit,
			better,
			rows: rawRows.map((raw) => {
				const [name, rest] = raw.split(':');
				return { name: name.trim(), value: Number((rest ?? '0').trim()) };
			}),
		};
	} else if (type === 'waterfall') {
		panel = {
			type: 'waterfall',
			unit,
			better,
			reference: refs,
			steps: rawRows.map((raw, idx) => {
				const [name, rest, kind] = raw.split(':');
				return {
					name: name.trim(),
					value: Number((rest ?? '0').trim()),
					kind: (kind?.trim() as 'start' | 'delta' | 'total' | undefined) ?? (idx === 0 ? 'start' : idx === rawRows.length - 1 ? 'total' : 'delta'),
				};
			}),
		};
	} else {
		panel = {
			type: 'line',
			yUnit: unit,
			xScale,
			yScale,
			reference: refs,
			series: rawRows.map((raw, idx) => {
				const [name, rest] = raw.split(':');
				const pts: [number, number][] = (rest ?? '').split(',').map((pair) => {
					const [x, y] = pair.trim().split('=');
					return [Number(x), Number(y)];
				});
				return { name: name.trim(), points: pts, strong: idx === 0 };
			}),
		};
	}

	return expandThemeJobs([{ spec: { ...base, ...panel }, outPath: resolve(outPath ?? 'chart.png') }], both);
}

const SCRIPT_FILE = fileURLToPath(import.meta.url);
const isMain = Boolean(process.argv[1]) && resolve(process.argv[1]) === SCRIPT_FILE;

if (isMain) {
	try {
		const jobs = parseCLI(process.argv.slice(2));
		for (const job of jobs) {
			const buf = await renderChartPNG(job.spec);
			mkdirSync(dirname(job.outPath), { recursive: true });
			writeFileSync(job.outPath, buf);
			console.log('wrote', job.outPath, `(${buf.length} bytes)`);
		}
	} catch (err) {
		console.error('chart:', err instanceof Error ? err.message : String(err));
		process.exit(1);
	}
}
