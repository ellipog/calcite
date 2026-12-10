import type { ReactNode } from 'react';
import { threshold } from '../../src/lib/dither/bayer';
import { bitsToPNG } from '../../src/lib/png';
import {
	barPngUrl,
	computeDelta,
	even,
	fillCell,
	fmtNum,
	fmtVal,
	hRuleUrl,
	Img,
	inferDecimals,
	logTicks,
	monoPx,
	niceTicks,
	normalizeRefs,
	normalizeSegments,
	normalizeSeries,
	PanelHeader,
	panelHeaderHeight,
	pngUrl,
	swatchUrl,
	vRuleUrl,
} from './render';
import type { BarPanel, BreakdownPanel, ColumnsPanel, ComparePanel, LinePanel, LineStyle, Palette, Pattern, RangePanel } from './types';

// ---- 1. Horizontal bar panel ----

export function estimateBarHeight(panel: BarPanel): number {
	const hasNote = panel.rows.some((r) => Boolean(r.note));
	const rowH = hasNote ? 48 : 38;
	const refH = normalizeRefs(panel.reference).length > 0 ? 24 : 0;
	return panelHeaderHeight(panel, false) + refH + panel.rows.length * rowH + 8;
}

export function renderBarPanel(panel: BarPanel, width: number, pal: Palette): ReactNode {
	const rows =
		panel.sort === 'asc'
			? [...panel.rows].sort((a, b) => a.value - b.value)
			: panel.sort === 'desc'
				? [...panel.rows].sort((a, b) => b.value - a.value)
				: panel.rows;
	const decimals = inferDecimals(rows.map((r) => r.value), panel.decimals);
	const refs = normalizeRefs(panel.reference);
	const top = Math.max(panel.max ?? 0, ...rows.map((r) => r.value), ...refs.map((r) => r.value), 1);

	const labels = rows.map((r) => r.label ?? fmtVal(r.value, decimals, panel.unit));
	const hasDelta = rows.some((r) => Boolean(r.delta));
	const hasNote = rows.some((r) => Boolean(r.note));
	const deltaW = hasDelta ? Math.max(58, ...rows.map((r) => monoPx(r.delta ?? '', 13) + 12)) : 0;
	const valW = Math.max(56, ...labels.map((l) => monoPx(l, 13) + 14));
	const autoNameW = Math.min(260, Math.max(88, ...rows.map((r) => Math.max(monoPx(r.name, 14), monoPx(r.note ?? '', 11)) + 14)));
	const nameW = panel.nameWidth ?? autoNameW;
	const gap = 14;
	const trackTotal = Math.max(120, width - nameW - gap - (hasDelta ? deltaW + 10 : 0));
	const maxBarPx = Math.max(40, trackTotal - valW - 12);
	const rowH = hasNote ? 48 : 38;
	const barH = 22;
	const areaH = rows.length * rowH;

	return (
		<div style={{ display: 'flex', flexDirection: 'column', width }}>
			<PanelHeader title={panel.title} subtitle={panel.subtitle} width={width} pal={pal} />
			{refs.length > 0 && (
				<div style={{ display: 'flex', position: 'relative', width, height: 22, marginBottom: 2 }}>
					{refs.map((ref, idx) => {
						const rx = nameW + gap + 2 + Math.round((ref.value / top) * maxBarPx);
						const text = ref.label ?? fmtVal(ref.value, decimals, panel.unit);
						const lw = monoPx(text, 11) + 8;
						const clampedX = Math.max(nameW + gap, Math.min(width - lw, rx - Math.round(lw / 2)));
						return (
							<div key={idx} style={{ position: 'absolute', left: clampedX, top: 2, display: 'flex', fontFamily: 'DM Mono', fontSize: 11, lineHeight: 1, color: pal.soft, whiteSpace: 'nowrap' }}>
								{text}
							</div>
						);
					})}
				</div>
			)}
			<div style={{ display: 'flex', flexDirection: 'column', position: 'relative', width }}>
				{refs.map((ref, idx) => {
					const rx = nameW + gap + 2 + Math.round((ref.value / top) * maxBarPx);
					return (
						<div key={`ref-${idx}`} style={{ position: 'absolute', left: rx, top: 0, display: 'flex' }}>
							<Img src={vRuleUrl(areaH, pal)} width={2} height={even(areaH)} />
						</div>
					);
				})}
				{rows.map((r, i) => {
					const barPx = r.value <= 0 ? 0 : Math.max(4, even((r.value / top) * maxBarPx));
					const pattern: Pattern = r.pattern ?? (r.strong ? 'solid' : 'dither38');
					const bar = barPx > 0 ? barPngUrl(barPx, barH, pattern, pal, r.tone) : null;
					return (
						<div key={`${r.name}-${i}`} style={{ display: 'flex', alignItems: 'center', height: rowH, width }}>
							<div style={{ display: 'flex', flexDirection: 'column', width: nameW, paddingRight: 10, justifyContent: 'center' }}>
								<span style={{ fontFamily: r.strong ? 'Bricolage' : 'DM Mono', fontWeight: r.strong ? 800 : 400, fontSize: r.strong ? 15 : 13, lineHeight: 1.15, color: r.strong ? pal.ink : pal.deep }}>
									{r.name}
								</span>
								{r.note && (
									<span style={{ fontFamily: 'DM Mono', fontSize: 11, lineHeight: 1.2, color: pal.soft, marginTop: 2 }}>
										{r.note}
									</span>
								)}
							</div>
							<div style={{ display: 'flex', alignItems: 'center', width: trackTotal, height: rowH, borderLeft: `2px solid ${pal.ink}`, gap: 10 }}>
								{bar && <Img src={bar.src} width={bar.w} height={bar.h} />}
								<span style={{ fontFamily: 'DM Mono', fontSize: 13, lineHeight: 1, color: r.strong ? pal.ink : pal.deep, background: pal.paper, padding: '2px 4px', whiteSpace: 'nowrap' }}>
									{labels[i]}
								</span>
							</div>
							{hasDelta && (
								<div style={{ display: 'flex', justifyContent: 'flex-end', width: deltaW + 10, paddingLeft: 10 }}>
									{r.delta && (
										<span style={{ fontFamily: 'Bricolage', fontWeight: 800, fontSize: 15, lineHeight: 1, letterSpacing: '-0.02em', color: pal.ink, whiteSpace: 'nowrap' }}>
											{r.delta}
										</span>
									)}
								</div>
							)}
						</div>
					);
				})}
			</div>
		</div>
	);
}

// ---- 2. Grouped / Before-vs-After comparison bar panel ----

export function estimateCompareHeight(panel: ComparePanel, compact = false): number {
	const sCount = panel.series.length;
	const subH = sCount <= 2 ? 18 : sCount === 3 ? 14 : 12;
	const subGap = 4;
	const rowH = Math.max(48, sCount * subH + (sCount - 1) * subGap + 18);
	const refH = normalizeRefs(panel.reference).length > 0 ? 24 : 0;
	return panelHeaderHeight(panel, true, compact) + refH + panel.rows.length * rowH + Math.max(0, panel.rows.length - 1) * 2 + 8;
}

export function renderComparePanel(panel: ComparePanel, width: number, pal: Palette): ReactNode {
	const series = normalizeSeries(panel.series);
	const sCount = series.length;
	const sortIdx = Math.max(0, series.findIndex((s) => s.strong));
	const rows =
		panel.sort === 'asc'
			? [...panel.rows].sort((a, b) => (a.values[sortIdx] ?? 0) - (b.values[sortIdx] ?? 0))
			: panel.sort === 'desc'
				? [...panel.rows].sort((a, b) => (b.values[sortIdx] ?? 0) - (a.values[sortIdx] ?? 0))
				: panel.rows;

	const allVals = rows.flatMap((r) => r.values);
	const decimals = inferDecimals(allVals, panel.decimals);
	const refs = normalizeRefs(panel.reference);
	const top = Math.max(panel.max ?? 0, ...allVals, ...refs.map((r) => r.value), 1);

	const rowDeltas = rows.map((r) => {
		if (r.delta !== undefined) return { text: r.delta, improved: !r.delta.startsWith('-') || panel.better === 'lower' };
		if (sCount === 2 && panel.better) {
			return computeDelta(r.values[0], r.values[1], panel.better, panel.deltaMode ?? 'auto', panel.unit, decimals);
		}
		return null;
	});
	const hasDelta = rowDeltas.some((d) => d !== null);
	const deltaW = hasDelta ? Math.max(66, ...rowDeltas.map((d) => (d ? monoPx(d.text, 14) + 14 : 0))) : 0;

	const allValLabels = rows.flatMap((r) => r.values.map((v, j) => r.labels?.[j] ?? fmtVal(v, decimals, panel.unit)));
	const valW = Math.max(60, ...allValLabels.map((l) => monoPx(l, 12) + 14));
	const autoNameW = Math.min(250, Math.max(92, ...rows.map((r) => Math.max(monoPx(r.name, 14), monoPx(r.note ?? '', 11)) + 16)));
	const nameW = panel.nameWidth ?? autoNameW;
	const gap = 14;
	const trackTotal = Math.max(140, width - nameW - gap - (hasDelta ? deltaW + 12 : 0));
	const maxBarPx = Math.max(40, trackTotal - valW - 10);

	const subH = sCount <= 2 ? 18 : sCount === 3 ? 14 : 12;
	const subGap = 4;
	const rowH = Math.max(48, sCount * subH + (sCount - 1) * subGap + 18);
	const totalRowsH = rows.length * rowH + Math.max(0, rows.length - 1) * 2;
	const rowDivider = hRuleUrl(width, pal);

	return (
		<div style={{ display: 'flex', flexDirection: 'column', width }}>
			<PanelHeader
				title={panel.title}
				subtitle={panel.subtitle}
				legend={series.map((s) => ({ name: s.name, pattern: s.pattern }))}
				width={width}
				pal={pal}
			/>
			{refs.length > 0 && (
				<div style={{ display: 'flex', position: 'relative', width, height: 22, marginBottom: 2 }}>
					{refs.map((ref, idx) => {
						const rx = nameW + gap + 2 + Math.round((ref.value / top) * maxBarPx);
						const text = ref.label ?? fmtVal(ref.value, decimals, panel.unit);
						const lw = monoPx(text, 11) + 8;
						const clampedX = Math.max(nameW + gap, Math.min(width - lw, rx - Math.round(lw / 2)));
						return (
							<div key={idx} style={{ position: 'absolute', left: clampedX, top: 2, display: 'flex', fontFamily: 'DM Mono', fontSize: 11, lineHeight: 1, color: pal.soft, whiteSpace: 'nowrap' }}>
								{text}
							</div>
						);
					})}
				</div>
			)}
			<div style={{ display: 'flex', flexDirection: 'column', position: 'relative', width }}>
				{refs.map((ref, idx) => {
					const rx = nameW + gap + 2 + Math.round((ref.value / top) * maxBarPx);
					return (
						<div key={`ref-${idx}`} style={{ position: 'absolute', left: rx, top: 0, display: 'flex' }}>
							<Img src={vRuleUrl(totalRowsH, pal)} width={2} height={even(totalRowsH)} />
						</div>
					);
				})}
				{rows.map((r, ri) => {
					const delta = rowDeltas[ri];
					return (
						<div key={`${r.name}-${ri}`} style={{ display: 'flex', flexDirection: 'column', width }}>
							{ri > 0 && <Img src={rowDivider} width={even(width)} height={2} />}
							<div style={{ display: 'flex', alignItems: 'center', height: rowH, width }}>
								<div style={{ display: 'flex', flexDirection: 'column', width: nameW, paddingRight: 10, justifyContent: 'center' }}>
									<span style={{ fontFamily: 'DM Mono', fontSize: 13, lineHeight: 1.15, color: pal.ink }}>
										{r.name}
									</span>
									{r.note && (
										<span style={{ fontFamily: 'DM Mono', fontSize: 11, lineHeight: 1.2, color: pal.soft, marginTop: 2 }}>
											{r.note}
										</span>
									)}
								</div>
								<div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: subGap, width: trackTotal, height: rowH - 8, borderLeft: `2px solid ${pal.ink}` }}>
									{series.map((s, si) => {
										const v = r.values[si] ?? 0;
										const barPx = v <= 0 ? 0 : Math.max(4, even((v / top) * maxBarPx));
										const bar = barPx > 0 ? barPngUrl(barPx, subH, s.pattern, pal) : null;
										const label = r.labels?.[si] ?? fmtVal(v, decimals, panel.unit);
										return (
											<div key={s.name} style={{ display: 'flex', alignItems: 'center', height: subH, gap: 8 }}>
												{bar && <Img src={bar.src} width={bar.w} height={bar.h} />}
												<span style={{ fontFamily: 'DM Mono', fontSize: 12, lineHeight: 1, color: s.strong ? pal.ink : pal.soft, background: pal.paper, padding: '1px 3px', whiteSpace: 'nowrap' }}>
													{label}
												</span>
											</div>
										);
									})}
								</div>
								{hasDelta && (
									<div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', width: deltaW + 12, paddingLeft: 12 }}>
										{delta && (
											<span
												style={{
													fontFamily: delta.improved ? 'Bricolage' : 'DM Mono',
													fontWeight: delta.improved ? 800 : 400,
													fontSize: delta.improved ? 17 : 13,
													lineHeight: 1,
													letterSpacing: delta.improved ? '-0.025em' : '0em',
													color: delta.improved ? pal.ink : pal.soft,
													whiteSpace: 'nowrap',
												}}
											>
												{delta.text}
											</span>
										)}
									</div>
								)}
							</div>
						</div>
					);
				})}
			</div>
		</div>
	);
}

// ---- 3. Line / area chart panel (with optional spread bands, log Y, annotations) ----

export function estimateLineHeight(panel: LinePanel, compact: boolean): number {
	const plotH = even(panel.plotHeight ?? (compact ? 250 : 300));
	const hasLegend = Boolean(panel.hideEndLabels) && panel.series.length > 1;
	const xLabelH = panel.xLabel ? 22 : 0;
	return panelHeaderHeight(panel, hasLegend, compact) + plotH + xLabelH + 4;
}

export function renderLinePanel(panel: LinePanel, width: number, pal: Palette, compact: boolean): ReactNode {
	const plotW = even(width);
	const plotH = even(panel.plotHeight ?? (compact ? 250 : 300));
	const cols = plotW / 2;
	const rows = plotH / 2;

	const anyStrong = panel.series.some((s) => s.strong !== undefined);
	const stylesOrder: LineStyle[] = ['solid', 'dotted', 'dashed', 'dashdot'];
	const defaultArea = panel.series.length >= 3 ? 0.36 : 0.54;
	const hasAnyBand = panel.series.some((s) => Boolean(s.band && s.band.length >= 2));

	const seriesNorm = panel.series.map((s, idx) => {
		const strong = anyStrong ? Boolean(s.strong) : idx === 0;
		const style: LineStyle = s.style ?? (strong ? 'solid' : stylesOrder[Math.min(idx + (anyStrong ? 1 : 0), stylesOrder.length - 1)]);
		const area = s.area === undefined ? (strong && !hasAnyBand ? defaultArea : 0) : s.area === true ? defaultArea : s.area === false ? 0 : s.area;
		const markers = s.markers ?? s.points.length <= 24;
		return { ...s, strong, style, area, markers };
	});

	const allX = seriesNorm.flatMap((s) => [...s.points.map((p) => p[0]), ...(s.band ?? []).map((b) => b[0])]);
	const allY = seriesNorm.flatMap((s) => [...s.points.map((p) => p[1]), ...(s.band ?? []).flatMap((b) => [b[1], b[2]])]);
	const refs = normalizeRefs(panel.reference);
	const yRefs = refs.filter((r) => (r.axis ?? 'y') === 'y');
	const xRefs = refs.filter((r) => r.axis === 'x');
	const isLogY = panel.yScale === 'log';

	let yTicks: number[];
	let yMin: number;
	let yMax: number;
	if (isLogY) {
		const posY = allY.filter((v) => v > 0);
		const auto = logTicks(panel.yMin ?? Math.min(...posY, 1), panel.yMax ?? Math.max(...posY, ...yRefs.map((r) => r.value), 10));
		yTicks = panel.yTicks ?? auto.ticks;
		yMin = panel.yMin ?? Math.min(auto.min, ...yTicks);
		yMax = panel.yMax ?? Math.max(auto.max, ...yTicks);
	} else {
		const auto = niceTicks(panel.yMin ?? Math.min(0, ...allY), panel.yMax ?? Math.max(...allY, ...yRefs.map((r) => r.value), 1), 4);
		yTicks = panel.yTicks ?? auto.ticks;
		yMin = panel.yMin ?? Math.min(auto.min, ...yTicks);
		yMax = panel.yMax ?? Math.max(auto.max, ...yTicks, ...allY, ...yRefs.map((r) => r.value));
	}
	const yDec = inferDecimals(yTicks, panel.yDecimals);

	const uniqueX = Array.from(new Set(allX)).sort((a, b) => a - b);
	const isEvenX = panel.xScale === 'even';
	const xTicks = panel.xTicks ?? (isEvenX ? uniqueX : niceTicks(panel.xMin ?? Math.min(...allX), panel.xMax ?? Math.max(...allX), 5).ticks);
	const xMin = panel.xMin ?? (isEvenX ? 0 : Math.min(...allX, ...xTicks));
	const xMax = panel.xMax ?? (isEvenX ? Math.max(1, uniqueX.length - 1) : Math.max(...allX, ...xTicks));

	const fmtYTick = (v: number, isTop: boolean) => {
		const s = fmtNum(v, yDec);
		if (isTop && panel.yUnit) return panel.yUnit === '%' ? `${s}%` : `${s} ${panel.yUnit}`;
		return s;
	};
	const fmtXTick = (v: number, idx: number, isLast: boolean) => {
		if (Array.isArray(panel.xLabels)) return panel.xLabels[idx] ?? `${v}`;
		if (panel.xLabels && panel.xLabels[String(v)] !== undefined) return panel.xLabels[String(v)];
		const base = `${v}`;
		if (isLast && panel.xUnit) return `${base} ${panel.xUnit}`;
		return base;
	};

	const maxYTickW = Math.max(...yTicks.map((v, i) => monoPx(fmtYTick(v, i === yTicks.length - 1), 12)));
	const ML = even(Math.max(48, maxYTickW + 14));

	const endSpecs = seriesNorm.map((s) => {
		const last = s.points[s.points.length - 1];
		const yStr = fmtVal(last[1], inferDecimals(allY, panel.yDecimals), panel.yUnit);
		const title = s.endLabel ?? `${s.name} · ${yStr}`;
		return { title, note: s.endNote, strong: s.strong };
	});
	const autoEndW = panel.hideEndLabels
		? 20
		: even(Math.min(220, Math.max(118, ...endSpecs.map((e) => Math.max(monoPx(e.title, 13), monoPx(e.note ?? '', 11)) + 26))));
	const MR = panel.endWidth !== undefined ? even(panel.endWidth) : autoEndW;
	const MT = panel.annotations && panel.annotations.length > 0 ? 30 : 16;
	const MB = 34;

	const L = ML / 2;
	const R = cols - MR / 2;
	const Tp = MT / 2;
	const B = rows - MB / 2;

	const xIndexMap = new Map<number, number>();
	uniqueX.forEach((v, i) => xIndexMap.set(v, i));
	const xCoord = (x: number): number => {
		if (isEvenX) {
			const exact = xIndexMap.get(x);
			if (exact !== undefined) return exact;
			for (let i = 1; i < uniqueX.length; i++) {
				if (x <= uniqueX[i]) {
					const t = (x - uniqueX[i - 1]) / (uniqueX[i] - uniqueX[i - 1] || 1);
					return i - 1 + t;
				}
			}
			return uniqueX.length - 1;
		}
		return x;
	};

	const yTransform = (y: number) => (isLogY ? Math.log10(Math.max(yMin, y)) : y);
	const yMinT = yTransform(yMin);
	const yMaxT = yTransform(yMax);
	const X = (x: number) => L + ((xCoord(x) - xMin) / (xMax - xMin || 1)) * (R - L);
	const Y = (y: number) => B - ((yTransform(y) - yMinT) / (yMaxT - yMinT || 1)) * (B - Tp);

	const tone = new Float32Array(cols * rows);
	const set = (x: number, y: number, v: number) => {
		const xi = Math.round(x), yi = Math.round(y);
		if (xi >= 0 && yi >= 0 && xi < cols && yi < rows) tone[yi * cols + xi] = Math.max(tone[yi * cols + xi], v);
	};

	const interpPairs = (pairs: readonly (readonly [number, number])[], xCell: number): number | null => {
		const mapped = pairs.map(([px, py]) => [X(px), py] as const);
		if (xCell < mapped[0][0] - 0.5 || xCell > mapped[mapped.length - 1][0] + 0.5) return null;
		if (xCell <= mapped[0][0]) return mapped[0][1];
		for (let i = 1; i < mapped.length; i++) {
			if (xCell <= mapped[i][0]) {
				const [x0, y0] = mapped[i - 1], [x1, y1] = mapped[i];
				return y0 + ((y1 - y0) * (xCell - x0)) / (x1 - x0 || 1);
			}
		}
		return mapped[mapped.length - 1][1];
	};

	// Optional min-max confidence bands
	for (const s of seriesNorm) {
		if (!s.band || s.band.length < 2) continue;
		const lows = s.band.map(([bx, lo]) => [bx, lo] as const);
		const highs = s.band.map(([bx, , hi]) => [bx, hi] as const);
		const bandDensity = s.strong ? 0.28 : 0.14;
		for (let x = Math.round(L); x <= Math.round(R); x++) {
			const loV = interpPairs(lows, x);
			const hiV = interpPairs(highs, x);
			if (loV === null || hiV === null) continue;
			const yTop = Math.round(Y(hiV));
			const yBot = Math.round(Y(loV));
			for (let y = Math.min(yTop, yBot); y <= Math.max(yTop, yBot); y++) set(x, y, bandDensity);
		}
	}

	// Area fills (8x8 Bayer gradient densest at baseline, 2-cell paper gap under curve)
	for (const s of seriesNorm) {
		if (s.area <= 0 || s.points.length < 2) continue;
		for (let x = Math.round(L); x <= Math.round(R); x++) {
			const yv = interpPairs(s.points, x);
			if (yv === null) continue;
			const topY = Math.ceil(Y(yv)) + 2;
			for (let y = topY; y < B; y++) {
				set(x, y, 0.04 + (s.area - 0.04) * Math.pow(1 - (B - y) / (B - Tp || 1), 1.6));
			}
		}
	}

	// Dotted Y gridlines (punch paper dots where crossing dense area)
	for (const v of yTicks) {
		if (Math.abs(v - yMin) < 1e-9) continue;
		const y = Math.round(Y(v));
		for (let x = Math.round(L); x <= Math.round(R); x += 4) {
			const i = y * cols + x;
			if (i >= 0 && i < tone.length) {
				if (tone[i] > 0.2) tone[i] = 0;
				else set(x, y, 1);
			}
		}
	}

	// Reference lines
	for (const ref of yRefs) {
		const y = Math.round(Y(ref.value));
		for (let x = Math.round(L); x <= Math.round(R); x++) if ((x - Math.round(L)) % 6 < 3) set(x, y, 1);
	}
	for (const ref of xRefs) {
		const x = Math.round(X(ref.value));
		for (let y = Math.round(Tp); y <= Math.round(B); y++) if ((y - Math.round(Tp)) % 6 < 3) set(x, y, 1);
	}

	// Annotation stems
	for (const ann of panel.annotations ?? []) {
		const ax = Math.round(X(ann.x));
		const ay = Math.round(Y(ann.y));
		const stemTop = Math.max(Math.round(Tp) + 2, ay - 14);
		for (let y = stemTop; y < ay - 2; y += 2) set(ax, y, 1);
	}

	// Draw series lines (comparison first with paper halo, primary last on top)
	const drawOrder = [...seriesNorm].sort((a, b) => Number(a.strong) - Number(b.strong));
	for (const s of drawOrder) {
		if (!s.strong) {
			for (let i = 1; i < s.points.length; i++) {
				const ax = X(s.points[i - 1][0]), ay = Y(s.points[i - 1][1]);
				const bx = X(s.points[i][0]), by = Y(s.points[i][1]);
				const n = Math.max(1, Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(by - ay))));
				for (let k = 0; k <= n; k++) {
					const xi = Math.round(ax + ((bx - ax) * k) / n);
					const yi = Math.round(ay + ((by - ay) * k) / n);
					for (let dy = -1; dy <= 1; dy++) {
						const yy = yi + dy;
						if (xi >= 0 && yy >= 0 && xi < cols && yy < rows && yy < B) tone[yy * cols + xi] = 0;
					}
				}
			}
		}
		let along = 0;
		for (let i = 1; i < s.points.length; i++) {
			const ax = X(s.points[i - 1][0]), ay = Y(s.points[i - 1][1]);
			const bx = X(s.points[i][0]), by = Y(s.points[i][1]);
			const n = Math.max(1, Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(by - ay))));
			for (let k = 0; k <= n; k++) {
				const d = Math.floor(along + k);
				const on =
					s.style === 'solid'
						? true
						: s.style === 'dotted'
							? d % 2 === 0
							: s.style === 'dashed'
								? d % 6 < 4
								: d % 8 < 4 || d % 8 === 6;
				if (on) set(ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n, 1);
			}
			along += n;
		}
		const ptsToMark = s.markers ? s.points : [s.points[s.points.length - 1]];
		for (const [mx, my] of ptsToMark) {
			const cx = Math.round(X(mx)), cy = Math.round(Y(my));
			for (let dy = -2; dy <= 2; dy++) {
				for (let dx = -2; dx <= 2; dx++) {
					const ring = Math.abs(dx) === 2 || Math.abs(dy) === 2;
					const xx = cx + dx, yy = cy + dy;
					if (xx < 0 || yy < 0 || xx >= cols || yy >= rows) continue;
					if (!s.strong && !ring) tone[yy * cols + xx] = 0;
					else set(xx, yy, 1);
				}
			}
		}
	}

	// Baseline and X ticks
	for (let x = Math.round(L); x <= Math.round(R); x++) set(x, B, 1);
	for (const v of xTicks) {
		const cx = Math.round(X(v));
		set(cx, B + 1, 1);
		set(cx, B + 2, 1);
	}

	// De-overlap right-side end labels
	const rawEnds = seriesNorm.map((s, idx) => {
		const last = s.points[s.points.length - 1];
		const naturalY = Y(last[1]) * 2;
		const h = endSpecs[idx].note ? 34 : 20;
		return { idx, naturalY, y: naturalY, h, endX: X(last[0]) * 2 };
	});
	const sortedEnds = [...rawEnds].sort((a, b) => a.naturalY - b.naturalY);
	const minTop = Tp * 2 + 4;
	const maxBottom = B * 2 - 4;
	for (let i = 0; i < sortedEnds.length; i++) {
		const cur = sortedEnds[i];
		cur.y = Math.max(minTop + cur.h / 2, cur.y);
		if (i > 0) {
			const prev = sortedEnds[i - 1];
			const needed = prev.y + (prev.h + cur.h) / 2 + 6;
			if (cur.y < needed) cur.y = needed;
		}
	}
	if (sortedEnds.length > 0) {
		const last = sortedEnds[sortedEnds.length - 1];
		const overflow = last.y + last.h / 2 - maxBottom;
		if (overflow > 0) {
			for (const item of sortedEnds) item.y -= overflow;
			for (let i = sortedEnds.length - 2; i >= 0; i--) {
				const cur = sortedEnds[i], next = sortedEnds[i + 1];
				const limit = next.y - (next.h + cur.h) / 2 - 6;
				if (cur.y > limit) cur.y = limit;
			}
		}
	}

	const bits = new Uint8Array(cols * rows);
	for (let y = 0; y < rows; y++) {
		for (let x = 0; x < cols; x++) bits[y * cols + x] = tone[y * cols + x] > threshold(x, y, 8) ? 1 : 0;
	}
	const plotSrc = pngUrl(bitsToPNG(bits, cols, rows, 2, pal.ink, pal.paper));
	const hasLegend = Boolean(panel.hideEndLabels) && seriesNorm.length > 1;

	return (
		<div style={{ display: 'flex', flexDirection: 'column', width: plotW }}>
			<PanelHeader
				title={panel.title}
				subtitle={panel.subtitle}
				legend={hasLegend ? seriesNorm.map((s) => ({ name: s.name, lineStyle: s.style })) : undefined}
				width={plotW}
				pal={pal}
			/>
			<div style={{ display: 'flex', position: 'relative', width: plotW, height: plotH }}>
				<Img src={plotSrc} width={plotW} height={plotH} style={{ position: 'absolute', left: 0, top: 0 }} />

				{yTicks.map((v, i) => (
					<div
						key={`yt-${v}`}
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

				{xTicks.map((v, i) => {
					const label = fmtXTick(v, i, i === xTicks.length - 1);
					const lw = Math.max(44, monoPx(label, 12) + 8);
					const cx = Math.round(X(v) * 2);
					const left = Math.max(ML - 10, Math.min(plotW - lw, cx - Math.round(lw / 2)));
					return (
						<div
							key={`xt-${v}-${i}`}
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
						<div
							key={`yref-${idx}`}
							style={{
								position: 'absolute',
								left: ML + 8,
								top: Math.max(4, Math.round(Y(ref.value) * 2) - 18),
								display: 'flex',
								background: pal.paper,
								padding: '2px 5px',
								fontFamily: 'DM Mono',
								fontSize: 11,
								lineHeight: 1,
								color: pal.soft,
								whiteSpace: 'nowrap',
							}}
						>
							{ref.label}
						</div>
					) : null,
				)}

				{(panel.annotations ?? []).map((ann, idx) => {
					const tw = monoPx(ann.text, 11) + 14;
					const cx = Math.round(X(ann.x) * 2);
					const cy = Math.round(Y(ann.y) * 2);
					const left = Math.max(ML + 2, Math.min(R * 2 - tw, ann.align === 'left' ? cx : ann.align === 'right' ? cx - tw : cx - Math.round(tw / 2)));
					return (
						<div
							key={`ann-${idx}`}
							style={{
								position: 'absolute',
								left,
								top: Math.max(2, cy - 42),
								display: 'flex',
								background: pal.paper,
								border: `2px solid ${pal.ink}`,
								padding: '3px 6px',
								fontFamily: 'DM Mono',
								fontSize: 11,
								lineHeight: 1,
								color: pal.ink,
								whiteSpace: 'nowrap',
							}}
						>
							{ann.text}
						</div>
					);
				})}

				{!panel.hideEndLabels &&
					sortedEnds.map((item) => {
						const spec = endSpecs[item.idx];
						return (
							<div
								key={`end-${item.idx}`}
								style={{
									position: 'absolute',
									left: Math.round(item.endX) + 12,
									top: Math.round(item.y - item.h / 2),
									width: Math.max(80, plotW - Math.round(item.endX) - 12),
									display: 'flex',
									flexDirection: 'column',
									background: pal.paper,
									padding: '2px 4px',
								}}
							>
								<span
									style={{
										fontFamily: spec.strong ? 'Bricolage' : 'DM Mono',
										fontWeight: spec.strong ? 800 : 400,
										fontSize: spec.strong ? 14 : 12,
										lineHeight: 1.15,
										letterSpacing: spec.strong ? '-0.02em' : '0em',
										color: spec.strong ? pal.ink : pal.deep,
										whiteSpace: 'nowrap',
									}}
								>
									{spec.title}
								</span>
								{spec.note && (
									<span style={{ fontFamily: 'DM Mono', fontSize: 11, lineHeight: 1.2, color: pal.soft, marginTop: 2, whiteSpace: 'nowrap' }}>
										{spec.note}
									</span>
								)}
							</div>
						);
					})}
			</div>
			{panel.xLabel && (
				<div style={{ display: 'flex', justifyContent: 'center', width: plotW, paddingLeft: ML, paddingRight: MR, marginTop: 4 }}>
					<span style={{ fontFamily: 'DM Mono', fontSize: 11, lineHeight: 1, color: pal.soft }}>{panel.xLabel}</span>
				</div>
			)}
		</div>
	);
}

// ---- 4. Vertical column / grouped column panel (supports linear or log Y) ----

export function estimateColumnsHeight(panel: ColumnsPanel, compact: boolean): number {
	const plotH = even(panel.plotHeight ?? (compact ? 250 : 290));
	const hasLegend = Boolean(panel.series && panel.series.length > 1);
	return panelHeaderHeight(panel, hasLegend, compact) + plotH + 4;
}

export function renderColumnsPanel(panel: ColumnsPanel, width: number, pal: Palette, compact: boolean): ReactNode {
	const plotW = even(width);
	const plotH = even(panel.plotHeight ?? (compact ? 250 : 290));
	const cols = plotW / 2;
	const rows = plotH / 2;

	const series = normalizeSeries(panel.series ?? ['Value']);
	const sCount = series.length;
	const allVals = panel.categories.flatMap((c) => c.values);
	const refs = normalizeRefs(panel.reference);
	const decimals = inferDecimals(allVals, panel.decimals);
	const isLogY = panel.yScale === 'log';

	let yTicks: number[];
	let yMin: number;
	let yMax: number;
	if (isLogY) {
		const pos = allVals.filter((v) => v > 0);
		const auto = logTicks(Math.min(...pos, 1), panel.max ?? Math.max(...pos, ...refs.map((r) => r.value), 10));
		yTicks = panel.yTicks ?? auto.ticks;
		yMin = Math.min(auto.min, ...yTicks);
		yMax = panel.max ?? Math.max(auto.max, ...yTicks);
	} else {
		const auto = niceTicks(0, panel.max ?? Math.max(...allVals, ...refs.map((r) => r.value), 1) * 1.12, 4);
		yTicks = panel.yTicks ?? auto.ticks;
		yMin = 0;
		yMax = panel.max ?? Math.max(auto.max, ...yTicks);
	}
	const yTickDec = inferDecimals(yTicks);

	const fmtYTick = (v: number, isTop: boolean) => {
		const s = fmtNum(v, yTickDec);
		return isTop && panel.unit ? (panel.unit === '%' ? `${s}%` : `${s} ${panel.unit}`) : s;
	};
	const maxYTickW = Math.max(...yTicks.map((v, i) => monoPx(fmtYTick(v, i === yTicks.length - 1), 12)));
	const ML = even(Math.max(48, maxYTickW + 14));
	const MR = 14;
	const hasDeltas = panel.categories.some((c) => c.delta !== undefined) || (sCount === 2 && Boolean(panel.better) && (panel.deltaMode ?? 'auto') !== 'none');
	const MT = hasDeltas ? 42 : 24;
	const MB = 34;

	const L = ML / 2;
	const R = cols - MR / 2;
	const Tp = MT / 2;
	const B = rows - MB / 2;
	const yT = (v: number) => (isLogY ? Math.log10(Math.max(yMin, v)) : v);
	const Y = (v: number) => B - ((yT(v) - yT(yMin)) / (yT(yMax) - yT(yMin) || 1)) * (B - Tp);

	const bits = new Uint8Array(cols * rows);
	const setBit = (x: number, y: number, on = 1) => {
		if (x >= 0 && y >= 0 && x < cols && y < rows) bits[y * cols + x] = on;
	};

	for (const v of yTicks) {
		if (Math.abs(v - yMin) < 1e-9) continue;
		const y = Math.round(Y(v));
		for (let x = L; x <= R; x += 4) setBit(x, y, 1);
	}
	for (const ref of refs) {
		const y = Math.round(Y(ref.value));
		for (let x = L; x <= R; x++) if ((x - L) % 6 < 3) setBit(x, y, 1);
	}

	const nCat = panel.categories.length;
	const groupSpan = (R - L) / Math.max(1, nCat);
	const groupPad = Math.max(4, Math.floor(groupSpan * 0.14));
	const innerGap = sCount > 1 ? 2 : 0;
	const availGroup = Math.max(sCount * 4, Math.floor(groupSpan - groupPad * 2));
	const barCells = Math.max(4, Math.min(34, Math.floor((availGroup - innerGap * (sCount - 1)) / sCount)));
	const totalGroupCells = sCount * barCells + (sCount - 1) * innerGap;

	const colLabels: { x: number; y: number; text: string; strong: boolean }[] = [];
	const catMeta: { name: string; cx: number; topY: number; delta: { text: string; improved: boolean } | null }[] = [];

	panel.categories.forEach((cat, ci) => {
		const center = L + groupSpan * (ci + 0.5);
		const startX = Math.round(center - totalGroupCells / 2);
		let highestY = B;

		series.forEach((s, si) => {
			const v = cat.values[si] ?? 0;
			const x0 = startX + si * (barCells + innerGap);
			const topY = Math.round(Y(v));
			const h = Math.max(0, B - topY);
			if (topY < highestY) highestY = topY;
			for (let dy = 0; dy < h; dy++) {
				for (let dx = 0; dx < barCells; dx++) setBit(x0 + dx, topY + dy, fillCell(s.pattern, dx, dy, barCells, h));
			}
			const lbl = cat.labels?.[si] ?? fmtNum(v, decimals);
			colLabels.push({ x: (x0 + barCells / 2) * 2, y: topY * 2 - 15, text: lbl, strong: s.strong });
		});

		const delta =
			cat.delta !== undefined
				? { text: cat.delta, improved: true }
				: sCount === 2 && panel.better
					? computeDelta(cat.values[0], cat.values[1], panel.better, panel.deltaMode ?? 'auto', panel.unit, decimals)
					: null;
		catMeta.push({ name: cat.name, cx: center * 2, topY: highestY * 2, delta });
	});

	for (let x = L; x <= R; x++) setBit(x, B, 1);

	const plotSrc = pngUrl(bitsToPNG(bits, cols, rows, 2, pal.ink, pal.paper));
	const showValueLabels = barCells * 2 >= 26;

	return (
		<div style={{ display: 'flex', flexDirection: 'column', width: plotW }}>
			<PanelHeader
				title={panel.title}
				subtitle={panel.subtitle}
				legend={sCount > 1 ? series.map((s) => ({ name: s.name, pattern: s.pattern })) : undefined}
				width={plotW}
				pal={pal}
			/>
			<div style={{ display: 'flex', position: 'relative', width: plotW, height: plotH }}>
				<Img src={plotSrc} width={plotW} height={plotH} style={{ position: 'absolute', left: 0, top: 0 }} />

				{yTicks.map((v, i) => (
					<div
						key={`cy-${v}`}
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

				{refs.map((ref, idx) =>
					ref.label ? (
						<div
							key={`cref-${idx}`}
							style={{
								position: 'absolute',
								right: MR + 4,
								top: Math.max(4, Math.round(Y(ref.value) * 2) - 18),
								display: 'flex',
								background: pal.paper,
								padding: '2px 5px',
								fontFamily: 'DM Mono',
								fontSize: 11,
								lineHeight: 1,
								color: pal.soft,
								whiteSpace: 'nowrap',
							}}
						>
							{ref.label}
						</div>
					) : null,
				)}

				{showValueLabels &&
					colLabels.map((lbl, idx) => {
						const lw = monoPx(lbl.text, 11) + 6;
						return (
							<div
								key={`cv-${idx}`}
								style={{
									position: 'absolute',
									left: Math.round(lbl.x - lw / 2),
									width: lw,
									top: Math.max(hasDeltas ? 20 : 2, Math.round(lbl.y)),
									display: 'flex',
									justifyContent: 'center',
									fontFamily: 'DM Mono',
									fontSize: 11,
									lineHeight: 1,
									color: lbl.strong ? pal.ink : pal.soft,
									background: pal.paper,
									whiteSpace: 'nowrap',
								}}
							>
								{lbl.text}
							</div>
						);
					})}

				{catMeta.map((cat, idx) => {
					const nw = Math.max(48, monoPx(cat.name, 12) + 8);
					const dw = cat.delta ? monoPx(cat.delta.text, 13) + 12 : 0;
					return (
						<div key={`cat-${idx}`} style={{ display: 'flex' }}>
							<div
								style={{
									position: 'absolute',
									left: Math.round(cat.cx - nw / 2),
									width: nw,
									top: B * 2 + 10,
									display: 'flex',
									justifyContent: 'center',
									fontFamily: 'DM Mono',
									fontSize: 12,
									lineHeight: 1,
									color: pal.ink,
									whiteSpace: 'nowrap',
								}}
							>
								{cat.name}
							</div>
							{cat.delta && (
								<div
									style={{
										position: 'absolute',
										left: Math.round(cat.cx - dw / 2),
										width: dw,
										top: Math.max(2, Math.round(cat.topY) - (showValueLabels ? 36 : 20)),
										display: 'flex',
										justifyContent: 'center',
										background: pal.paper,
										padding: '1px 4px',
										fontFamily: cat.delta.improved ? 'Bricolage' : 'DM Mono',
										fontWeight: cat.delta.improved ? 800 : 400,
										fontSize: cat.delta.improved ? 14 : 12,
										lineHeight: 1,
										letterSpacing: '-0.02em',
										color: cat.delta.improved ? pal.ink : pal.soft,
										whiteSpace: 'nowrap',
									}}
								>
									{cat.delta.text}
								</div>
							)}
						</div>
					);
				})}
			</div>
		</div>
	);
}

// ---- 5. Stacked breakdown bar panel ----

export function estimateBreakdownHeight(panel: BreakdownPanel): number {
	const hasNote = panel.rows.some((r) => Boolean(r.note));
	const rowH = hasNote ? 54 : 46;
	const refH = normalizeRefs(panel.reference).length > 0 ? 24 : 0;
	const legendRows = Math.ceil(panel.segments.length / 4);
	return panelHeaderHeight(panel, false) + legendRows * 24 + 10 + refH + panel.rows.length * rowH + 8;
}

export function renderBreakdownPanel(panel: BreakdownPanel, width: number, pal: Palette): ReactNode {
	const segments = normalizeSegments(panel.segments);
	const totals = panel.rows.map((r) => r.values.reduce((a, b) => a + Math.max(0, b), 0));
	const decimals = inferDecimals(totals, panel.decimals);
	const refs = normalizeRefs(panel.reference);
	const top = panel.normalize ? 100 : Math.max(panel.max ?? 0, ...totals, ...refs.map((r) => r.value), 1);

	const rowDeltas = panel.rows.map((r, ri) => {
		if (r.delta !== undefined) return { text: r.delta, improved: true };
		if (ri > 0 && panel.better && !panel.normalize) {
			return computeDelta(totals[0], totals[ri], panel.better, panel.deltaMode ?? 'auto', panel.unit, decimals);
		}
		return null;
	});
	const hasDelta = rowDeltas.some((d) => d !== null);
	const deltaW = hasDelta ? Math.max(64, ...rowDeltas.map((d) => (d ? monoPx(d.text, 14) + 14 : 0))) : 0;

	const totalLabels = panel.rows.map((r, i) => r.totalLabel ?? (panel.normalize ? '100%' : fmtVal(totals[i], decimals, panel.unit)));
	const valW = Math.max(60, ...totalLabels.map((l) => monoPx(l, 13) + 14));
	const autoNameW = Math.min(240, Math.max(96, ...panel.rows.map((r) => Math.max(monoPx(r.name, 14), monoPx(r.note ?? '', 11)) + 16)));
	const nameW = panel.nameWidth ?? autoNameW;
	const gap = 14;
	const trackTotal = Math.max(140, width - nameW - gap - (hasDelta ? deltaW + 12 : 0));
	const maxBarPx = even(Math.max(60, trackTotal - valW - 10));
	const barH = 26;
	const hasNote = panel.rows.some((r) => Boolean(r.note));
	const rowH = hasNote ? 54 : 46;
	const areaH = panel.rows.length * rowH;

	return (
		<div style={{ display: 'flex', flexDirection: 'column', width }}>
			<PanelHeader title={panel.title} subtitle={panel.subtitle} width={width} pal={pal} />

			<div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, rowGap: 8, marginBottom: 12 }}>
				{segments.map((seg) => (
					<div key={seg.name} style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
						<Img src={swatchUrl(seg.pattern, pal, 14)} width={14} height={14} />
						<span style={{ fontFamily: 'DM Mono', fontSize: 12, lineHeight: 1, color: pal.deep, whiteSpace: 'nowrap' }}>{seg.name}</span>
					</div>
				))}
			</div>

			{refs.length > 0 && (
				<div style={{ display: 'flex', position: 'relative', width, height: 22, marginBottom: 2 }}>
					{refs.map((ref, idx) => {
						const rx = nameW + gap + 2 + Math.round((ref.value / top) * maxBarPx);
						const text = ref.label ?? fmtVal(ref.value, decimals, panel.unit);
						const lw = monoPx(text, 11) + 8;
						const clampedX = Math.max(nameW + gap, Math.min(width - lw, rx - Math.round(lw / 2)));
						return (
							<div key={idx} style={{ position: 'absolute', left: clampedX, top: 2, display: 'flex', fontFamily: 'DM Mono', fontSize: 11, lineHeight: 1, color: pal.soft, whiteSpace: 'nowrap' }}>
								{text}
							</div>
						);
					})}
				</div>
			)}

			<div style={{ display: 'flex', flexDirection: 'column', position: 'relative', width }}>
				{refs.map((ref, idx) => {
					const rx = nameW + gap + 2 + Math.round((ref.value / top) * maxBarPx);
					return (
						<div key={`bref-${idx}`} style={{ position: 'absolute', left: rx, top: 0, display: 'flex' }}>
							<Img src={vRuleUrl(areaH, pal)} width={2} height={even(areaH)} />
						</div>
					);
				})}

				{panel.rows.map((r, ri) => {
					const rowTotal = totals[ri] || 1;
					const totalPx = even(panel.normalize ? maxBarPx : Math.max(8, (totals[ri] / top) * maxBarPx));
					const cols = totalPx / 2;
					const rowsPx = barH / 2;
					const bits = new Uint8Array(cols * rowsPx);
					const segRects: { x0: number; w: number; val: number; pattern: Pattern }[] = [];

					let cursor = 0;
					r.values.forEach((v, si) => {
						if (v <= 0) return;
						const isLast = si === r.values.length - 1 || r.values.slice(si + 1).every((x) => x <= 0);
						const segCols = isLast ? Math.max(1, cols - cursor) : Math.max(1, Math.round((v / rowTotal) * cols));
						const end = Math.min(cols, cursor + segCols);
						const drawW = Math.max(1, end - cursor - (isLast ? 0 : 1));
						const pat = segments[si]?.pattern ?? 'dither38';
						for (let y = 0; y < rowsPx; y++) {
							for (let dx = 0; dx < drawW; dx++) bits[y * cols + (cursor + dx)] = fillCell(pat, dx, y, drawW, rowsPx);
						}
						segRects.push({ x0: cursor * 2, w: drawW * 2, val: v, pattern: pat });
						cursor = end;
					});

					const barSrc = pngUrl(bitsToPNG(bits, cols, rowsPx, 2, pal.ink, pal.paper));
					const delta = rowDeltas[ri];

					return (
						<div key={`${r.name}-${ri}`} style={{ display: 'flex', alignItems: 'center', height: rowH, width }}>
							<div style={{ display: 'flex', flexDirection: 'column', width: nameW, paddingRight: 10, justifyContent: 'center' }}>
								<span style={{ fontFamily: r.strong ? 'Bricolage' : 'DM Mono', fontWeight: r.strong ? 800 : 400, fontSize: r.strong ? 15 : 13, lineHeight: 1.15, color: r.strong ? pal.ink : pal.deep }}>
									{r.name}
								</span>
								{r.note && (
									<span style={{ fontFamily: 'DM Mono', fontSize: 11, lineHeight: 1.2, color: pal.soft, marginTop: 2 }}>
										{r.note}
									</span>
								)}
							</div>
							<div style={{ display: 'flex', alignItems: 'center', width: trackTotal, height: rowH, borderLeft: `2px solid ${pal.ink}`, gap: 10 }}>
								<div style={{ display: 'flex', position: 'relative', width: totalPx, height: barH }}>
									<Img src={barSrc} width={totalPx} height={barH} style={{ position: 'absolute', left: 0, top: 0 }} />
									{segRects.map((sr, si) => {
										const text = panel.normalize ? `${Math.round((sr.val / rowTotal) * 100)}%` : fmtNum(sr.val, decimals);
										const tw = monoPx(text, 11) + 10;
										if (sr.w < tw + 6) return null;
										const onSolid = sr.pattern === 'solid';
										return (
											<div
												key={si}
												style={{
													position: 'absolute',
													left: sr.x0 + Math.round((sr.w - tw) / 2),
													top: Math.round((barH - 16) / 2),
													width: tw,
													height: 16,
													display: 'flex',
													alignItems: 'center',
													justifyContent: 'center',
													background: onSolid ? pal.ink : pal.paper,
													color: onSolid ? pal.paper : pal.ink,
													fontFamily: 'DM Mono',
													fontSize: 11,
													lineHeight: 1,
												}}
											>
												{text}
											</div>
										);
									})}
								</div>
								<span style={{ fontFamily: 'DM Mono', fontSize: 13, lineHeight: 1, color: r.strong ? pal.ink : pal.deep, background: pal.paper, padding: '2px 4px', whiteSpace: 'nowrap' }}>
									{totalLabels[ri]}
								</span>
							</div>
							{hasDelta && (
								<div style={{ display: 'flex', justifyContent: 'flex-end', width: deltaW + 12, paddingLeft: 12 }}>
									{delta && (
										<span
											style={{
												fontFamily: delta.improved ? 'Bricolage' : 'DM Mono',
												fontWeight: delta.improved ? 800 : 400,
												fontSize: delta.improved ? 16 : 13,
												lineHeight: 1,
												color: delta.improved ? pal.ink : pal.soft,
												whiteSpace: 'nowrap',
											}}
										>
											{delta.text}
										</span>
									)}
								</div>
							)}
						</div>
					);
				})}
			</div>
		</div>
	);
}

// ---- 6. Range / Percentile / Spread whisker panel ----

export function estimateRangeHeight(panel: RangePanel, compact = false): number {
	const hasNote = panel.rows.some((r) => Boolean(r.note));
	const rowH = hasNote ? 48 : 40;
	const refH = normalizeRefs(panel.reference).some((r) => Boolean(r.label)) || panel.rows.some((r) => r.p95 !== undefined) ? 22 : 0;
	const xLabelH = panel.xLabel ? 20 : 0;
	return panelHeaderHeight(panel, true, compact) + refH + panel.rows.length * rowH + 34 + xLabelH + 4;
}

export function renderRangePanel(panel: RangePanel, width: number, pal: Palette): ReactNode {
	const plotW = even(width);
	const allVals = panel.rows.flatMap((r) => [r.min, r.p50 ?? r.median ?? r.min, r.q1 ?? r.min, r.q3 ?? r.max, r.p95 ?? r.max, r.max]);
	const refs = normalizeRefs(panel.reference);
	const decimals = inferDecimals(allVals, panel.decimals);

	const xAuto = niceTicks(panel.min ?? Math.min(0, ...allVals), panel.max ?? Math.max(...allVals, ...refs.map((r) => r.value), 1) * 1.05, 5);
	const xTicks = panel.xTicks ?? xAuto.ticks;
	const xMin = panel.min ?? Math.min(xAuto.min, ...xTicks);
	const xMax = panel.max ?? Math.max(xAuto.max, ...xTicks);

	const valSummaries = panel.rows.map((r) => {
		if (r.label) return r.label;
		const med = r.p50 ?? r.median ?? (r.min + r.max) / 2;
		if (r.p95 !== undefined) return `${fmtNum(med, decimals)} / ${fmtNum(r.p95, decimals)} / ${fmtVal(r.max, decimals, panel.unit)}`;
		return `${fmtNum(r.min, decimals)}-${fmtNum(r.max, decimals)} (med ${fmtVal(med, decimals, panel.unit)})`;
	});

	const hasNote = panel.rows.some((r) => Boolean(r.note));
	const hasDelta = panel.rows.some((r) => Boolean(r.delta));
	const rowH = hasNote ? 48 : 40;
	const deltaW = hasDelta ? Math.max(58, ...panel.rows.map((r) => monoPx(r.delta ?? '', 14) + 12)) : 0;
	const valW = Math.max(100, ...valSummaries.map((s) => monoPx(s, 12) + 14));
	const autoNameW = Math.min(220, Math.max(92, ...panel.rows.map((r) => Math.max(monoPx(r.name, 14), monoPx(r.note ?? '', 11)) + 16)));
	const nameW = panel.nameWidth ?? autoNameW;

	const trackW = even(Math.max(140, plotW - nameW - valW - (hasDelta ? deltaW + 10 : 0) - 16));
	const trackH = even(panel.rows.length * rowH + 8);
	const cols = trackW / 2;
	const rows = trackH / 2;
	const X = (v: number) => 2 + ((v - xMin) / (xMax - xMin || 1)) * (cols - 4);

	const bits = new Uint8Array(cols * rows);
	const setBit = (x: number, y: number, on = 1) => {
		if (x >= 0 && y >= 0 && x < cols && y < rows) bits[y * cols + x] = on;
	};

	for (const v of xTicks) {
		const cx = Math.round(X(v));
		for (let y = 0; y < rows - 2; y += 3) setBit(cx, y, 1);
	}
	for (const ref of refs) {
		const cx = Math.round(X(ref.value));
		for (let y = 0; y < rows - 1; y++) if (y % 4 < 2) setBit(cx, y, 1);
	}

	panel.rows.forEach((r, ri) => {
		const midY = Math.round((ri * rowH + rowH / 2) / 2);
		const xMinC = Math.round(X(r.min));
		const xMaxC = Math.round(X(r.max));
		const med = r.p50 ?? r.median ?? (r.min + r.max) / 2;
		const xMedC = Math.round(X(med));
		const bandLo = Math.round(X(r.q1 ?? (r.p95 !== undefined ? med : r.min)));
		const bandHi = Math.round(X(r.q3 ?? r.p95 ?? r.max));

		for (let x = xMinC; x <= xMaxC; x++) setBit(x, midY, 1);
		for (let dy = -3; dy <= 3; dy++) {
			setBit(xMinC, midY + dy, 1);
			setBit(xMaxC, midY + dy, 1);
		}

		const bw = Math.max(1, bandHi - bandLo);
		const bh = 9;
		const bTop = midY - 4;
		const pat: Pattern = r.strong ? 'dither62' : 'dither38';
		for (let dy = 0; dy < bh; dy++) {
			for (let dx = 0; dx < bw; dx++) {
				const edge = dy === 0 || dy === bh - 1 || dx === 0 || dx === bw - 1;
				setBit(bandLo + dx, bTop + dy, edge ? 1 : fillCell(pat, dx, dy, bw, bh));
			}
		}

		for (let dy = -5; dy <= 5; dy++) {
			setBit(xMedC - 1, midY + dy, 1);
			setBit(xMedC, midY + dy, 1);
			if (r.strong) setBit(xMedC + 1, midY + dy, 1);
		}
	});

	const baseRow = rows - 2;
	for (let x = 0; x < cols; x++) setBit(x, baseRow, 1);
	for (const v of xTicks) setBit(Math.round(X(v)), baseRow + 1, 1);

	const trackSrc = pngUrl(bitsToPNG(bits, cols, rows, 2, pal.ink, pal.paper));
	const legendItems = [
		{ name: panel.legend?.median ?? 'median / p50', pattern: 'solid' as Pattern },
		{ name: panel.legend?.band ?? (panel.rows.some((r) => r.p95 !== undefined) ? 'p50-p95' : 'spread'), pattern: 'dither38' as Pattern },
	];

	const hasP95 = panel.rows.some((r) => r.p95 !== undefined);
	const showTopRow = refs.some((r) => Boolean(r.label)) || hasP95;

	return (
		<div style={{ display: 'flex', flexDirection: 'column', width: plotW }}>
			<PanelHeader title={panel.title} subtitle={panel.subtitle} legend={legendItems} width={plotW} pal={pal} />
			{showTopRow && (
				<div style={{ display: 'flex', position: 'relative', width: plotW, height: 20, marginBottom: 2 }}>
					{refs.map((ref, idx) =>
						ref.label ? (
							<div
								key={`rrl-${idx}`}
								style={{
									position: 'absolute',
									left: Math.max(nameW, nameW + Math.round(X(ref.value) * 2) - Math.round((monoPx(ref.label, 11) + 8) / 2)),
									top: 2,
									display: 'flex',
									fontFamily: 'DM Mono',
									fontSize: 11,
									lineHeight: 1,
									color: pal.soft,
									whiteSpace: 'nowrap',
								}}
							>
								{ref.label}
							</div>
						) : null,
					)}
					{hasP95 && (
						<div
							style={{
								position: 'absolute',
								right: hasDelta ? deltaW + 10 : 0,
								top: 2,
								display: 'flex',
								fontFamily: 'DM Mono',
								fontSize: 11,
								lineHeight: 1,
								color: pal.soft,
								whiteSpace: 'nowrap',
							}}
						>
							p50 / p95 / max
						</div>
					)}
				</div>
			)}
			<div style={{ display: 'flex', position: 'relative', width: plotW, height: trackH + 26 }}>
				{panel.rows.map((r, ri) => (
					<div
						key={`rn-${ri}`}
						style={{
							position: 'absolute',
							left: 0,
							top: ri * rowH,
							width: nameW,
							height: rowH,
							display: 'flex',
							flexDirection: 'column',
							justifyContent: 'center',
							paddingRight: 10,
						}}
					>
						<span style={{ fontFamily: r.strong ? 'Bricolage' : 'DM Mono', fontWeight: r.strong ? 800 : 400, fontSize: r.strong ? 15 : 13, lineHeight: 1.15, color: r.strong ? pal.ink : pal.deep }}>
							{r.name}
						</span>
						{r.note && (
							<span style={{ fontFamily: 'DM Mono', fontSize: 11, lineHeight: 1.2, color: pal.soft, marginTop: 2 }}>
								{r.note}
							</span>
						)}
					</div>
				))}

				<Img src={trackSrc} width={trackW} height={trackH} style={{ position: 'absolute', left: nameW, top: 0 }} />

				{panel.rows.map((r, ri) => (
					<div
						key={`rv-${ri}`}
						style={{
							position: 'absolute',
							left: nameW + trackW + 12,
							top: ri * rowH,
							width: valW,
							height: rowH,
							display: 'flex',
							alignItems: 'center',
							justifyContent: 'flex-end',
							fontFamily: 'DM Mono',
							fontSize: 12,
							lineHeight: 1,
							color: r.strong ? pal.ink : pal.deep,
							whiteSpace: 'nowrap',
						}}
					>
						{valSummaries[ri]}
					</div>
				))}

				{hasDelta &&
					panel.rows.map((r, ri) =>
						r.delta ? (
							<div
								key={`rd-${ri}`}
								style={{
									position: 'absolute',
									right: 0,
									top: ri * rowH,
									width: deltaW,
									height: rowH,
									display: 'flex',
									alignItems: 'center',
									justifyContent: 'flex-end',
									fontFamily: 'Bricolage',
									fontWeight: 800,
									fontSize: 15,
									lineHeight: 1,
									color: pal.ink,
									whiteSpace: 'nowrap',
								}}
							>
								{r.delta}
							</div>
						) : null,
					)}

				{xTicks.map((v, i) => {
					const label = i === xTicks.length - 1 && panel.unit ? fmtVal(v, decimals, panel.unit) : fmtNum(v, decimals);
					const lw = Math.max(40, monoPx(label, 11) + 8);
					const cx = nameW + Math.round(X(v) * 2);
					const left = Math.max(nameW - 8, Math.min(nameW + trackW - lw + 12, cx - Math.round(lw / 2)));
					return (
						<div
							key={`rx-${v}-${i}`}
							style={{
								position: 'absolute',
								left,
								width: lw,
								top: trackH + 6,
								display: 'flex',
								justifyContent: 'center',
								fontFamily: 'DM Mono',
								fontSize: 11,
								lineHeight: 1,
								color: pal.deep,
								whiteSpace: 'nowrap',
							}}
						>
							{label}
						</div>
					);
				})}
			</div>
			{panel.xLabel && (
				<div style={{ display: 'flex', justifyContent: 'center', width: plotW, paddingLeft: nameW, paddingRight: valW, marginTop: 2 }}>
					<span style={{ fontFamily: 'DM Mono', fontSize: 11, lineHeight: 1, color: pal.soft }}>{panel.xLabel}</span>
				</div>
			)}
		</div>
	);
}
