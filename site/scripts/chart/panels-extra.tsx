import type { ReactNode } from 'react';
import { threshold } from '../../src/lib/dither/bayer';
import { bitsToPNG } from '../../src/lib/png';
import {
	barPngUrl,
	even,
	fillCell,
	fmtNum,
	fmtVal,
	hRuleUrl,
	Img,
	inferDecimals,
	monoPx,
	niceTicks,
	normalizeRefs,
	PanelHeader,
	panelHeaderHeight,
	percentile,
	pngUrl,
	vRuleUrl,
} from './render';
import type { DeltaPanel, HeatmapPanel, HistogramPanel, Palette, Pattern, ScatterPanel, TablePanel, WaterfallPanel } from './types';

// ---- 7. Diverging +/- delta bar panel ----

export function estimateDeltaHeight(panel: DeltaPanel, compact = false): number {
	const hasNote = panel.rows.some((r) => Boolean(r.note));
	const rowH = hasNote ? 46 : 36;
	return panelHeaderHeight(panel, true, compact) + panel.rows.length * rowH + 22;
}

export function renderDeltaPanel(panel: DeltaPanel, width: number, pal: Palette): ReactNode {
	const better = panel.better ?? 'lower';
	const rows =
		panel.sort === 'asc'
			? [...panel.rows].sort((a, b) => a.value - b.value)
			: panel.sort === 'desc'
				? [...panel.rows].sort((a, b) => b.value - a.value)
				: panel.rows;
	const decimals = inferDecimals(rows.map((r) => Math.abs(r.value)), panel.decimals);
	const unit = panel.unit ?? '%';
	const maxAbs = Math.max(panel.maxAbs ?? 0, ...rows.map((r) => Math.abs(r.value)), 1);

	const labels = rows.map((r) => {
		if (r.label) return r.label;
		const sign = r.value > 0 ? '+' : '';
		return `${sign}${fmtVal(r.value, decimals, unit)}`;
	});

	const hasNote = rows.some((r) => Boolean(r.note));
	const rowH = hasNote ? 46 : 36;
	const barH = 20;
	const valPad = Math.max(58, ...labels.map((l) => monoPx(l, 12) + 14));
	const autoNameW = Math.min(250, Math.max(96, ...rows.map((r) => Math.max(monoPx(r.name, 14), monoPx(r.note ?? '', 11)) + 16)));
	const nameW = panel.nameWidth ?? autoNameW;
	const trackW = even(Math.max(180, width - nameW - 14));
	const halfTrack = Math.floor(trackW / 2);
	const maxHalfBar = Math.max(24, halfTrack - valPad - 8);
	const areaH = rows.length * rowH;

	const legend = [
		{ name: better === 'lower' ? 'improvement (< 0)' : 'improvement (> 0)', pattern: 'solid' as Pattern },
		{ name: 'regression', pattern: 'dither18' as Pattern },
	];

	return (
		<div style={{ display: 'flex', flexDirection: 'column', width }}>
			<PanelHeader title={panel.title} subtitle={panel.subtitle} legend={legend} width={width} pal={pal} />
			<div style={{ display: 'flex', flexDirection: 'column', position: 'relative', width }}>
				{/* Center zero line */}
				<div style={{ position: 'absolute', left: nameW + 14 + halfTrack - 1, top: 0, width: 2, height: areaH, background: pal.ink }} />

				{rows.map((r, ri) => {
					const improved = better === 'lower' ? r.value < 0 : r.value > 0;
					const zero = Math.abs(r.value) < 1e-9;
					const barPx = zero ? 0 : Math.max(4, even((Math.abs(r.value) / maxAbs) * maxHalfBar));
					const pat: Pattern = improved ? 'solid' : 'dither18';
					const bar = barPx > 0 ? barPngUrl(barPx, barH, pat, pal) : null;
					const isNeg = r.value < 0;
					const lbl = labels[ri];

					return (
						<div key={`${r.name}-${ri}`} style={{ display: 'flex', alignItems: 'center', height: rowH, width }}>
							<div style={{ display: 'flex', flexDirection: 'column', width: nameW, paddingRight: 10, justifyContent: 'center' }}>
								<span style={{ fontFamily: improved ? 'Bricolage' : 'DM Mono', fontWeight: improved ? 800 : 400, fontSize: improved ? 14 : 13, lineHeight: 1.15, color: improved ? pal.ink : pal.deep }}>
									{r.name}
								</span>
								{r.note && (
									<span style={{ fontFamily: 'DM Mono', fontSize: 11, lineHeight: 1.2, color: pal.soft, marginTop: 2 }}>
										{r.note}
									</span>
								)}
							</div>
							<div style={{ display: 'flex', alignItems: 'center', marginLeft: 14, width: trackW, height: rowH }}>
								{/* Left (negative) side */}
								<div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', width: halfTrack - 1, gap: 8 }}>
									{isNeg && (
										<span style={{ fontFamily: improved ? 'Bricolage' : 'DM Mono', fontWeight: improved ? 800 : 400, fontSize: improved ? 13 : 12, lineHeight: 1, color: improved ? pal.ink : pal.soft, whiteSpace: 'nowrap' }}>
											{lbl}
										</span>
									)}
									{isNeg && bar && <Img src={bar.src} width={bar.w} height={bar.h} />}
								</div>
								<div style={{ width: 2, height: rowH }} />
								{/* Right (positive) side */}
								<div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-start', width: halfTrack - 1, gap: 8 }}>
									{!isNeg && bar && <Img src={bar.src} width={bar.w} height={bar.h} />}
									{!isNeg && (
										<span style={{ fontFamily: improved ? 'Bricolage' : 'DM Mono', fontWeight: improved ? 800 : 400, fontSize: improved ? 13 : 12, lineHeight: 1, color: improved ? pal.ink : pal.soft, whiteSpace: 'nowrap' }}>
											{lbl}
										</span>
									)}
								</div>
							</div>
						</div>
					);
				})}

				{/* Zero axis label */}
				<div style={{ display: 'flex', position: 'relative', width, height: 18, marginTop: 4 }}>
					<div style={{ position: 'absolute', left: nameW + 14 + halfTrack - 20, width: 40, display: 'flex', justifyContent: 'center', fontFamily: 'DM Mono', fontSize: 11, color: pal.soft }}>
						0{unit === '%' ? '%' : ''}
					</div>
				</div>
			</div>
		</div>
	);
}

// ---- 8. Cumulative waterfall attribution chart ----

export function estimateWaterfallHeight(panel: WaterfallPanel, compact = false): number {
	const plotH = even(panel.plotHeight ?? (compact ? 250 : 300));
	return panelHeaderHeight(panel, true, compact) + plotH + 4;
}

export function renderWaterfallPanel(panel: WaterfallPanel, width: number, pal: Palette, compact: boolean): ReactNode {
	const plotW = even(width);
	const plotH = even(panel.plotHeight ?? (compact ? 250 : 300));
	const cols = plotW / 2;
	const rows = plotH / 2;
	const better = panel.better ?? 'lower';

	// Compute cumulative intervals
	let running = 0;
	const computed = panel.steps.map((st, idx) => {
		const kind = st.kind ?? (idx === 0 ? 'start' : idx === panel.steps.length - 1 && st.value >= 0 ? 'delta' : 'delta');
		if (kind === 'start') {
			running = st.value;
			return { ...st, kind, lo: 0, hi: st.value, end: running, improved: false };
		}
		if (kind === 'total') {
			const val = st.value;
			running = val;
			return { ...st, kind, lo: 0, hi: val, end: val, improved: true };
		}
		const next = running + st.value;
		const lo = Math.min(running, next);
		const hi = Math.max(running, next);
		const improved = better === 'lower' ? st.value < 0 : st.value > 0;
		running = next;
		return { ...st, kind: 'delta' as const, lo, hi, end: next, improved };
	});

	const allVals = computed.flatMap((c) => [c.lo, c.hi, Math.abs(c.value)]);
	const refs = normalizeRefs(panel.reference);
	const decimals = inferDecimals(computed.map((c) => c.value), panel.decimals);
	const yAuto = niceTicks(0, panel.max ?? Math.max(...allVals, ...refs.map((r) => r.value), 1) * 1.12, 4);
	const yTicks = panel.yTicks ?? yAuto.ticks;
	const yMax = panel.max ?? Math.max(yAuto.max, ...yTicks);
	const yTickDec = inferDecimals(yTicks);

	const fmtYTick = (v: number, isTop: boolean) => {
		const s = fmtNum(v, yTickDec);
		return isTop && panel.unit ? (panel.unit === '%' ? `${s}%` : `${s} ${panel.unit}`) : s;
	};
	const maxYTickW = Math.max(...yTicks.map((v, i) => monoPx(fmtYTick(v, i === yTicks.length - 1), 12)));
	const ML = even(Math.max(48, maxYTickW + 14));
	const MR = 14;
	const MT = 28;
	const MB = 42;

	const L = ML / 2;
	const R = cols - MR / 2;
	const Tp = MT / 2;
	const B = rows - MB / 2;
	const Y = (v: number) => B - (Math.max(0, v) / (yMax || 1)) * (B - Tp);

	const bits = new Uint8Array(cols * rows);
	const setBit = (x: number, y: number, on = 1) => {
		if (x >= 0 && y >= 0 && x < cols && y < rows) bits[y * cols + x] = on;
	};

	for (const v of yTicks) {
		if (v === 0) continue;
		const y = Math.round(Y(v));
		for (let x = L; x <= R; x += 4) setBit(x, y, 1);
	}
	for (const ref of refs) {
		const y = Math.round(Y(ref.value));
		for (let x = L; x <= R; x++) if ((x - L) % 6 < 3) setBit(x, y, 1);
	}

	const n = computed.length;
	const stepSpan = (R - L) / Math.max(1, n);
	const barCells = Math.max(8, Math.min(36, Math.floor(stepSpan * 0.56)));

	const meta: { name: string; cx: number; topY: number; valText: string; strong: boolean }[] = [];

	computed.forEach((c, i) => {
		const cx = L + stepSpan * (i + 0.5);
		const x0 = Math.round(cx - barCells / 2);
		const yTop = Math.round(Y(c.hi));
		const yBot = Math.round(Y(c.lo));
		const h = Math.max(2, yBot - yTop);
		const pat: Pattern = c.kind === 'total' ? 'solid' : c.kind === 'start' ? 'dither38' : c.improved ? 'dither62' : 'hatch';

		for (let dy = 0; dy < h; dy++) {
			for (let dx = 0; dx < barCells; dx++) {
				const edge = c.kind === 'delta' && (dx === 0 || dx === barCells - 1 || dy === 0 || dy === h - 1);
				setBit(x0 + dx, yTop + dy, edge ? 1 : fillCell(pat, dx, dy, barCells, h));
			}
		}

		// Dotted bridge to next step
		if (i < n - 1) {
			const nextCx = L + stepSpan * (i + 1.5);
			const nextX0 = Math.round(nextCx - barCells / 2);
			const connY = Math.round(Y(c.end));
			for (let x = x0 + barCells + 1; x < nextX0; x += 2) setBit(x, connY, 1);
		}

		const valText =
			c.label ??
			(c.kind === 'delta'
				? `${c.value > 0 ? '+' : ''}${fmtNum(c.value, decimals)}`
				: fmtVal(c.value, decimals, panel.unit));
		meta.push({ name: c.name, cx: cx * 2, topY: yTop * 2, valText, strong: c.kind === 'total' });
	});

	for (let x = L; x <= R; x++) setBit(x, B, 1);

	const plotSrc = pngUrl(bitsToPNG(bits, cols, rows, 2, pal.ink, pal.paper));
	const legend = [
		{ name: 'baseline', pattern: 'dither38' as Pattern },
		{ name: better === 'lower' ? 'saved' : 'gain', pattern: 'dither62' as Pattern },
		{ name: 'final', pattern: 'solid' as Pattern },
	];

	return (
		<div style={{ display: 'flex', flexDirection: 'column', width: plotW }}>
			<PanelHeader title={panel.title} subtitle={panel.subtitle} legend={legend} width={plotW} pal={pal} />
			<div style={{ display: 'flex', position: 'relative', width: plotW, height: plotH }}>
				<Img src={plotSrc} width={plotW} height={plotH} style={{ position: 'absolute', left: 0, top: 0 }} />

				{yTicks.map((v, i) => (
					<div
						key={`wy-${v}`}
						style={{
							position: 'absolute',
							left: 0,
							width: ML - 10,
							top: Math.round(Y(v) * 2) - 6,
							display: 'flex',
							justifyContent: 'flex-end',
							fontFamily: 'DM Mono',
							fontSize: 12,
							lineHeight: 1,
							color: pal.deep,
							whiteSpace: 'nowrap',
						}}
					>
						{fmtYTick(v, i === yTicks.length - 1)}
					</div>
				))}

				{meta.map((m, idx) => {
					const vw = monoPx(m.valText, 11) + 8;
					const nw = Math.max(48, Math.floor(stepSpan * 2) - 6);
					return (
						<div key={`wm-${idx}`} style={{ display: 'flex' }}>
							<div
								style={{
									position: 'absolute',
									left: Math.round(m.cx - vw / 2),
									width: vw,
									top: Math.max(2, Math.round(m.topY) - 18),
									display: 'flex',
									justifyContent: 'center',
									background: pal.paper,
									padding: '1px 3px',
									fontFamily: m.strong ? 'Bricolage' : 'DM Mono',
									fontWeight: m.strong ? 800 : 400,
									fontSize: m.strong ? 13 : 11,
									lineHeight: 1,
									color: m.strong ? pal.ink : pal.deep,
									whiteSpace: 'nowrap',
								}}
							>
								{m.valText}
							</div>
							<div
								style={{
									position: 'absolute',
									left: Math.round(m.cx - nw / 2),
									width: nw,
									top: B * 2 + 8,
									display: 'flex',
									justifyContent: 'center',
									textAlign: 'center',
									fontFamily: 'DM Mono',
									fontSize: 11,
									lineHeight: 1.2,
									color: m.strong ? pal.ink : pal.deep,
								}}
							>
								{m.name}
							</div>
						</div>
					);
				})}
			</div>
		</div>
	);
}

// ---- 9. 2D Scatter / tradeoff plot with movement arrows ----

export function estimateScatterHeight(panel: ScatterPanel, compact = false): number {
	const plotH = even(panel.plotHeight ?? (compact ? 270 : 320));
	const xLabelH = panel.xLabel ? 22 : 0;
	return panelHeaderHeight(panel, false, compact) + plotH + xLabelH + 4;
}

export function renderScatterPanel(panel: ScatterPanel, width: number, pal: Palette, compact: boolean): ReactNode {
	const plotW = even(width);
	const plotH = even(panel.plotHeight ?? (compact ? 270 : 320));
	const cols = plotW / 2;
	const rows = plotH / 2;

	const refs = normalizeRefs(panel.reference);
	const xRefs = refs.filter((r) => r.axis === 'x');
	const yRefs = refs.filter((r) => (r.axis ?? 'y') === 'y');
	const allX = [...panel.points.map((p) => p.x), ...(panel.arrows ?? []).flatMap((a) => [a.from[0], a.to[0]]), ...xRefs.map((r) => r.value)];
	const allY = [...panel.points.map((p) => p.y), ...(panel.arrows ?? []).flatMap((a) => [a.from[1], a.to[1]]), ...yRefs.map((r) => r.value)];

	const xAuto = niceTicks(panel.xMin ?? Math.min(0, ...allX), panel.xMax ?? Math.max(...allX, 1) * 1.1, 5);
	const yAuto = niceTicks(panel.yMin ?? Math.min(0, ...allY), panel.yMax ?? Math.max(...allY, 1) * 1.1, 4);
	const xTicks = panel.xTicks ?? xAuto.ticks;
	const yTicks = panel.yTicks ?? yAuto.ticks;
	const xMin = panel.xMin ?? Math.min(xAuto.min, ...xTicks);
	const xMax = panel.xMax ?? Math.max(xAuto.max, ...xTicks);
	const yMin = panel.yMin ?? Math.min(yAuto.min, ...yTicks);
	const yMax = panel.yMax ?? Math.max(yAuto.max, ...yTicks);
	const xDec = inferDecimals(xTicks);
	const yDec = inferDecimals(yTicks);

	const fmtY = (v: number, top: boolean) => (top && panel.yUnit ? fmtVal(v, yDec, panel.yUnit) : fmtNum(v, yDec));
	const fmtX = (v: number, last: boolean) => (last && panel.xUnit ? fmtVal(v, xDec, panel.xUnit) : fmtNum(v, xDec));

	const maxYTickW = Math.max(...yTicks.map((v, i) => monoPx(fmtY(v, i === yTicks.length - 1), 12)));
	const ML = even(Math.max(52, maxYTickW + 14));
	const MR = 24;
	const MT = 22;
	const MB = 34;

	const L = ML / 2;
	const R = cols - MR / 2;
	const Tp = MT / 2;
	const B = rows - MB / 2;
	const X = (x: number) => L + ((x - xMin) / (xMax - xMin || 1)) * (R - L);
	const Y = (y: number) => B - ((y - yMin) / (yMax - yMin || 1)) * (B - Tp);

	const bits = new Uint8Array(cols * rows);
	const setBit = (x: number, y: number, on = 1) => {
		const xi = Math.round(x), yi = Math.round(y);
		if (xi >= 0 && yi >= 0 && xi < cols && yi < rows) bits[yi * cols + xi] = on;
	};

	// Dotted grid
	for (const v of yTicks) {
		if (Math.abs(v - yMin) < 1e-9) continue;
		const y = Math.round(Y(v));
		for (let x = L; x <= R; x += 4) setBit(x, y, 1);
	}
	for (const v of xTicks) {
		if (Math.abs(v - xMin) < 1e-9) continue;
		const x = Math.round(X(v));
		for (let y = Tp; y <= B; y += 4) setBit(x, y, 1);
	}

	// Reference lines
	for (const ref of yRefs) {
		const y = Math.round(Y(ref.value));
		for (let x = L; x <= R; x++) if ((x - L) % 6 < 3) setBit(x, y, 1);
	}
	for (const ref of xRefs) {
		const x = Math.round(X(ref.value));
		for (let y = Tp; y <= B; y++) if ((y - Tp) % 6 < 3) setBit(x, y, 1);
	}

	// Movement arrows (dotted shaft + crisp arrowhead)
	for (const arrow of panel.arrows ?? []) {
		const ax = X(arrow.from[0]), ay = Y(arrow.from[1]);
		const bx = X(arrow.to[0]), by = Y(arrow.to[1]);
		const dx = bx - ax, dy = by - ay;
		const dist = Math.hypot(dx, dy);
		if (dist < 4) continue;
		const ux = dx / dist, uy = dy / dist;
		const sx = ax + ux * 4, sy = ay + uy * 4;
		const ex = bx - ux * 5, ey = by - uy * 5;
		const steps = Math.max(1, Math.ceil(Math.max(Math.abs(ex - sx), Math.abs(ey - sy))));
		for (let k = 0; k <= steps; k++) {
			if (k % 2 === 0) setBit(sx + ((ex - sx) * k) / steps, sy + ((ey - sy) * k) / steps, 1);
		}
		// Arrowhead wings
		const px = -uy, py = ux;
		for (let t = 0; t <= 4; t++) {
			setBit(ex - ux * t + px * (t * 0.65), ey - uy * t + py * (t * 0.65), 1);
			setBit(ex - ux * t - px * (t * 0.65), ey - uy * t - py * (t * 0.65), 1);
		}
	}

	// Points
	for (const p of panel.points) {
		const cx = Math.round(X(p.x)), cy = Math.round(Y(p.y));
		const shape = p.shape ?? (p.strong ? 'square' : 'hollow');
		if (shape === 'diamond') {
			for (let dy = -3; dy <= 3; dy++) {
				for (let dx = -3; dx <= 3; dx++) {
					const m = Math.abs(dx) + Math.abs(dy);
					if (m === 3) setBit(cx + dx, cy + dy, 1);
					else if (m < 3) setBit(cx + dx, cy + dy, p.strong ? 1 : 0);
				}
			}
		} else {
			const rad = p.strong ? 3 : 2;
			for (let dy = -rad; dy <= rad; dy++) {
				for (let dx = -rad; dx <= rad; dx++) {
					const ring = Math.abs(dx) === rad || Math.abs(dy) === rad;
					setBit(cx + dx, cy + dy, shape === 'hollow' && !ring ? 0 : 1);
				}
			}
		}
	}

	// Axes
	for (let x = L; x <= R; x++) setBit(x, B, 1);
	for (let y = Tp; y <= B; y++) setBit(L, y, 1);
	for (const v of xTicks) {
		const cx = Math.round(X(v));
		setBit(cx, B + 1, 1);
		setBit(cx, B + 2, 1);
	}

	// Greedy collision-free label placement for both points and arrow pills
	const placed: { x0: number; y0: number; x1: number; y1: number; text: string; strong: boolean; kind: 'point' | 'arrow' }[] = [];
	const overlaps = (x0: number, y0: number, x1: number, y1: number) =>
		placed.some((b) => x0 < b.x1 + 6 && x1 + 6 > b.x0 && y0 < b.y1 + 4 && y1 + 4 > b.y0);

	// Place strong points first so primary labels win prime spots
	const orderedPts = [...panel.points].sort((a, b) => Number(Boolean(b.strong)) - Number(Boolean(a.strong)));
	for (const p of orderedPts) {
		if (!p.label) continue;
		const px = Math.round(X(p.x) * 2), py = Math.round(Y(p.y) * 2);
		const lw = monoPx(p.label, p.strong ? 14 : 12) + 14;
		const lh = 20;
		const candidates: [number, number][] = [
			[px + 12, py - lh / 2],
			[px - lw / 2, py - lh - 12],
			[px - lw - 12, py - lh / 2],
			[px - lw / 2, py + 12],
			[px + 12, py - lh - 8],
			[px + 12, py + 10],
		];
		let chosen = candidates[0];
		for (const [cx0, cy0] of candidates) {
			const x0 = Math.max(ML + 4, Math.min(plotW - lw - 4, Math.round(cx0)));
			const y0 = Math.max(4, Math.min(B * 2 - lh - 4, Math.round(cy0)));
			if (!overlaps(x0, y0, x0 + lw, y0 + lh)) {
				chosen = [x0, y0];
				break;
			}
		}
		const fx0 = Math.max(ML + 4, Math.min(plotW - lw - 4, Math.round(chosen[0])));
		const fy0 = Math.max(4, Math.min(B * 2 - lh - 4, Math.round(chosen[1])));
		placed.push({ x0: fx0, y0: fy0, x1: fx0 + lw, y1: fy0 + lh, text: p.label, strong: Boolean(p.strong), kind: 'point' });
	}

	for (const arrow of panel.arrows ?? []) {
		if (!arrow.label) continue;
		const mx = Math.round(((X(arrow.from[0]) + X(arrow.to[0])) / 2) * 2);
		const my = Math.round(((Y(arrow.from[1]) + Y(arrow.to[1])) / 2) * 2);
		const lw = monoPx(arrow.label, 11) + 14;
		const lh = 20;
		const candidates: [number, number][] = [
			[mx - lw / 2, my - lh - 8],
			[mx - lw / 2, my + 8],
			[mx + 10, my - lh / 2],
			[mx - lw - 10, my - lh / 2],
			[mx - lw / 2, my + 24],
			[mx - lw / 2, my - lh - 26],
		];
		let chosen = candidates[0];
		for (const [cx0, cy0] of candidates) {
			const x0 = Math.max(ML + 4, Math.min(plotW - lw - 4, Math.round(cx0)));
			const y0 = Math.max(4, Math.min(B * 2 - lh - 4, Math.round(cy0)));
			if (!overlaps(x0, y0, x0 + lw, y0 + lh)) {
				chosen = [x0, y0];
				break;
			}
		}
		const fx0 = Math.max(ML + 4, Math.min(plotW - lw - 4, Math.round(chosen[0])));
		const fy0 = Math.max(4, Math.min(B * 2 - lh - 4, Math.round(chosen[1])));
		placed.push({ x0: fx0, y0: fy0, x1: fx0 + lw, y1: fy0 + lh, text: arrow.label, strong: false, kind: 'arrow' });
	}

	const plotSrc = pngUrl(bitsToPNG(bits, cols, rows, 2, pal.ink, pal.paper));

	return (
		<div style={{ display: 'flex', flexDirection: 'column', width: plotW }}>
			<PanelHeader title={panel.title} subtitle={panel.subtitle} width={plotW} pal={pal} />
			<div style={{ display: 'flex', position: 'relative', width: plotW, height: plotH }}>
				<Img src={plotSrc} width={plotW} height={plotH} style={{ position: 'absolute', left: 0, top: 0 }} />

				{yTicks.map((v, i) => (
					<div
						key={`sy-${v}`}
						style={{
							position: 'absolute',
							left: 0,
							width: ML - 10,
							top: Math.round(Y(v) * 2) - 6,
							display: 'flex',
							justifyContent: 'flex-end',
							fontFamily: 'DM Mono',
							fontSize: 12,
							lineHeight: 1,
							color: pal.deep,
							whiteSpace: 'nowrap',
						}}
					>
						{fmtY(v, i === yTicks.length - 1)}
					</div>
				))}

				{xTicks.map((v, i) => {
					const label = fmtX(v, i === xTicks.length - 1);
					const lw = Math.max(44, monoPx(label, 12) + 8);
					const cx = Math.round(X(v) * 2);
					const left = Math.max(ML - 10, Math.min(plotW - lw, cx - Math.round(lw / 2)));
					return (
						<div
							key={`sx-${v}-${i}`}
							style={{
								position: 'absolute',
								left,
								width: lw,
								top: B * 2 + 10,
								display: 'flex',
								justifyContent: 'center',
								fontFamily: 'DM Mono',
								fontSize: 12,
								lineHeight: 1,
								color: pal.deep,
								whiteSpace: 'nowrap',
							}}
						>
							{label}
						</div>
					);
				})}

				{yRefs.map((ref, idx) =>
					ref.label ? (
						<div key={`syr-${idx}`} style={{ position: 'absolute', right: MR + 4, top: Math.max(4, Math.round(Y(ref.value) * 2) - 18), display: 'flex', background: pal.paper, padding: '2px 5px', fontFamily: 'DM Mono', fontSize: 11, lineHeight: 1, color: pal.soft }}>
							{ref.label}
						</div>
					) : null,
				)}
				{xRefs.map((ref, idx) =>
					ref.label ? (
						<div key={`sxr-${idx}`} style={{ position: 'absolute', left: Math.round(X(ref.value) * 2) + 6, top: MT + 2, display: 'flex', background: pal.paper, padding: '2px 5px', fontFamily: 'DM Mono', fontSize: 11, lineHeight: 1, color: pal.soft }}>
							{ref.label}
						</div>
					) : null,
				)}

				{placed.map((b, idx) => (
					<div
						key={`sp-${idx}`}
						style={{
							position: 'absolute',
							left: b.x0,
							top: b.y0,
							display: 'flex',
							background: pal.paper,
							border: b.kind === 'arrow' ? `1px solid ${pal.ink}` : 'none',
							padding: '2px 5px',
							fontFamily: b.strong ? 'Bricolage' : 'DM Mono',
							fontWeight: b.strong ? 800 : 400,
							fontSize: b.kind === 'arrow' ? 11 : b.strong ? 13 : 12,
							lineHeight: 1.1,
							color: b.strong || b.kind === 'arrow' ? pal.ink : pal.deep,
							whiteSpace: 'nowrap',
						}}
					>
						{b.text}
					</div>
				))}
			</div>
			{panel.xLabel && (
				<div style={{ display: 'flex', justifyContent: 'center', width: plotW, paddingLeft: ML, paddingRight: MR, marginTop: 4 }}>
					<span style={{ fontFamily: 'DM Mono', fontSize: 11, lineHeight: 1, color: pal.soft }}>{panel.xLabel}</span>
				</div>
			)}
		</div>
	);
}

// ---- 10. 2D Bayer-dithered intensity heatmap ----

export function estimateHeatmapHeight(panel: HeatmapPanel, compact = false): number {
	const cellH = even(panel.cellHeight ?? 44);
	return panelHeaderHeight(panel, true, compact) + 26 + panel.rows.length * (cellH + 4) + 8;
}

export function renderHeatmapPanel(panel: HeatmapPanel, width: number, pal: Palette): ReactNode {
	const allVals = panel.rows.flatMap((r) => r.values).filter((v): v is number => v !== null && Number.isFinite(v));
	const decimals = inferDecimals(allVals, panel.decimals);
	const lo = panel.min ?? Math.min(...allVals, 0);
	const hi = panel.max ?? Math.max(...allVals, 1);
	const span = hi - lo || 1;
	const denseHigh = (panel.dense ?? 'high') === 'high';

	const autoNameW = Math.min(220, Math.max(84, ...panel.rows.map((r) => monoPx(r.name, 13) + 16)));
	const nameW = panel.nameWidth ?? autoNameW;
	const gap = 4;
	const nCols = Math.max(1, panel.cols.length);
	const gridW = width - nameW - 10;
	const cellW = even(Math.max(36, Math.floor((gridW - (nCols - 1) * gap) / nCols)));
	const cellH = even(panel.cellHeight ?? 44);

	const legendItems = [
		{ name: panel.legend?.low ?? (denseHigh ? fmtVal(lo, decimals, panel.unit) : fmtVal(hi, decimals, panel.unit)), pattern: 'dither8' as Pattern },
		{ name: 'mid', pattern: 'dither38' as Pattern },
		{ name: panel.legend?.high ?? (denseHigh ? fmtVal(hi, decimals, panel.unit) : fmtVal(lo, decimals, panel.unit)), pattern: 'solid' as Pattern },
	];

	return (
		<div style={{ display: 'flex', flexDirection: 'column', width }}>
			<PanelHeader title={panel.title} subtitle={panel.subtitle} legend={legendItems} width={width} pal={pal} />

			{/* Column headers */}
			<div style={{ display: 'flex', alignItems: 'center', marginLeft: nameW + 10, gap, height: 22, marginBottom: 4 }}>
				{panel.cols.map((col, ci) => (
					<div key={`${col}-${ci}`} style={{ display: 'flex', justifyContent: 'center', width: cellW, fontFamily: 'DM Mono', fontSize: 12, lineHeight: 1, color: pal.deep, whiteSpace: 'nowrap' }}>
						{col}
					</div>
				))}
			</div>

			{/* Matrix rows */}
			<div style={{ display: 'flex', flexDirection: 'column', gap, width }}>
				{panel.rows.map((r, ri) => (
					<div key={`${r.name}-${ri}`} style={{ display: 'flex', alignItems: 'center', width }}>
						<div style={{ display: 'flex', alignItems: 'center', width: nameW, paddingRight: 10, fontFamily: 'DM Mono', fontSize: 13, lineHeight: 1.15, color: pal.ink }}>
							{r.name}
						</div>
						<div style={{ display: 'flex', marginLeft: 10, gap }}>
							{panel.cols.map((_, ci) => {
								const v = r.values[ci] ?? null;
								if (v === null) {
									return (
										<div key={ci} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: cellW, height: cellH, border: `1px solid ${pal.soft}`, fontFamily: 'DM Mono', fontSize: 12, color: pal.soft }}>
											-
										</div>
									);
								}
								const norm = Math.max(0, Math.min(1, (v - lo) / span));
								const t = denseHigh ? norm : 1 - norm;
								const tone = t >= 0.96 ? 1 : 0.06 + t * 0.88;
								const cCols = cellW / 2;
								const cRows = cellH / 2;
								const bits = new Uint8Array(cCols * cRows);
								const drawBorder = tone < 0.45;
								for (let y = 0; y < cRows; y++) {
									for (let x = 0; x < cCols; x++) {
										const edge = drawBorder && (x === 0 || x === cCols - 1 || y === 0 || y === cRows - 1);
										bits[y * cCols + x] = edge || tone > threshold(x, y, 8) ? 1 : 0;
									}
								}
								const src = pngUrl(bitsToPNG(bits, cCols, cRows, 2, pal.ink, pal.paper));
								const label = r.labels?.[ci] ?? fmtVal(v, decimals, panel.unit);
								const darkBg = tone >= 0.62;

								return (
									<div key={ci} style={{ display: 'flex', position: 'relative', width: cellW, height: cellH, alignItems: 'center', justifyContent: 'center' }}>
										<Img src={src} width={cellW} height={cellH} style={{ position: 'absolute', left: 0, top: 0 }} />
										<span
											style={{
												position: 'relative',
												fontFamily: darkBg ? 'Bricolage' : 'DM Mono',
												fontWeight: darkBg ? 800 : 400,
												fontSize: darkBg ? 14 : 12,
												lineHeight: 1,
												color: darkBg ? pal.paper : pal.ink,
												background: darkBg ? pal.ink : pal.paper,
												padding: '2px 5px',
												whiteSpace: 'nowrap',
											}}
										>
											{label}
										</span>
									</div>
								);
							})}
						</div>
					</div>
				))}
			</div>
		</div>
	);
}

// ---- 11. Distribution histogram (raw samples or pre-binned buckets) ----

export function estimateHistogramHeight(panel: HistogramPanel, compact = false): number {
	const plotH = even(panel.plotHeight ?? (compact ? 250 : 290));
	const xLabelH = panel.xLabel ? 20 : 0;
	return panelHeaderHeight(panel, false, compact) + plotH + xLabelH + 4;
}

export function renderHistogramPanel(panel: HistogramPanel, width: number, pal: Palette, compact: boolean): ReactNode {
	const plotW = even(width);
	const plotH = even(panel.plotHeight ?? (compact ? 250 : 290));
	const cols = plotW / 2;
	const rows = plotH / 2;

	let counts: number[] = [];
	let binLabels: string[] = [];
	let binMin = 0;
	let binMax = 1;
	let markers: { value: number; label: string; strong?: boolean }[] = [];
	const decimals = panel.decimals ?? 1;

	if (panel.samples && panel.samples.length > 0) {
		const sorted = [...panel.samples].filter(Number.isFinite).sort((a, b) => a - b);
		const nBins = Math.max(4, Math.min(36, panel.bins ?? Math.round(Math.sqrt(sorted.length))));
		const lo = sorted[0];
		const hi = sorted[sorted.length - 1];
		const auto = niceTicks(lo, hi, nBins);
		binMin = auto.min;
		binMax = Math.max(auto.max, binMin + 1e-6);
		const step = (binMax - binMin) / nBins;
		counts = new Array<number>(nBins).fill(0);
		for (const v of sorted) {
			const idx = Math.min(nBins - 1, Math.max(0, Math.floor((v - binMin) / step)));
			counts[idx]++;
		}
		binLabels = counts.map((_, i) => fmtNum(binMin + i * step, inferDecimals([step], decimals)));
		if (panel.showPercentiles !== false) {
			const p50 = percentile(sorted, 0.5);
			const p95 = percentile(sorted, 0.95);
			const p99 = percentile(sorted, 0.99);
			markers = [
				{ value: p50, label: `p50 ${fmtVal(p50, decimals, panel.unit)}`, strong: true },
				{ value: p95, label: `p95 ${fmtVal(p95, decimals, panel.unit)}` },
				{ value: p99, label: `p99 ${fmtVal(p99, decimals, panel.unit)}` },
			];
		}
	} else {
		const bkts = panel.buckets ?? [];
		counts = bkts.map((b) => b.count);
		binLabels = bkts.map((b) => b.label);
		binMin = 0;
		binMax = Math.max(1, bkts.length);
	}

	const refs = normalizeRefs(panel.reference);
	const yAuto = niceTicks(0, Math.max(...counts, 1) * 1.12, 4);
	const yTicks = yAuto.ticks;
	const yMax = yAuto.max;
	const maxYTickW = Math.max(...yTicks.map((v) => monoPx(fmtNum(v, 0), 12)));
	const ML = even(Math.max(46, maxYTickW + 14));
	const MR = 14;
	const hasTopMarkers = markers.length > 0 || refs.some((r) => Boolean(r.label));
	const MT = hasTopMarkers ? 34 : 18;
	const MB = 34;

	const L = ML / 2;
	const R = cols - MR / 2;
	const Tp = MT / 2;
	const B = rows - MB / 2;
	const X = (v: number) => L + ((v - binMin) / (binMax - binMin || 1)) * (R - L);
	const Y = (v: number) => B - (v / (yMax || 1)) * (B - Tp);

	const bits = new Uint8Array(cols * rows);
	const setBit = (x: number, y: number, on = 1) => {
		if (x >= 0 && y >= 0 && x < cols && y < rows) bits[y * cols + x] = on;
	};

	for (const v of yTicks) {
		if (v === 0) continue;
		const y = Math.round(Y(v));
		for (let x = L; x <= R; x += 4) setBit(x, y, 1);
	}

	const nBins = Math.max(1, counts.length);
	const binSpan = (R - L) / nBins;
	for (let i = 0; i < nBins; i++) {
		const c = counts[i];
		if (c <= 0) continue;
		const x0 = Math.round(L + i * binSpan);
		const x1 = Math.max(x0 + 1, Math.round(L + (i + 1) * binSpan) - 1);
		const bw = x1 - x0;
		const yTop = Math.round(Y(c));
		const bh = Math.max(1, B - yTop);
		const strongBucket = Boolean(panel.buckets?.[i]?.strong);
		const pat: Pattern = strongBucket ? 'solid' : 'dither38';
		for (let dy = 0; dy < bh; dy++) {
			for (let dx = 0; dx < bw; dx++) {
				const edge = dy === 0 || dx === 0 || dx === bw - 1;
				setBit(x0 + dx, yTop + dy, edge ? 1 : fillCell(pat, dx, dy, bw, bh));
			}
		}
	}

	// Vertical percentile + reference lines
	for (const m of markers) {
		const cx = Math.round(X(m.value));
		for (let y = Tp; y <= B; y++) if (m.strong || y % 2 === 0) setBit(cx, y, 1);
	}
	for (const ref of refs) {
		const cx = Math.round(X(ref.value));
		for (let y = Tp; y <= B; y++) if (y % 4 < 2) setBit(cx, y, 1);
	}
	for (let x = L; x <= R; x++) setBit(x, B, 1);

	const plotSrc = pngUrl(bitsToPNG(bits, cols, rows, 2, pal.ink, pal.paper));

	// De-overlap top marker pills across up to 2 vertical rows so none are ever dropped
	const topPills = [
		...markers.map((m) => ({ x: Math.round(X(m.value) * 2), text: m.label, strong: Boolean(m.strong) })),
		...refs.filter((r) => Boolean(r.label)).map((r) => ({ x: Math.round(X(r.value) * 2), text: r.label!, strong: false })),
	].sort((a, b) => a.x - b.x);
	const placedPills: { left: number; top: number; w: number; text: string; strong: boolean }[] = [];
	const rowRight = [-Infinity, -Infinity];
	for (const p of topPills) {
		const w = monoPx(p.text, 11) + 12;
		const idealLeft = Math.max(ML, Math.min(plotW - MR - w, p.x - Math.round(w / 2)));
		let row = 0;
		let left = idealLeft;
		if (left < rowRight[0] + 6) {
			if (Math.max(idealLeft, rowRight[0] + 6) + w <= plotW - 4) {
				left = Math.max(idealLeft, rowRight[0] + 6);
			} else {
				row = 1;
				left = Math.max(ML, Math.min(plotW - MR - w, Math.max(idealLeft, rowRight[1] + 6)));
			}
		}
		rowRight[row] = left + w;
		placedPills.push({ left, top: row === 0 ? 2 : 24, w, text: p.text, strong: p.strong });
	}

	// Select readable subset of X bin labels
	const maxLabels = Math.max(3, Math.floor((plotW - ML - MR) / 72));
	const labelStep = Math.max(1, Math.ceil(nBins / maxLabels));

	return (
		<div style={{ display: 'flex', flexDirection: 'column', width: plotW }}>
			<PanelHeader title={panel.title} subtitle={panel.subtitle} width={plotW} pal={pal} />
			<div style={{ display: 'flex', position: 'relative', width: plotW, height: plotH }}>
				<Img src={plotSrc} width={plotW} height={plotH} style={{ position: 'absolute', left: 0, top: 0 }} />

				{yTicks.map((v) => (
					<div key={`hy-${v}`} style={{ position: 'absolute', left: 0, width: ML - 10, top: Math.round(Y(v) * 2) - 6, display: 'flex', justifyContent: 'flex-end', fontFamily: 'DM Mono', fontSize: 12, lineHeight: 1, color: pal.deep }}>
						{fmtNum(v, 0)}
					</div>
				))}

				{placedPills.map((p, idx) => (
					<div
						key={`hp-${idx}`}
						style={{
							position: 'absolute',
							left: p.left,
							top: p.top,
							display: 'flex',
							background: p.strong ? pal.ink : pal.paper,
							color: p.strong ? pal.paper : pal.ink,
							border: `1px solid ${pal.ink}`,
							padding: '2px 5px',
							fontFamily: 'DM Mono',
							fontSize: 11,
							lineHeight: 1,
							whiteSpace: 'nowrap',
						}}
					>
						{p.text}
					</div>
				))}

				{binLabels.map((lbl, i) => {
					if (i % labelStep !== 0 && i !== nBins - 1) return null;
					const text = i === nBins - 1 && panel.unit && panel.samples ? `${lbl} ${panel.unit}` : lbl;
					const lw = Math.max(36, monoPx(text, 11) + 8);
					const cx = Math.round((L + (i + 0.5) * binSpan) * 2);
					const left = Math.max(ML - 6, Math.min(plotW - lw, cx - Math.round(lw / 2)));
					return (
						<div key={`hx-${i}`} style={{ position: 'absolute', left, width: lw, top: B * 2 + 10, display: 'flex', justifyContent: 'center', fontFamily: 'DM Mono', fontSize: 11, lineHeight: 1, color: pal.deep, whiteSpace: 'nowrap' }}>
							{text}
						</div>
					);
				})}
			</div>
			{panel.xLabel && (
				<div style={{ display: 'flex', justifyContent: 'center', width: plotW, paddingLeft: ML, paddingRight: MR, marginTop: 2 }}>
					<span style={{ fontFamily: 'DM Mono', fontSize: 11, lineHeight: 1, color: pal.soft }}>{panel.xLabel}</span>
				</div>
			)}
		</div>
	);
}

// ---- 12. Crisp Calcite-styled metrics table ----

export function estimateTableHeight(panel: TablePanel): number {
	return panelHeaderHeight(panel, false) + 32 + panel.rows.length * 36 + 6;
}

export function renderTablePanel(panel: TablePanel, width: number, pal: Palette): ReactNode {
	const normRows = panel.rows.map((r) => (Array.isArray(r) ? { cells: r, strong: false } : r));
	const aligns = panel.columns.map((_, i) => panel.align?.[i] ?? (i === 0 ? 'left' : 'right'));
	const rule = hRuleUrl(width, pal);

	// Proportional column widths from content length
	const colLens = panel.columns.map((h, ci) => Math.max(h.length, ...normRows.map((r) => (r.cells[ci] ?? '').length), 4));
	const totalLen = colLens.reduce((a, b) => a + b, 0) || 1;
	const colWidths = colLens.map((l) => Math.floor(((width - 16) * l) / totalLen));

	return (
		<div style={{ display: 'flex', flexDirection: 'column', width }}>
			<PanelHeader title={panel.title} subtitle={panel.subtitle} width={width} pal={pal} />

			{/* Header row */}
			<div style={{ display: 'flex', alignItems: 'center', height: 28, paddingLeft: 10, paddingRight: 6, width }}>
				{panel.columns.map((col, ci) => (
					<div
						key={`${col}-${ci}`}
						style={{
							display: 'flex',
							width: colWidths[ci],
							justifyContent: aligns[ci] === 'right' ? 'flex-end' : aligns[ci] === 'center' ? 'center' : 'flex-start',
							fontFamily: 'DM Mono',
							fontSize: 11,
							letterSpacing: '0.06em',
							textTransform: 'uppercase',
							color: pal.soft,
							whiteSpace: 'nowrap',
						}}
					>
						{col}
					</div>
				))}
			</div>
			<div style={{ width, height: 2, background: pal.ink }} />

			{/* Data rows */}
			{normRows.map((row, ri) => (
				<div key={ri} style={{ display: 'flex', flexDirection: 'column', width }}>
					{ri > 0 && <Img src={rule} width={even(width)} height={2} />}
					<div
						style={{
							display: 'flex',
							alignItems: 'center',
							height: 34,
							width,
							paddingLeft: row.strong ? 7 : 10,
							paddingRight: 6,
							borderLeft: row.strong ? `3px solid ${pal.ink}` : 'none',
						}}
					>
						{panel.columns.map((_, ci) => {
							const text = row.cells[ci] ?? '';
							return (
								<div
									key={ci}
									style={{
										display: 'flex',
										width: colWidths[ci],
										justifyContent: aligns[ci] === 'right' ? 'flex-end' : aligns[ci] === 'center' ? 'center' : 'flex-start',
										fontFamily: row.strong && ci === 0 ? 'Bricolage' : 'DM Mono',
										fontWeight: row.strong && ci === 0 ? 800 : 400,
										fontSize: row.strong && ci === 0 ? 14 : 13,
										color: row.strong ? pal.ink : ci === 0 ? pal.ink : pal.deep,
										whiteSpace: 'nowrap',
									}}
								>
									{text}
								</div>
							);
						})}
					</div>
				</div>
			))}
		</div>
	);
}

// Keep unused import check satisfied
export { vRuleUrl };
