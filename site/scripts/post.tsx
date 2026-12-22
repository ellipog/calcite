// Renders a 1600 × 900 social post PNG and a 30 fps stepped-motion MP4 in Calcite's site style
// from a JSON spec in scripts/posts/. Run from site/:
//   bun run post -- scripts/posts/phase-6.json
//   bun run post -- scripts/posts/phase-6.json --png      (PNG only)
//   bun run post -- scripts/posts/phase-6.json --mp4      (MP4 only)
//   bun run post -- scripts/posts/phase-6.json --out path/prefix

import { execFileSync, spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { ImageResponse } from 'next/og';
import { B, CHUNK, forget, frame, generate, groundAt, hash, isLoaded, reseed, SEA } from '../src/lib/brand/blocks';
import { BANNER_SEED } from '../src/lib/brand/hero';
import { threshold } from '../src/lib/dither/bayer';
import { MARK, markBits } from '../src/lib/dither/mark';
import { clamp01, INK, PAPER, rgb } from '../src/lib/dither/math';
import { q4 } from '../src/lib/dither/tiles';
import { bitsToPNG } from '../src/lib/png';

export interface PostSpec {
	kicker?: string;
	title: string;
	status: string;
	statusNote: string;
	/** Progress bar value in [0, 1]. Values >= 1 draw solid without a marching edge. */
	progress: number;
	chart: {
		title: string;
		subtitle: string;
		points: [number, number][];
		yMax?: number;
		yTicks: number[];
		xTicks: number[];
		xLastLabel?: string;
		startLabel?: string;
		endTitle: string;
		endNote: string;
	};
	checklist: {
		title: string;
		subtitle: string;
		items: { label: string; value: string; status: 'done' | 'running' | 'next' }[];
	};
	stats: { label: string; value: string; note: string }[];
	url?: string;
	seed?: number;
	/** Video length in seconds (default 9). */
	duration?: number;
}

const W = 1600;
const H = 900;
const SIDE = 56;
const DEEP = '#1A2766';
const [IR, IG, IB] = rgb(INK);
const [PR, PG, PB] = rgb(PAPER);

const MARK_X = SIDE;
const MARK_Y = 30;
const MARK_CELLS = 22;
const MARK_SIZE = MARK_CELLS * 2; // 44

const PROG_X = SIDE;
const PROG_Y = 174;
const PROG_W = W - SIDE * 2; // 1488
const PROG_H = 20;

const RULE1_Y = 216;
const MID_Y = RULE1_Y + 2; // 218
const MID_H = 326;
const RULE2_Y = MID_Y + MID_H; // 544
const STAT_Y = RULE2_Y + 2; // 546
const STAT_H = 122;
const RULE3_Y = STAT_Y + STAT_H; // 668
const WORLD_Y = RULE3_Y + 2; // 670
const WORLD_H = H - WORLD_Y; // 230

const CHART_W = 928;
const CHART_H = 256;
const CHART_X = SIDE;
const CHART_Y = MID_Y + 60;
const RIGHT_X = SIDE + CHART_W + 50;
const RIGHT_W = W - SIDE - RIGHT_X; // 510

const STEP_EDGE = [12, 8, 4];
const VIEW = 14;

const ORDER = (() => {
	const o: [number, number, number][] = [];
	for (let z = -VIEW; z <= VIEW; z++) {
		for (let x = -VIEW; x <= VIEW; x++) {
			if (x * x + z * z <= VIEW * VIEW) o.push([x, z, Math.hypot(x, z) + hash(x + 500, z) * 1.2]);
		}
	}
	return o.sort((a, b) => a[2] - b[2]);
})();

const pngUrl = (buf: Buffer) => `data:image/png;base64,${buf.toString('base64')}`;

function renderHRule(widthPx: number) {
	const cols = widthPx / 2;
	const bits = new Uint8Array(cols);
	for (let x = 0; x < cols; x++) bits[x] = x % 2 === 0 ? 1 : 0;
	return pngUrl(bitsToPNG(bits, cols, 1, 2, INK, PAPER));
}

function renderVRule(heightPx: number) {
	const rows = heightPx / 2;
	const bits = new Uint8Array(rows);
	for (let y = 0; y < rows; y++) bits[y] = y % 2 === 0 ? 1 : 0;
	return pngUrl(bitsToPNG(bits, 1, rows, 2, INK, PAPER));
}

function startCam(seed: number) {
	reseed(seed);
	forget();
	let cam = { x: 1000, y: 3000 };
	for (let i = 0; i < 400; i++) {
		const x = 1000 + i * 97, y = 3000 - i * 61, g = groundAt(x, y);
		if (g > SEA + 4 && g < SEA + 16 && groundAt(x, y - 260) < SEA + 24) {
			cam = { x, y };
			break;
		}
	}
	return cam;
}

function buildChartTone(chart: PostSpec['chart']) {
	const cols = CHART_W / 2;
	const rows = CHART_H / 2;
	const L = 24;
	const R = cols - 92;
	const Tp = 8;
	const B = rows - 16;
	const pts = chart.points;
	const xMin = pts[0][0];
	const xMax = pts[pts.length - 1][0];
	const yMin = 0;
	const yMax = chart.yMax ?? Math.max(...chart.yTicks, ...pts.map((p) => p[1]));
	const X = (x: number) => L + ((x - xMin) / (xMax - xMin || 1)) * (R - L);
	const Y = (y: number) => B - ((y - yMin) / (yMax - yMin || 1)) * (B - Tp);

	const interp = (xv: number) => {
		if (xv <= pts[0][0]) return pts[0][1];
		for (let i = 1; i < pts.length; i++) {
			if (xv <= pts[i][0]) {
				const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
				return y0 + ((y1 - y0) * (xv - x0)) / (x1 - x0 || 1);
			}
		}
		return pts[pts.length - 1][1];
	};

	const tone = new Float32Array(cols * rows);
	const set = (x: number, y: number, v: number) => {
		const xi = Math.round(x), yi = Math.round(y);
		if (xi >= 0 && yi >= 0 && xi < cols && yi < rows) tone[yi * cols + xi] = Math.max(tone[yi * cols + xi], v);
	};

	const areaStrength = 0.62;
	for (let x = L; x <= R; x++) {
		const xv = xMin + ((x - L) / (R - L)) * (xMax - xMin);
		const topY = Math.ceil(Y(interp(xv))) + 2;
		for (let y = topY; y < B; y++) {
			set(x, y, 0.04 + (areaStrength - 0.04) * Math.pow(1 - (B - y) / (B - Tp), 1.6));
		}
	}

	for (const v of chart.yTicks) {
		if (v === 0) continue;
		const y = Math.round(Y(v));
		for (let x = L; x <= R; x += 4) {
			const idx = y * cols + x;
			if (tone[idx] > 0.2) tone[idx] = 0;
			else set(x, y, 1);
		}
	}

	for (let i = 1; i < pts.length; i++) {
		const ax = X(pts[i - 1][0]), ay = Y(pts[i - 1][1]);
		const bx = X(pts[i][0]), by = Y(pts[i][1]);
		const n = Math.max(1, Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(by - ay))));
		for (let k = 0; k <= n; k++) set(ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n, 1);
	}

	for (let i = 0; i < pts.length; i++) {
		const [rx, ry] = pts[i];
		const cx = Math.round(X(rx)), cy = Math.round(Y(ry));
		const rad = i === 0 || i === pts.length - 1 ? 2 : 1;
		for (let dy = -rad; dy <= rad; dy++) for (let dx = -rad; dx <= rad; dx++) set(cx + dx, cy + dy, 1);
	}

	for (let x = L; x <= R; x++) set(x, B, 1);
	for (const v of chart.xTicks) {
		const cx = Math.round(X(v));
		set(cx, B + 1, 1);
		set(cx, B + 2, 1);
	}

	return { cols, rows, L, R, Tp, B, X, Y, tone };
}

function setCell(buf: Uint8Array, px: number, py: number, ink: boolean) {
	const r = ink ? IR : PR, g = ink ? IG : PG, b = ink ? IB : PB;
	for (let dy = 0; dy < 2; dy++) {
		const y = py + dy;
		if (y < 0 || y >= H) continue;
		for (let dx = 0; dx < 2; dx++) {
			const x = px + dx;
			if (x < 0 || x >= W) continue;
			const o = (y * W + x) * 4;
			buf[o] = r;
			buf[o + 1] = g;
			buf[o + 2] = b;
			buf[o + 3] = 255;
		}
	}
}

function copyRegionDissolve(dst: Uint8Array, src: Uint8Array, rx: number, ry: number, rw: number, rh: number, k: number) {
	if (k <= 0) return;
	const lvl = k >= 8 ? 1.1 : k / 8;
	const x1 = Math.min(W, rx + rw);
	const y1 = Math.min(H, ry + rh);
	for (let y = Math.max(0, ry); y < y1; y++) {
		const cy = y >> 1;
		for (let x = Math.max(0, rx); x < x1; x++) {
			const o = (y * W + x) * 4;
			if (src[o] === PR && src[o + 1] === PG && src[o + 2] === PB) continue;
			if (lvl > threshold(x >> 1, cy, 8)) {
				dst[o] = src[o];
				dst[o + 1] = src[o + 1];
				dst[o + 2] = src[o + 2];
				dst[o + 3] = 255;
			}
		}
	}
}

function drawProgress(dst: Uint8Array, value: number, stepK: number) {
	const pCols = PROG_W / 2;
	const pRows = PROG_H / 2;
	const Bedge = 6;
	const done = value >= 1;
	const f = done ? pCols : Math.min(pCols - Bedge - 6, Math.round(-Bedge + clamp01(value) * (pCols + Bedge)));
	for (let y = 0; y < pRows; y++) {
		for (let x = 0; x < pCols; x++) {
			const px = x - stepK;
			let on = q4(px, y) < 1;
			if (x < f) on = true;
			else if (!done && x >= f && x < f + Bedge) on = on || q4(px, y) < STEP_EDGE[(x - f) >> 1];
			if (on) setCell(dst, PROG_X + x * 2, PROG_Y + y * 2, true);
		}
	}
}

function drawRunningSquare(dst: Uint8Array, sx: number, sy: number, stepK: number, revealK: number) {
	if (revealK <= 0) return;
	for (let y = 0; y < 7; y++) {
		for (let x = 0; x < 7; x++) {
			const border = x === 0 || y === 0 || x === 6 || y === 6;
			const diag = (((x - stepK + y) % 4) + 4) % 4 < 2;
			if ((border || diag) && (revealK >= 8 || revealK / 8 > threshold(x, y, 8))) {
				setCell(dst, sx + x * 2, sy + y * 2, true);
			}
		}
	}
}

async function renderUILayer(spec: PostSpec, chart: ReturnType<typeof buildChartTone>, staticEmbeds?: { worldSrc: string; markSrc: string; progressSrc: string; chartSrc: string; runSqSrc: string }) {
	const fontsDir = join(process.cwd(), 'src/app/fonts');
	const fontDisplayBold = readFileSync(join(fontsDir, 'BricolageGrotesque-ExtraBold.ttf'));
	const fontDisplayReg = readFileSync(join(fontsDir, 'BricolageGrotesque-Regular.woff'));
	const fontMono = readFileSync(join(fontsDir, 'DMMono-Regular.ttf'));

	const hRuleFull = renderHRule(W);
	const hRuleLeft = renderHRule(CHART_W);
	const hRuleRight = renderHRule(RIGHT_W);
	const vRuleMid = renderVRule(MID_H);
	const vRuleStat = renderVRule(STAT_H);

	const kicker = spec.kicker ?? 'Minecraft: Java Edition 26.4.1';
	const urlText = spec.url ?? 'calcitemc.com';
	const pts = spec.chart.points;
	const firstPt = pts[0];
	const lastPt = pts[pts.length - 1];
	const lastTick = spec.chart.xTicks[spec.chart.xTicks.length - 1];
	const rowStep = Math.floor(260 / Math.max(1, spec.checklist.items.length));

	const resp = new ImageResponse(
		(
			<div style={{ width: W, height: H, display: 'flex', background: PAPER, color: INK, position: 'relative' }}>
				{staticEmbeds && (
					/* eslint-disable-next-line @next/next/no-img-element */
					<img src={staticEmbeds.worldSrc} width={W} height={WORLD_H} alt="" style={{ position: 'absolute', left: 0, top: WORLD_Y }} />
				)}
				{staticEmbeds && (
					/* eslint-disable-next-line @next/next/no-img-element */
					<img src={staticEmbeds.markSrc} width={MARK_SIZE} height={MARK_SIZE} alt="" style={{ position: 'absolute', left: MARK_X, top: MARK_Y }} />
				)}
				<div style={{ position: 'absolute', left: MARK_X + MARK_SIZE + 14, top: 30, fontFamily: 'Bricolage', fontWeight: 800, fontSize: 42, lineHeight: 0.86, letterSpacing: '-0.05em' }}>
					calcite
				</div>
				<div style={{ position: 'absolute', right: SIDE, top: 43, display: 'flex', alignItems: 'center', gap: 16, fontFamily: 'DM Mono', fontSize: 15, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
					<span>{kicker}</span>
					<div style={{ display: 'flex', gap: 6 }}>
						{Array.from({ length: 8 }, (_, i) => (
							<div key={i} style={{ width: 2, height: 2, background: INK }} />
						))}
					</div>
				</div>

				<div style={{ position: 'absolute', left: SIDE, top: 96, fontFamily: 'Bricolage', fontWeight: 800, fontSize: 64, lineHeight: 0.92, letterSpacing: '-0.035em' }}>
					{spec.title}
				</div>
				<div style={{ position: 'absolute', right: SIDE, top: 94, display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
					<div style={{ fontFamily: 'Bricolage', fontWeight: 800, fontSize: 44, lineHeight: 0.94, letterSpacing: '-0.035em' }}>
						{spec.status}
					</div>
					<div style={{ fontFamily: 'DM Mono', fontSize: 14, color: DEEP, marginTop: 6 }}>
						{spec.statusNote}
					</div>
				</div>

				{staticEmbeds && (
					/* eslint-disable-next-line @next/next/no-img-element */
					<img src={staticEmbeds.progressSrc} width={PROG_W} height={PROG_H} alt="" style={{ position: 'absolute', left: PROG_X, top: PROG_Y }} />
				)}

				{/* eslint-disable-next-line @next/next/no-img-element */}
				<img src={hRuleFull} width={W} height={2} alt="" style={{ position: 'absolute', left: 0, top: RULE1_Y }} />

				{/* Left: chart */}
				<div style={{ position: 'absolute', left: CHART_X, top: MID_Y + 18, width: CHART_W, display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
					<span style={{ fontFamily: 'Bricolage', fontWeight: 800, fontSize: 22, letterSpacing: '-0.025em' }}>{spec.chart.title}</span>
					<span style={{ fontFamily: 'DM Mono', fontSize: 13, letterSpacing: '0.04em', color: DEEP }}>{spec.chart.subtitle}</span>
				</div>
				{/* eslint-disable-next-line @next/next/no-img-element */}
				<img src={hRuleLeft} width={CHART_W} height={2} alt="" style={{ position: 'absolute', left: CHART_X, top: MID_Y + 50 }} />

				{staticEmbeds && (
					/* eslint-disable-next-line @next/next/no-img-element */
					<img src={staticEmbeds.chartSrc} width={CHART_W} height={CHART_H} alt="" style={{ position: 'absolute', left: CHART_X, top: CHART_Y }} />
				)}

				{spec.chart.yTicks.map((v) => (
					<div key={`y-${v}`} style={{ position: 'absolute', left: CHART_X, width: chart.L * 2 - 10, top: CHART_Y + Math.round(chart.Y(v) * 2) - 7, display: 'flex', justifyContent: 'flex-end', fontFamily: 'DM Mono', fontSize: 13, lineHeight: 1, color: INK }}>
						{v}
					</div>
				))}
				{spec.chart.xTicks.map((v) => {
					const isLast = v === lastTick && spec.chart.xLastLabel;
					const w = isLast ? 96 : 40;
					return (
						<div key={`x-${v}`} style={{ position: 'absolute', left: CHART_X + Math.round(chart.X(v) * 2) - w / 2, width: w, top: CHART_Y + chart.B * 2 + 10, display: 'flex', justifyContent: 'center', fontFamily: 'DM Mono', fontSize: 13, lineHeight: 1, whiteSpace: 'nowrap', color: INK }}>
							{isLast ? spec.chart.xLastLabel : `${v}`}
						</div>
					);
				})}

				{spec.chart.startLabel && (
					<div style={{ position: 'absolute', left: CHART_X + Math.round(chart.X(firstPt[0]) * 2) + 10, top: CHART_Y + Math.round(chart.Y(firstPt[1]) * 2) - 8, display: 'flex', background: PAPER, padding: '1px 5px', fontFamily: 'DM Mono', fontSize: 13, lineHeight: 1.2, color: INK }}>
						{spec.chart.startLabel}
					</div>
				)}
				<div style={{ position: 'absolute', left: CHART_X + Math.round(chart.X(lastPt[0]) * 2) + 14, top: Math.max(CHART_Y + 4, CHART_Y + Math.round(chart.Y(lastPt[1]) * 2) - 34), display: 'flex', flexDirection: 'column', background: PAPER, padding: '2px 4px' }}>
					<span style={{ fontFamily: 'Bricolage', fontWeight: 800, fontSize: 24, lineHeight: 1, letterSpacing: '-0.03em' }}>{spec.chart.endTitle}</span>
					<span style={{ fontFamily: 'DM Mono', fontSize: 12, lineHeight: 1.3, color: DEEP, marginTop: 4 }}>{spec.chart.endNote}</span>
				</div>

				{/* eslint-disable-next-line @next/next/no-img-element */}
				<img src={vRuleMid} width={2} height={MID_H} alt="" style={{ position: 'absolute', left: SIDE + CHART_W + 24, top: MID_Y }} />

				{/* Right: checklist */}
				<div style={{ position: 'absolute', left: RIGHT_X, top: MID_Y + 18, width: RIGHT_W, display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
					<span style={{ fontFamily: 'Bricolage', fontWeight: 800, fontSize: 22, letterSpacing: '-0.025em' }}>{spec.checklist.title}</span>
					<span style={{ fontFamily: 'DM Mono', fontSize: 13, letterSpacing: '0.04em', color: DEEP }}>{spec.checklist.subtitle}</span>
				</div>
				{/* eslint-disable-next-line @next/next/no-img-element */}
				<img src={hRuleRight} width={RIGHT_W} height={2} alt="" style={{ position: 'absolute', left: RIGHT_X, top: MID_Y + 50 }} />

				{spec.checklist.items.map((g, idx) => {
					const rowY = MID_Y + 60 + idx * rowStep;
					return (
						<div key={g.label} style={{ position: 'absolute', left: RIGHT_X, top: rowY, width: RIGHT_W, height: rowStep, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
							<div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: rowStep - 4 }}>
								<div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
									{g.status === 'done' && <div style={{ width: 14, height: 14, background: INK }} />}
									{g.status === 'running' && (staticEmbeds ? (
										/* eslint-disable-next-line @next/next/no-img-element */
										<img src={staticEmbeds.runSqSrc} width={14} height={14} alt="" />
									) : (
										<div style={{ width: 14, height: 14, background: PAPER }} />
									))}
									{g.status === 'next' && <div style={{ width: 14, height: 14, border: `2px solid ${INK}`, background: PAPER }} />}
									<span style={{ fontFamily: 'Bricolage', fontWeight: g.status === 'running' ? 800 : 400, fontSize: 19, lineHeight: 1.2, color: g.status === 'next' ? DEEP : INK }}>
										{g.label}
									</span>
								</div>
								<span style={{ fontFamily: 'DM Mono', fontSize: 13, color: g.status === 'running' ? INK : DEEP }}>
									{g.value}
								</span>
							</div>
							{idx < spec.checklist.items.length - 1 && (
								/* eslint-disable-next-line @next/next/no-img-element */
								<img src={hRuleRight} width={RIGHT_W} height={2} alt="" />
							)}
						</div>
					);
				})}

				{/* eslint-disable-next-line @next/next/no-img-element */}
				<img src={hRuleFull} width={W} height={2} alt="" style={{ position: 'absolute', left: 0, top: RULE2_Y }} />

				{/* Bottom stats */}
				<div style={{ position: 'absolute', left: SIDE, top: STAT_Y, width: W - SIDE * 2, height: STAT_H, display: 'flex', alignItems: 'stretch' }}>
					{spec.stats.map((s, i) => (
						<div key={s.label} style={{ display: 'flex', flex: 1, alignItems: 'stretch' }}>
							{i > 0 && (
								<div style={{ display: 'flex', marginRight: 24 }}>
									{/* eslint-disable-next-line @next/next/no-img-element */}
									<img src={vRuleStat} width={2} height={STAT_H} alt="" />
								</div>
							)}
							<div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', paddingRight: i < spec.stats.length - 1 ? 20 : 0 }}>
								<span style={{ fontFamily: 'DM Mono', fontSize: 12, letterSpacing: '0.06em', textTransform: 'uppercase', lineHeight: 1 }}>{s.label}</span>
								<span style={{ fontFamily: 'Bricolage', fontWeight: 800, fontSize: 52, lineHeight: 1, letterSpacing: '-0.035em', marginTop: 9, marginBottom: 7 }}>{s.value}</span>
								<span style={{ fontFamily: 'DM Mono', fontSize: 12, lineHeight: 1.2, color: DEEP }}>{s.note}</span>
							</div>
						</div>
					))}
				</div>

				{/* eslint-disable-next-line @next/next/no-img-element */}
				<img src={hRuleFull} width={W} height={2} alt="" style={{ position: 'absolute', left: 0, top: RULE3_Y }} />

				<div style={{ position: 'absolute', right: SIDE, bottom: 22, display: 'flex', background: PAPER, padding: '5px 10px', fontFamily: 'DM Mono', fontSize: 14, letterSpacing: '0.04em', color: INK }}>
					{urlText}
				</div>
			</div>
		),
		{
			width: W,
			height: H,
			fonts: [
				{ name: 'Bricolage', data: fontDisplayBold, weight: 800, style: 'normal' },
				{ name: 'Bricolage', data: fontDisplayReg, weight: 400, style: 'normal' },
				{ name: 'DM Mono', data: fontMono, weight: 400, style: 'normal' },
			],
		},
	);

	return Buffer.from(await resp.arrayBuffer());
}

async function writePNG(spec: PostSpec, chart: ReturnType<typeof buildChartTone>, outPath: string) {
	const seed = spec.seed ?? BANNER_SEED;
	const cam = startCam(seed);
	const ccx = Math.floor(cam.x / CHUNK), ccz = Math.floor(cam.y / CHUNK);
	for (const [ox, oz] of ORDER) if (!isLoaded(ccx + ox, ccz + oz)) generate(ccx + ox, ccz + oz);

	const wCols = W / 2, wRows = WORLD_H / 2;
	const wPx = new Uint32Array(wCols * wRows);
	frame(wPx, wCols, wRows, { x: cam.x, y: cam.y, yaw: 0 }, { horizon: 0.12, far: VIEW * CHUNK, sky: 0.16, haze: 0.08, fadeTop: 0.24, fadeBottom: 0, height: (groundAt(cam.x, cam.y) + 24) * B, drift: 0 });
	const wBits = new Uint8Array(wCols * wRows);
	for (let i = 0; i < wBits.length; i++) wBits[i] = wPx[i] ? 1 : 0;

	const cBits = new Uint8Array(chart.cols * chart.rows);
	for (let y = 0; y < chart.rows; y++) {
		for (let x = 0; x < chart.cols; x++) {
			cBits[y * chart.cols + x] = chart.tone[y * chart.cols + x] > threshold(x, y, 8) ? 1 : 0;
		}
	}

	const pCols = PROG_W / 2, pRows = PROG_H / 2, pBits = new Uint8Array(pCols * pRows);
	const Bedge = 6, done = spec.progress >= 1;
	const f = done ? pCols : Math.min(pCols - Bedge - 6, Math.round(-Bedge + clamp01(spec.progress) * (pCols + Bedge)));
	for (let y = 0; y < pRows; y++) {
		for (let x = 0; x < pCols; x++) {
			let on = q4(x, y) < 1;
			if (x < f) on = true;
			else if (!done && x >= f && x < f + Bedge) on = on || q4(x, y) < STEP_EDGE[(x - f) >> 1];
			if (on) pBits[y * pCols + x] = 1;
		}
	}

	const rBits = new Uint8Array(7 * 7);
	for (let y = 0; y < 7; y++) {
		for (let x = 0; x < 7; x++) {
			const border = x === 0 || y === 0 || x === 6 || y === 6;
			const diag = (x + y) % 4 < 2;
			rBits[y * 7 + x] = border || diag ? 1 : 0;
		}
	}

	const png = await renderUILayer(spec, chart, {
		worldSrc: pngUrl(bitsToPNG(wBits, wCols, wRows, 2, INK, PAPER)),
		markSrc: pngUrl(bitsToPNG(markBits(MARK_CELLS), MARK_CELLS, MARK_CELLS, 2, INK, null)),
		progressSrc: pngUrl(bitsToPNG(pBits, pCols, pRows, 2, INK, PAPER)),
		chartSrc: pngUrl(bitsToPNG(cBits, chart.cols, chart.rows, 2, INK, PAPER)),
		runSqSrc: pngUrl(bitsToPNG(rBits, 7, 7, 2, INK, PAPER)),
	});
	writeFileSync(outPath, png);
	console.log('wrote', outPath);
}

async function writeMP4(spec: PostSpec, chart: ReturnType<typeof buildChartTone>, outPath: string) {
	const uiPng = await renderUILayer(spec, chart);
	const uiRGBA = execFileSync(
		'ffmpeg',
		['-loglevel', 'error', '-f', 'png_pipe', '-i', 'pipe:0', '-f', 'rawvideo', '-pix_fmt', 'rgba', 'pipe:1'],
		{ input: uiPng, maxBuffer: W * H * 4 + 1024 },
	);

	const markFrames = Array.from({ length: 9 }, (_, k) => markBits(MARK_CELLS, { r: (MARK.r * k) / 8 }));
	const cam = startCam(spec.seed ?? BANNER_SEED);
	let camH = (groundAt(cam.x, cam.y) + 24) * B;
	let heading = 0;
	const wCols = W / 2, wRows = WORLD_H / 2;
	const wPx = new Uint32Array(wCols * wRows);

	const FPS = 30;
	const totalFrames = Math.max(FPS * 3, Math.round((spec.duration ?? 9) * FPS));
	const rowStep = Math.floor(260 / Math.max(1, spec.checklist.items.length));
	const firstPt = spec.chart.points[0];
	const lastPt = spec.chart.points[spec.chart.points.length - 1];

	const ff = spawn(
		'ffmpeg',
		[
			'-y', '-loglevel', 'error',
			'-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', `${FPS}`, '-i', 'pipe:0',
			'-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-level', '4.1',
			'-crf', '14', '-preset', 'slow', '-movflags', '+faststart',
			outPath,
		],
		{ stdio: ['pipe', 'inherit', 'inherit'] },
	);

	const paperFrame = new Uint8Array(W * H * 4);
	for (let i = 0; i < W * H; i++) {
		paperFrame[i * 4] = PR;
		paperFrame[i * 4 + 1] = PG;
		paperFrame[i * 4 + 2] = PB;
		paperFrame[i * 4 + 3] = 255;
	}
	const frameBuf = new Uint8Array(W * H * 4);

	for (let fi = 0; fi < totalFrames; fi++) {
		const t = fi / FPS;
		frameBuf.set(paperFrame);

		// Voxel world flyover
		const dt = fi === 0 ? 0 : 1 / FPS;
		heading += Math.cos(t * 0.25) * 0.025 * dt;
		const fx = Math.sin(heading), fy = -Math.cos(heading);
		cam.x += fx * 22 * dt;
		cam.y += fy * 22 * dt;
		let ahead = 0;
		for (const d of [0, 40, 80, 120]) ahead = Math.max(ahead, groundAt(cam.x + fx * d, cam.y + fy * d));
		camH += ((ahead + 24) * B - camH) * Math.min(1, dt * 1.2);
		const ccx = Math.floor(cam.x / CHUNK), ccz = Math.floor(cam.y / CHUNK);
		for (const [ox, oz] of ORDER) if (!isLoaded(ccx + ox, ccz + oz)) generate(ccx + ox, ccz + oz);
		frame(wPx, wCols, wRows, { x: cam.x, y: cam.y, yaw: heading }, { horizon: 0.12, far: VIEW * CHUNK, sky: 0.16, haze: 0.08, fadeTop: 0.24, fadeBottom: 0, height: camH, drift: t * 3 });
		const worldK = Math.min(8, Math.floor(t / 0.05) + 1);
		for (let y = 0; y < wRows; y++) {
			for (let x = 0; x < wCols; x++) {
				if (wPx[y * wCols + x] && (worldK >= 8 || worldK / 8 > threshold(x, y, 8))) {
					setCell(frameBuf, x * 2, WORLD_Y + y * 2, true);
				}
			}
		}
		if (t >= 0.4) {
			const urlW = Math.max(144, (spec.url ?? 'calcitemc.com').length * 10 + 28);
			const sx = W - SIDE - urlW, sy = H - 56, sh = 38;
			for (let y = sy; y < sy + sh; y++) {
				for (let x = sx; x < sx + urlW + 4; x++) {
					const o = (y * W + x) * 4;
					frameBuf[o] = uiRGBA[o];
					frameBuf[o + 1] = uiRGBA[o + 1];
					frameBuf[o + 2] = uiRGBA[o + 2];
					frameBuf[o + 3] = 255;
				}
			}
		}

		// Header + growing quadtree mark
		const headK = Math.max(0, Math.min(8, Math.floor(t / 0.05)));
		const mBits = markFrames[headK];
		for (let y = 0; y < MARK_CELLS; y++) {
			for (let x = 0; x < MARK_CELLS; x++) {
				if (mBits[y * MARK_CELLS + x]) setCell(frameBuf, MARK_X + x * 2, MARK_Y + y * 2, true);
			}
		}
		copyRegionDissolve(frameBuf, uiRGBA, MARK_X + MARK_SIZE, 20, W - SIDE - MARK_X, 64, headK);

		// Hero title + status
		const heroK = Math.max(0, Math.min(8, Math.floor((t - 0.15) / 0.05)));
		copyRegionDissolve(frameBuf, uiRGBA, 0, 86, W, 86, heroK);

		// Progress bar stepping in, then marching edge
		if (t >= 0.35) {
			const fillSteps = 20;
			const frac = Math.min(fillSteps, Math.floor((t - 0.35) / 0.065)) / fillSteps;
			const target = spec.progress;
			const progVal = 0.06 + (target - 0.06) * (1 - Math.pow(1 - frac, 2.2));
			drawProgress(frameBuf, progVal, Math.floor(t / 0.1));
		}

		// Dotted frame rules
		const ruleK = Math.max(0, Math.min(8, Math.floor((t - 0.45) / 0.05)));
		copyRegionDissolve(frameBuf, uiRGBA, 0, RULE1_Y, W, 4, ruleK);
		copyRegionDissolve(frameBuf, uiRGBA, SIDE + CHART_W + 20, MID_Y, 10, MID_H, ruleK);
		copyRegionDissolve(frameBuf, uiRGBA, 0, RULE2_Y, W, 4, ruleK);
		copyRegionDissolve(frameBuf, uiRGBA, 0, RULE3_Y, W, 4, ruleK);

		// Chart header + axis labels
		const leftHeadK = Math.max(0, Math.min(8, Math.floor((t - 0.6) / 0.05)));
		copyRegionDissolve(frameBuf, uiRGBA, CHART_X, MID_Y + 8, CHART_W, 50, leftHeadK);
		const axisK = Math.max(0, Math.min(8, Math.floor((t - 0.75) / 0.05)));
		copyRegionDissolve(frameBuf, uiRGBA, CHART_X, CHART_Y, chart.L * 2 - 4, CHART_H, axisK);
		copyRegionDissolve(frameBuf, uiRGBA, CHART_X, CHART_Y + chart.B * 2 + 6, CHART_W, 32, axisK);

		// Rising-front Bayer 8x8 chart reveal
		if (t >= 0.9) {
			const p = Math.min(18, Math.floor((t - 0.9) / 0.05) + 1) / 18;
			const band = 28;
			const F = p * (chart.rows + band);
			for (let y = 0; y < chart.rows; y++) {
				const h = chart.rows - y;
				const m = clamp01((F - h) / band);
				if (m <= 0) continue;
				const wash = p < 1 && y >= chart.Tp && y < chart.B ? 0.3 * Math.max(0, 1 - Math.abs(F - band / 2 - h) / (band / 2)) : 0;
				for (let x = 0; x < chart.cols; x++) {
					const i = y * chart.cols + x;
					const inPlot = x >= chart.L && x <= chart.R;
					if (Math.max(chart.tone[i] * m, inPlot ? wash : 0) > threshold(x, y, 8)) {
						setCell(frameBuf, CHART_X + x * 2, CHART_Y + y * 2, true);
					}
				}
			}
		}
		if (spec.chart.startLabel) {
			const ann1K = Math.max(0, Math.min(8, Math.floor((t - 1.55) / 0.05)));
			copyRegionDissolve(frameBuf, uiRGBA, CHART_X + Math.round(chart.X(firstPt[0]) * 2) + 8, CHART_Y + Math.round(chart.Y(firstPt[1]) * 2) - 10, 60, 24, ann1K);
		}
		const ann2K = Math.max(0, Math.min(8, Math.floor((t - 1.8) / 0.05)));
		copyRegionDissolve(frameBuf, uiRGBA, CHART_X + Math.round(chart.X(lastPt[0]) * 2) + 12, Math.max(CHART_Y, CHART_Y + Math.round(chart.Y(lastPt[1]) * 2) - 38), 184, 58, ann2K);

		// Right checklist header + staggered rows
		const rightHeadK = Math.max(0, Math.min(8, Math.floor((t - 0.65) / 0.05)));
		copyRegionDissolve(frameBuf, uiRGBA, RIGHT_X, MID_Y + 8, RIGHT_W, 50, rightHeadK);
		const runStep = Math.floor(t / 0.16);
		for (let r = 0; r < spec.checklist.items.length; r++) {
			const rowY = MID_Y + 60 + r * rowStep;
			const rowT = 0.85 + r * 0.2;
			const rowK = Math.max(0, Math.min(8, Math.floor((t - rowT) / 0.05)));
			copyRegionDissolve(frameBuf, uiRGBA, RIGHT_X, rowY, RIGHT_W, rowStep, rowK);
			if (spec.checklist.items[r].status === 'running') {
				const sqY = rowY + Math.floor((rowStep - 4 - 14) / 2);
				drawRunningSquare(frameBuf, RIGHT_X, sqY, runStep, rowK);
			}
		}

		// Bottom stats
		const nStats = Math.max(1, spec.stats.length);
		const colW = Math.floor((W - SIDE * 2) / nStats);
		for (let s = 0; s < nStats; s++) {
			const statK = Math.max(0, Math.min(8, Math.floor((t - (1.95 + s * 0.16)) / 0.05)));
			copyRegionDissolve(frameBuf, uiRGBA, SIDE + s * colW, STAT_Y, colW + 4, STAT_H, statK);
		}

		if (!ff.stdin.write(frameBuf)) {
			await new Promise<void>((resolveWrite) => ff.stdin.once('drain', resolveWrite));
		}
	}

	ff.stdin.end();
	await new Promise<void>((resolveClose, rejectClose) => {
		ff.on('close', (code) => (code === 0 ? resolveClose() : rejectClose(new Error(`ffmpeg exited ${code}`))));
	});
	console.log('wrote', outPath);
}

// CLI
const args = process.argv.slice(2);
let specArg = 'scripts/posts/phase-6.json';
let outPrefix = '';
let wantPng = true;
let wantMp4 = true;

for (let i = 0; i < args.length; i++) {
	const a = args[i];
	if (a === '--png') {
		wantPng = true;
		wantMp4 = false;
	} else if (a === '--mp4') {
		wantPng = false;
		wantMp4 = true;
	} else if (a === '--out' && args[i + 1]) {
		outPrefix = args[++i];
	} else if (!a.startsWith('--')) {
		specArg = a;
	}
}

const specPath = resolve(process.cwd(), specArg);
const spec = JSON.parse(readFileSync(specPath, 'utf8')) as PostSpec;
const slug = basename(specPath, '.json');
const prefix = outPrefix ? resolve(process.cwd(), outPrefix) : resolve(process.cwd(), '../build/posts', slug);
mkdirSync(dirname(prefix), { recursive: true });

const chart = buildChartTone(spec.chart);
if (wantPng) await writePNG(spec, chart, `${prefix}.png`);
if (wantMp4) await writeMP4(spec, chart, `${prefix}.mp4`);
