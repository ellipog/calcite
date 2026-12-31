'use client';

// Every tick as a bar, drawn in dots like the house charts: the phases stacked in fill order, solid
// at the baseline and thinning upwards, a solid cap on each bar and a whisker to the slowest tick
// a bar stands for. The budget is a solid line with paper either side, so it reads across any bar.
// Ticks over budget get a block in the lane above, autosaves an open box. Drag across to zoom: the
// span inverts while you drag, as selected text does.

import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocale } from '@/components/locale-provider';
import { t as tpl } from '@/lib/i18n/client-en';
import { profileCharts, profilePhases } from '@/lib/i18n/profile-charts';
import { threshold } from '@/lib/dither/bayer';
import { surface } from '@/lib/dither/canvas';
import { FLAG_AUTOSAVE, FLAG_JOURNAL, FLAG_SPIKE, TICK_PHASE_IDS, type PhaseId, type ProfileTick } from '@/lib/profile-types';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/cn';
import { FILL_TONE, Flag, FloatTip, niceStep, Swatch, TipRow, type Fill, type Fills } from './parts';

const PHASE_INDEX = Object.fromEntries(TICK_PHASE_IDS.map((id, i) => [id, i])) as Record<PhaseId, number>;
const FILLS: Fill[] = [0, 1, 2, 3];

// The plot's margins in CSS pixels: the y labels, the two marker lanes on top, the x labels below.
const H = 264, ML = 58, MR = 2, MT = 34, MB = 26;
const LANE_SPIKE = 6, LANE_SAVE = 18, LANE_H = 7;

interface Bin {
	startIdx: number;
	endIdx: number;
	firstTick: number;
	lastTick: number;
	count: number;
	maxNs: number;
	avgNs: number;
	flags: number;
	avgPhases: number[];
}

function buildBins(ticks: ProfileTick[], start: number, end: number, maxCols: number): Bin[] {
	const count = end - start;
	if (count <= 0) return [];
	const step = Math.max(1, Math.ceil(count / Math.max(1, maxCols)));
	const bins: Bin[] = [];
	for (let i = start; i < end; i += step) {
		const j = Math.min(end, i + step), n = j - i;
		const avgPhases = new Array<number>(TICK_PHASE_IDS.length).fill(0);
		let sumNs = 0, maxNs = 0, flags = 0;
		for (let k = i; k < j; k++) {
			const tk = ticks[k];
			sumNs += tk.ns;
			if (tk.ns > maxNs) maxNs = tk.ns;
			flags |= tk.flags;
			for (let p = 0; p < avgPhases.length; p++) avgPhases[p] += tk.p[p] ?? 0;
		}
		for (let p = 0; p < avgPhases.length; p++) avgPhases[p] /= n;
		bins.push({ startIdx: i, endIdx: j, firstTick: ticks[i].t, lastTick: ticks[j - 1].t, count: n, maxNs, avgNs: sumNs / n, flags, avgPhases });
	}
	return bins;
}

/** A bin's average milliseconds in each fill group, solid first. */
function groupMs(b: Bin, fills: Fills) {
	const g = [0, 0, 0, 0];
	TICK_PHASE_IDS.forEach((id, i) => (g[fills[id]] += (b.avgPhases[i] ?? 0) / 1e6));
	return g;
}

export function TickTimeline({
	ticks,
	tickRate,
	fills,
	focusTick,
	onClearFocus,
}: {
	ticks: ProfileTick[];
	tickRate: number;
	fills: Fills;
	focusTick: number | null;
	onClearFocus?: () => void;
}) {
	const { locale } = useLocale();
	const { label, number, percent, axis, milli } = profileCharts(locale);
	const phases = profilePhases(locale);
	const budgetMs = 1000 / Math.max(1, tickRate || 20);
	const [range, setRange] = useState<[number, number] | null>(null);
	const [drag, setDrag] = useState<{ start: number; cur: number } | null>(null);
	const [hover, setHover] = useState<{ i: number; x: number; y: number } | null>(null);
	const [solo, setSolo] = useState<PhaseId | null>(null);
	const [width, setWidth] = useState(0);
	const box = useRef<HTMLDivElement>(null);
	const cv = useRef<HTMLCanvasElement>(null);

	useEffect(() => {
		const el = box.current;
		if (!el) return;
		const ro = new ResizeObserver(() => setWidth(Math.round(el.getBoundingClientRect().width)));
		ro.observe(el);
		return () => ro.disconnect();
	}, []);

	// A spike picked elsewhere on the page shows with 25 ticks either side.
	const [startIdx, endIdx] = useMemo<[number, number]>(() => {
		if (range) return [Math.max(0, range[0]), Math.min(ticks.length, range[1])];
		if (focusTick !== null) {
			const idx = ticks.findIndex((t) => t.t === focusTick);
			if (idx >= 0) return [Math.max(0, idx - 25), Math.min(ticks.length, idx + 26)];
		}
		return [0, ticks.length];
	}, [range, focusTick, ticks]);
	const zoomed = startIdx > 0 || endIdx < ticks.length;

	const plotW = Math.max(120, (width || 960) - ML - MR);
	const bins = useMemo(() => buildBins(ticks, startIdx, endIdx, Math.floor(plotW / 6)), [ticks, startIdx, endIdx, plotW]);
	const binW = plotW / Math.max(1, bins.length);

	const stats = useMemo(() => {
		if (endIdx <= startIdx) return null;
		const slice = ticks.slice(startIdx, endIdx);
		const sorted = slice.map((t) => t.ns).sort((a, b) => a - b);
		const sum = sorted.reduce((a, b) => a + b, 0);
		const phaseSums = new Array<number>(TICK_PHASE_IDS.length).fill(0);
		for (const tk of slice) for (let p = 0; p < phaseSums.length; p++) phaseSums[p] += tk.p[p] ?? 0;
		return {
			count: slice.length,
			meanMs: sum / slice.length / 1e6,
			p95Ms: sorted[Math.floor((sorted.length - 1) * 0.95)] / 1e6,
			maxMs: sorted[sorted.length - 1] / 1e6,
			over: slice.filter((t) => t.ns / 1e6 >= budgetMs).length,
			totalNs: sum,
			phaseSums,
		};
	}, [ticks, startIdx, endIdx, budgetMs]);

	const { yMax, yTicks } = useMemo(() => {
		let peak = 0;
		for (const b of bins) peak = Math.max(peak, solo ? (b.avgPhases[PHASE_INDEX[solo]] ?? 0) / 1e6 : b.maxNs / 1e6);
		const top = solo ? Math.max(peak * 1.15, 0.01) : Math.max(budgetMs * 1.2, peak * 1.04);
		const step = niceStep(top / 4);
		const max = Math.ceil(top / step) * step;
		const list: number[] = [];
		for (let v = 0; v <= max + step / 2; v += step) list.push(+v.toFixed(6));
		return { yMax: max, yTicks: list };
	}, [bins, solo, budgetMs]);

	const plotH = H - MT - MB;
	const yOf = (v: number) => MT + plotH - (Math.min(v, yMax) / yMax) * plotH;

	// The drawing, in cells of 2 CSS pixels.
	useEffect(() => {
		const canvas = cv.current;
		if (!canvas || width === 0 || bins.length === 0) return;
		const S = surface(canvas, 2);
		const { cols, rows } = S, dot = S.w / cols;
		const L = Math.round(ML / dot), R = cols - 1 - Math.round(MR / dot), T = Math.round(MT / dot), B = rows - Math.round(MB / dot);
		const bits = new Uint8Array(cols * rows);
		const on = (x: number, y: number) => {
			if (x >= 0 && y >= 0 && x < cols && y < rows) bits[y * cols + x] = 1;
		};
		const off = (x: number, y: number) => {
			if (x >= 0 && y >= 0 && x < cols && y < rows) bits[y * cols + x] = 0;
		};
		const Y = (v: number) => Math.round(B - (Math.min(v, yMax) / yMax) * (B - T));
		const bw = (R - L + 1) / bins.length;
		const gap = bw >= 3 ? 1 : 0;

		for (const v of yTicks) if (v > 0) for (let x = L; x <= R; x += 4) on(x, Y(v));

		bins.forEach((b, i) => {
			const x0 = L + Math.floor(i * bw), x1 = Math.max(x0, L + Math.floor((i + 1) * bw) - 1 - gap);
			const fill = (y0: number, y1: number, tone: number) => {
				for (let y = Math.max(T, y0); y < y1; y++) for (let x = x0; x <= x1; x++) if (tone >= 1 || tone > threshold(x, y, 8)) on(x, y);
			};
			if (focusTick !== null && b.firstTick <= focusTick && b.lastTick >= focusTick) fill(T, B, 0.125);
			let top: number;
			if (solo) {
				top = Y((b.avgPhases[PHASE_INDEX[solo]] ?? 0) / 1e6);
				fill(top, B, 1);
			} else {
				const g = groupMs(b, fills);
				let acc = 0;
				for (const f of FILLS) {
					if (g[f] <= 0) continue;
					fill(Y(acc + g[f]), Y(acc), FILL_TONE[f]);
					acc += g[f];
				}
				top = Y(acc);
				for (let x = x0; x <= x1; x++) on(x, top);
				const peak = Y(b.maxNs / 1e6);
				if (b.count > 1 && top - peak >= 3) {
					const xm = Math.round((x0 + x1) / 2);
					for (let y = peak; y < top; y++) on(xm, y);
					on(xm - 1, peak);
					on(xm + 1, peak);
				}
			}
			const lane = (px: number, solid: boolean) => {
				const y0 = Math.round(px / dot), y1 = y0 + Math.round(LANE_H / dot) - 1;
				for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (solid || y === y0 || y === y1 || x === x0 || x === x1) on(x, y);
			};
			if (b.maxNs / 1e6 >= budgetMs || (b.flags & FLAG_SPIKE) !== 0) lane(LANE_SPIKE, true);
			if ((b.flags & FLAG_AUTOSAVE) !== 0) lane(LANE_SAVE, false);
		});

		for (let x = L; x <= R; x++) on(x, B);
		if (!solo && budgetMs <= yMax) {
			const y = Y(budgetMs);
			for (let x = L; x <= R; x++) {
				off(x, y - 1);
				on(x, y);
				off(x, y + 1);
			}
		}
		if (drag) {
			const a = Math.min(drag.start, drag.cur), z = Math.max(drag.start, drag.cur);
			const xa = L + Math.floor(a * bw), xz = Math.min(R, L + Math.floor((z + 1) * bw) - 1);
			for (let y = T; y < B; y++) for (let x = xa; x <= xz; x++) bits[y * cols + x] ^= 1;
		}
		S.bits(bits);
		S.flush();
	}, [bins, yMax, yTicks, fills, solo, drag, focusTick, width, budgetMs]);

	const binAt = (clientX: number) => {
		const r = box.current!.getBoundingClientRect();
		return Math.max(0, Math.min(bins.length - 1, Math.floor((clientX - r.left - ML) / binW)));
	};
	const zoomTo = (lo: number, hi: number) => {
		setRange([lo, hi]);
		setHover(null);
		onClearFocus?.();
	};
	const zoomAround = (idx: number) => zoomTo(Math.max(0, idx - 25), Math.min(ticks.length, idx + 26));
	const zoomWorst = () => {
		let worst = 0;
		for (let i = 1; i < ticks.length; i++) if (ticks[i].ns > ticks[worst].ns) worst = i;
		zoomAround(worst);
	};
	const resetZoom = () => {
		setRange(null);
		setHover(null);
		onClearFocus?.();
	};

	if (ticks.length === 0) return <p className="rule px-5 py-6 font-mono text-[13px]">{label.emptyTimeline}</p>;

	const hb = hover ? bins[hover.i] : null;
	const hg = hb ? groupMs(hb, fills) : null;
	const hTop = hb ? yOf(solo ? (hb.avgPhases[PHASE_INDEX[solo]] ?? 0) / 1e6 : hg!.reduce((a, b) => a + b, 0)) : 0;
	const nx = Math.max(2, Math.min(8, Math.floor(plotW / 130)));
	const xLabels = bins.length > 0 ? Array.from({ length: nx }, (_, k) => Math.round((k * (bins.length - 1)) / (nx - 1))) : [];
	const shares = TICK_PHASE_IDS.map((id, i) => ({ id, share: stats && stats.totalNs > 0 ? (stats.phaseSums[i] / stats.totalNs) * 100 : 0 }))
		.filter((s) => s.share >= 0.1 || s.id === solo)
		.sort((a, b) => b.share - a.share);

	return (
		<div className="grid gap-3">
			<div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
				{stats && (
					<dl className="flex flex-wrap items-baseline gap-x-6 gap-y-1.5 font-mono text-[13px] leading-none tabular-nums">
						{(
							[
								[label.ticks, `#${number(ticks[startIdx].t)}–${number(ticks[endIdx - 1].t)}`],
								[label.mean, `${number(stats.meanMs, 2)} ${milli}`],
								['p95', `${number(stats.p95Ms, 2)} ${milli}`],
								[label.max, `${number(stats.maxMs, 2)} ${milli}`],
								[label.overBudget, number(stats.over)],
							] as const
						).map(([k, v]) => (
							<div key={k} className="flex items-baseline gap-2">
								<dt className="label">{k}</dt>
								<dd className={cn('text-ink', k === label.overBudget && stats.over > 0 && 'bg-ink px-1 text-paper')}>{v}</dd>
							</div>
						))}
					</dl>
				)}
				<div className="flex flex-wrap items-center gap-2">
					{solo && (
						<Button size="sm" variant="secondary" onClick={() => setSolo(null)}>
							{label.allPhases}
						</Button>
					)}
					<Button size="sm" variant="secondary" onClick={zoomWorst}>
						{label.worstTick}
					</Button>
					{zoomed && (
						<Button size="sm" variant="primary" onClick={resetZoom}>
							{label.resetZoom}
						</Button>
					)}
				</div>
			</div>

			<div
				ref={box}
				tabIndex={0}
				role="img"
				aria-label={tpl(label.timeline, { n: number(stats?.count ?? 0) })}
				className="relative cursor-crosshair touch-none outline-none select-none"
				style={{ height: H }}
				onPointerDown={(e) => {
					if (e.button !== 0) return;
					e.currentTarget.setPointerCapture(e.pointerId);
					const i = binAt(e.clientX);
					setDrag({ start: i, cur: i });
				}}
				onPointerMove={(e) => {
					const i = binAt(e.clientX);
					if (drag) setDrag({ ...drag, cur: i });
					setHover({ i, x: e.clientX, y: e.currentTarget.getBoundingClientRect().top + MT });
				}}
				onPointerUp={() => {
					if (!drag) return;
					const lo = Math.min(drag.start, drag.cur), hi = Math.max(drag.start, drag.cur);
					if (hi > lo && bins[lo] && bins[hi]) zoomTo(bins[lo].startIdx, bins[hi].endIdx);
					setDrag(null);
				}}
				onPointerLeave={() => {
					if (!drag) setHover(null);
				}}
				onPointerCancel={() => setDrag(null)}
				onFocus={() => {
					if (!hover && bins.length) {
						const r = box.current!.getBoundingClientRect();
						const i = bins.length - 1;
						setHover({ i, x: r.left + ML + (i + 0.5) * binW, y: r.top + MT });
					}
				}}
				onBlur={() => setHover(null)}
				onKeyDown={(e) => {
					if (e.key === 'Escape' && zoomed) {
						e.preventDefault();
						resetZoom();
						return;
					}
					if (e.key === 'Enter' && hb && hb.count > 1) {
						e.preventDefault();
						zoomTo(hb.startIdx, hb.endIdx);
						return;
					}
					if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
					e.preventDefault();
					const r = box.current!.getBoundingClientRect();
					const i = Math.max(0, Math.min(bins.length - 1, (hover?.i ?? bins.length - 1) + (e.key === 'ArrowRight' ? 1 : -1)));
					setHover({ i, x: r.left + ML + (i + 0.5) * binW, y: r.top + MT });
				}}
			>
				<canvas ref={cv} className="absolute inset-0 size-full" aria-hidden />
				<span className="pointer-events-none absolute left-0 font-mono text-[10px] leading-none tracking-label uppercase" style={{ top: LANE_SPIKE - 1 }}>
					{label.over}
				</span>
				<span className="pointer-events-none absolute left-0 font-mono text-[10px] leading-none tracking-label uppercase" style={{ top: LANE_SAVE - 1 }}>
					{label.save}
				</span>
				{yTicks.map((v, k) => (
					<span key={v} className="pointer-events-none absolute -translate-y-1/2 pr-2 text-right font-mono text-[11px] leading-none tabular-nums" style={{ right: `calc(100% - ${ML}px)`, top: yOf(v) }}>
						{k === yTicks.length - 1 ? `${axis(v)} ${milli}` : axis(v)}
					</span>
				))}
				{!solo && budgetMs <= yMax && (
					<span
						className="pointer-events-none absolute -translate-y-1/2 bg-ink px-1 py-0.5 font-mono text-[11px] leading-none text-paper tabular-nums"
						style={{ right: `calc(100% - ${ML - 6}px)`, top: yOf(budgetMs) }}
					>
						{number(budgetMs)} {milli}
					</span>
				)}
				{xLabels.map((i, k) => (
					<span
						key={k}
						className={cn('pointer-events-none absolute font-mono text-[11px] leading-none tabular-nums', k === 0 ? '' : k === xLabels.length - 1 ? '-translate-x-full' : '-translate-x-1/2')}
						style={{ left: k === 0 ? ML : k === xLabels.length - 1 ? ML + plotW : ML + (i + 0.5) * binW, top: H - MB + 9 }}
					>
						#{number(k === xLabels.length - 1 ? bins[i].lastTick : bins[i].firstTick)}
					</span>
				))}
				{hb && !drag && (
					<>
						<i className="pointer-events-none absolute w-px bg-ink" style={{ left: ML + (hover!.i + 0.5) * binW, top: MT, height: plotH }} />
						<i className="pointer-events-none absolute -mt-[5px] -ml-[5px] size-2.5 border-2 border-paper bg-ink" style={{ left: ML + (hover!.i + 0.5) * binW, top: hTop }} />
					</>
				)}
			</div>

			{hb && hg && !drag && (
				<FloatTip x={hover!.x} y={hover!.y}>
					<div className="mb-1.5 flex items-baseline justify-between gap-6 whitespace-nowrap">
						<b className="font-medium">{hb.count === 1 ? `${label.tick} #${number(hb.firstTick)}` : `#${number(hb.firstTick)}–${number(hb.lastTick)}`}</b>
						{hb.count > 1 && <span>{tpl(label.tickCount, { n: number(hb.count) })}</span>}
					</div>
					<div className="mb-2 flex items-baseline gap-2 rule-b pb-2 whitespace-nowrap">
						<b className="font-display text-[22px] leading-none font-extrabold tracking-[-0.03em] tabular-nums">{number(hb.maxNs / 1e6, 2)}</b>
						<span>{hb.count > 1 ? label.msSlowest : milli}</span>
						<span className="ml-auto tabular-nums">{tpl(label.ofBudget, { pct: percent((hb.maxNs / 1e6 / budgetMs) * 100, 0) })}</span>
					</div>
					<div className="grid gap-1">
						{TICK_PHASE_IDS.map((id) => ({ id, v: (hb.avgPhases[PHASE_INDEX[id]] ?? 0) / 1e6 }))
							.filter((x) => x.v >= 0.01)
							.sort((a, b) => b.v - a.v)
							.slice(0, 5)
							.map((x) => (
								<TipRow key={x.id} strong={x.id === solo} k={<><Swatch fill={fills[x.id]} />{phases[x.id].label}</>} v={`${number(x.v, 2)} ${milli}`} />
							))}
						{hb.count > 1 && <TipRow k={label.meanOfThese} v={`${number(hb.avgNs / 1e6, 2)} ${milli}`} />}
					</div>
					{(hb.flags & (FLAG_SPIKE | FLAG_AUTOSAVE | FLAG_JOURNAL)) !== 0 && (
						<div className="mt-2 flex gap-1.5">
							{(hb.flags & FLAG_SPIKE) !== 0 && <Flag solid>{label.spike}</Flag>}
							{(hb.flags & FLAG_AUTOSAVE) !== 0 && <Flag solid>{label.autosave}</Flag>}
							{(hb.flags & FLAG_JOURNAL) !== 0 && <Flag>{label.journal}</Flag>}
						</div>
					)}
				</FloatTip>
			)}

			<div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
				<div className="flex flex-wrap items-center gap-1" role="group" aria-label={label.showPhase}>
					{shares.map(({ id, share }) => {
						const on = solo === id;
						return (
							<button
								key={id}
								type="button"
								aria-pressed={on}
								onClick={() => setSolo(on ? null : id)}
								className={cn(
									'inline-flex items-center gap-2 px-2 py-1.5 font-mono text-[12px] leading-none',
									on ? 'bg-ink text-paper' : 'hover:underline hover:decoration-2 hover:underline-offset-4',
								)}
							>
								<Swatch fill={fills[id]} inverse={on} />
								{phases[id].short}
								<span className="tabular-nums">{percent(share)}</span>
							</button>
						);
					})}
				</div>
				<div className="flex items-center gap-4 font-mono text-[11px] leading-none">
					<span className="inline-flex items-center gap-1.5">
						<i className="inline-block h-[7px] w-3 bg-ink" aria-hidden />
						{tpl(label.overMs, { ms: number(budgetMs) })}
					</span>
					<span className="inline-flex items-center gap-1.5">
						<i className="inline-block h-[7px] w-3 border border-ink" aria-hidden />
						{label.autosave}
					</span>
				</div>
			</div>
		</div>
	);
}
