'use client';

import { useMemo, useRef, useState } from 'react';
import {
	FLAG_AUTOSAVE,
	FLAG_JOURNAL,
	FLAG_SPIKE,
	PHASE_META,
	TICK_PHASE_IDS,
	type PhaseId,
	type ProfileTick,
} from '@/lib/profile-types';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/cn';

const RENDER_ORDER: PhaseId[] = [
	'entities',
	'block_entities',
	'chunks',
	'block_ticks',
	'block_events',
	'functions',
	'network',
	'persistence',
	'scheduled',
	'between',
	'other',
];

const PHASE_INDEX: Record<PhaseId, number> = {
	between: 0,
	scheduled: 1,
	functions: 2,
	block_ticks: 3,
	chunks: 4,
	block_events: 5,
	entities: 6,
	block_entities: 7,
	network: 8,
	persistence: 9,
	other: 10,
};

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
	const step = Math.max(1, Math.ceil(count / maxCols));
	const bins: Bin[] = [];
	for (let i = start; i < end; i += step) {
		const j = Math.min(end, i + step);
		const n = j - i;
		const avgPhases = new Array<number>(TICK_PHASE_IDS.length).fill(0);
		let sumNs = 0;
		let maxNs = 0;
		let flags = 0;
		for (let k = i; k < j; k++) {
			const tk = ticks[k];
			sumNs += tk.ns;
			if (tk.ns > maxNs) maxNs = tk.ns;
			flags |= tk.flags;
			for (let p = 0; p < TICK_PHASE_IDS.length; p++) {
				avgPhases[p] += tk.p[p] ?? 0;
			}
		}
		for (let p = 0; p < TICK_PHASE_IDS.length; p++) avgPhases[p] /= n;
		bins.push({
			startIdx: i,
			endIdx: j,
			firstTick: ticks[i].t,
			lastTick: ticks[j - 1].t,
			count: n,
			maxNs,
			avgNs: sumNs / n,
			flags,
			avgPhases,
		});
	}
	return bins;
}

export function TickTimeline({
	ticks,
	tickRate,
	focusTick,
	onClearFocus,
}: {
	ticks: ProfileTick[];
	tickRate: number;
	focusTick: number | null;
	onClearFocus?: () => void;
}) {
	const budgetMs = 1000 / Math.max(1, tickRate || 20);
	const [range, setRange] = useState<[number, number] | null>(null);
	const [drag, setDrag] = useState<{ start: number; cur: number } | null>(null);
	const [hover, setHover] = useState<{ bin: Bin; x: number; y: number } | null>(null);
	const [soloPhase, setSoloPhase] = useState<PhaseId | null>(null);
	const svgRef = useRef<SVGSVGElement | null>(null);

	// Honor external "Jump to tick" from Spikes tab.
	const effectiveRange = useMemo<[number, number]>(() => {
		if (range) return [Math.max(0, range[0]), Math.min(ticks.length, range[1])];
		if (focusTick !== null && ticks.length > 0) {
			const idx = ticks.findIndex((t) => t.t === focusTick);
			if (idx >= 0) {
				const lo = Math.max(0, idx - 25);
				const hi = Math.min(ticks.length, idx + 26);
				return [lo, hi];
			}
		}
		return [0, ticks.length];
	}, [range, focusTick, ticks]);

	const [startIdx, endIdx] = effectiveRange;
	const isZoomed = startIdx > 0 || endIdx < ticks.length;

	const bins = useMemo(() => buildBins(ticks, startIdx, endIdx, 240), [ticks, startIdx, endIdx]);

	const windowStats = useMemo(() => {
		if (endIdx <= startIdx) return null;
		const slice = ticks.slice(startIdx, endIdx);
		const sorted = slice.map((t) => t.ns).sort((a, b) => a - b);
		const sum = sorted.reduce((a, b) => a + b, 0);
		const p95 = sorted[Math.floor((sorted.length - 1) * 0.95)];
		const max = sorted[sorted.length - 1];
		const spikes = slice.filter((t) => t.ns / 1e6 >= budgetMs).length;
		const phaseSums = new Array<number>(TICK_PHASE_IDS.length).fill(0);
		for (const tk of slice) {
			for (let p = 0; p < TICK_PHASE_IDS.length; p++) phaseSums[p] += tk.p[p] ?? 0;
		}
		return {
			count: slice.length,
			meanMs: sum / slice.length / 1e6,
			p95Ms: p95 / 1e6,
			maxMs: max / 1e6,
			spikes,
			totalNs: sum,
			phaseSums,
		};
	}, [ticks, startIdx, endIdx, budgetMs]);

	const maxMs = useMemo(() => {
		let m = budgetMs * 1.15;
		for (const b of bins) {
			const val = soloPhase ? (b.avgPhases[PHASE_INDEX[soloPhase]] ?? 0) / 1e6 : b.maxNs / 1e6;
			if (val > m) m = val;
		}
		return Math.ceil((m * 1.1) / 5) * 5;
	}, [bins, budgetMs, soloPhase]);

	const W = 1280;
	const H = 220;
	const ML = 48;
	const MR = 14;
	const MT = 18;
	const MB = 26;
	const plotW = W - ML - MR;
	const plotH = H - MT - MB;

	const yOf = (ms: number) => MT + plotH - Math.min(1, Math.max(0, ms / maxMs)) * plotH;

	const binFromClientX = (clientX: number): number => {
		const svg = svgRef.current;
		if (!svg || bins.length === 0) return 0;
		const rect = svg.getBoundingClientRect();
		const relX = ((clientX - rect.left) / rect.width) * W - ML;
		const frac = Math.min(1, Math.max(0, relX / plotW));
		return Math.min(bins.length - 1, Math.floor(frac * bins.length));
	};

	const resetZoom = () => {
		setRange(null);
		onClearFocus?.();
	};

	const zoomWorst = () => {
		if (ticks.length === 0) return;
		let worst = 0;
		for (let i = 1; i < ticks.length; i++) {
			if (ticks[i].ns > ticks[worst].ns) worst = i;
		}
		const lo = Math.max(0, worst - 25);
		const hi = Math.min(ticks.length, worst + 26);
		setRange([lo, hi]);
		onClearFocus?.();
	};

	if (ticks.length === 0) {
		return <div className="rule p-5 font-mono text-xs text-soft">No per-tick timeline recorded in this profile.</div>;
	}

	const yTicks = [0, Math.round(maxMs / 3), Math.round((maxMs * 2) / 3), maxMs];
	const barW = plotW / Math.max(1, bins.length);

	return (
		<div className="grid gap-4">
			<div className="flex flex-wrap items-center justify-between gap-3">
				<div className="flex flex-wrap items-center gap-x-5 gap-y-1 font-mono text-xs tabular-nums">
					{windowStats && (
						<>
							<span>
								<span className="text-soft">Window: </span>
								<b className="font-medium text-ink">
									#{ticks[startIdx].t}..#{ticks[endIdx - 1].t}
								</b>{' '}
								<span className="text-soft">({windowStats.count} ticks)</span>
							</span>
							<span>
								<span className="text-soft">Mean </span>
								<b className="font-medium text-ink">{windowStats.meanMs.toFixed(2)} ms</b>
							</span>
							<span>
								<span className="text-soft">p95 </span>
								<b className="font-medium text-ink">{windowStats.p95Ms.toFixed(2)} ms</b>
							</span>
							<span>
								<span className="text-soft">Max </span>
								<b className={cn('font-medium', windowStats.maxMs >= budgetMs ? 'text-[#9c2c2c]' : 'text-ink')}>
									{windowStats.maxMs.toFixed(2)} ms
								</b>
							</span>
						</>
					)}
				</div>
				<div className="flex flex-wrap items-center gap-2">
					<Button size="sm" variant="secondary" onClick={zoomWorst}>
						Jump to worst tick
					</Button>
					{soloPhase && (
						<Button size="sm" variant="secondary" onClick={() => setSoloPhase(null)}>
							Show all phases
						</Button>
					)}
					{isZoomed && (
						<Button size="sm" variant="primary" onClick={resetZoom}>
							Reset zoom
						</Button>
					)}
				</div>
			</div>

			<div className="relative rule bg-paper p-2 select-none">
				<svg
					ref={svgRef}
					viewBox={`0 0 ${W} ${H}`}
					className="block h-[220px] w-full cursor-crosshair"
					role="img"
					aria-label="Per-tick execution timeline"
					onMouseDown={(e) => {
						const idx = binFromClientX(e.clientX);
						setDrag({ start: idx, cur: idx });
					}}
					onMouseMove={(e) => {
						const idx = binFromClientX(e.clientX);
						if (drag) {
							setDrag({ ...drag, cur: idx });
						}
						const b = bins[idx];
						if (b) {
							setHover({ bin: b, x: e.clientX, y: e.clientY });
						}
					}}
					onMouseUp={() => {
						if (drag) {
							const loBin = Math.min(drag.start, drag.cur);
							const hiBin = Math.max(drag.start, drag.cur);
							if (hiBin - loBin >= 1 && bins[loBin] && bins[hiBin]) {
								setRange([bins[loBin].startIdx, bins[hiBin].endIdx]);
								onClearFocus?.();
							}
							setDrag(null);
						}
					}}
					onMouseLeave={() => {
						setDrag(null);
						setHover(null);
					}}
				>
					{/* Horizontal gridlines */}
					{yTicks.map((v) => {
						const y = yOf(v);
						return (
							<g key={v}>
								<line x1={ML} x2={W - MR} y1={y} y2={y} stroke="#1838d0" strokeOpacity={v === 0 ? 0.5 : 0.14} strokeDasharray={v === 0 ? undefined : '2 3'} />
								<text x={ML - 6} y={y + 3} textAnchor="end" fontSize="10" fill="#4a5689" fontFamily="var(--font-dm-mono), monospace">
									{v}ms
								</text>
							</g>
						);
					})}

					{/* Stacked tick bars */}
					{bins.map((b, i) => {
						const x = ML + i * barW;
						const w = Math.max(1, barW - (bins.length > 100 ? 0.4 : 1.2));
						const isFocus = focusTick !== null && b.firstTick <= focusTick && b.lastTick >= focusTick;

						if (soloPhase) {
							const ms = (b.avgPhases[PHASE_INDEX[soloPhase]] ?? 0) / 1e6;
							const y = yOf(ms);
							const h = Math.max(ms > 0 ? 1 : 0, MT + plotH - y);
							return <rect key={i} x={x} y={y} width={w} height={h} fill={PHASE_META[soloPhase].color} />;
						}

						let accMs = 0;
						const rects: React.ReactNode[] = [];
						for (const pid of RENDER_ORDER) {
							const pMs = (b.avgPhases[PHASE_INDEX[pid]] ?? 0) / 1e6;
							if (pMs <= 0) continue;
							const yTop = yOf(accMs + pMs);
							const yBot = yOf(accMs);
							const h = Math.max(0.5, yBot - yTop);
							accMs += pMs;
							rects.push(<rect key={pid} x={x} y={yTop} width={w} height={h} fill={PHASE_META[pid].color} />);
						}
						// When binned, draw a faint peak tick mark if maxNs > avgNs significantly
						const peakY = yOf(b.maxNs / 1e6);
						const avgY = yOf(b.avgNs / 1e6);
						return (
							<g key={i}>
								{isFocus && <rect x={x - 1} y={MT} width={w + 2} height={plotH} fill="#1838d0" fillOpacity={0.14} />}
								{rects}
								{b.count > 1 && b.maxNs > b.avgNs * 1.15 && (
									<line x1={x + w / 2} x2={x + w / 2} y1={peakY} y2={avgY} stroke="#1838d0" strokeWidth={1} strokeOpacity={0.55} />
								)}
								{(b.flags & FLAG_AUTOSAVE) !== 0 && <rect x={x} y={4} width={Math.max(2, w)} height={5} fill="#9c2c2c" />}
								{(b.flags & FLAG_SPIKE) !== 0 && <rect x={x} y={10} width={Math.max(2, w)} height={4} fill="#1838d0" />}
							</g>
						);
					})}

					{/* 50 ms budget threshold line */}
					{budgetMs <= maxMs && (
						<g>
							<line x1={ML} x2={W - MR} y1={yOf(budgetMs)} y2={yOf(budgetMs)} stroke="#9c2c2c" strokeWidth={1.25} strokeDasharray="4 3" />
							<text x={W - MR - 2} y={yOf(budgetMs) - 4} textAnchor="end" fontSize="10" fill="#9c2c2c" fontFamily="var(--font-dm-mono), monospace">
								{budgetMs.toFixed(0)}ms budget
							</text>
						</g>
					)}

					{/* Brush drag selection overlay */}
					{drag && (
						<rect
							x={ML + Math.min(drag.start, drag.cur) * barW}
							y={MT}
							width={Math.max(2, (Math.abs(drag.cur - drag.start) + 1) * barW)}
							height={plotH}
							fill="#1838d0"
							fillOpacity={0.18}
							stroke="#1838d0"
							strokeWidth={1}
						/>
					)}

					{/* X-axis tick labels */}
					{bins.length > 0 && (
						<>
							<text x={ML} y={H - 6} fontSize="10" fill="#4a5689" fontFamily="var(--font-dm-mono), monospace">
								#{bins[0].firstTick}
							</text>
							<text x={ML + plotW / 2} y={H - 6} textAnchor="middle" fontSize="10" fill="#4a5689" fontFamily="var(--font-dm-mono), monospace">
								Drag to zoom
							</text>
							<text x={W - MR} y={H - 6} textAnchor="end" fontSize="10" fill="#4a5689" fontFamily="var(--font-dm-mono), monospace">
								#{bins[bins.length - 1].lastTick}
							</text>
						</>
					)}
				</svg>

				{hover && !drag && (
					<div
						className="pointer-events-none fixed z-[60] -translate-x-1/2 -translate-y-[calc(100%+14px)] border border-ink bg-paper px-3 py-2 font-mono text-xs leading-normal whitespace-nowrap"
						style={{ left: hover.x, top: hover.y }}
					>
						<div className="font-medium text-ink">
							{hover.bin.count === 1 ? `Tick #${hover.bin.firstTick}` : `Ticks #${hover.bin.firstTick}..#${hover.bin.lastTick} (${hover.bin.count})`}
							{' · '}
							{(hover.bin.maxNs / 1e6).toFixed(2)} ms{hover.bin.count > 1 ? ` max (${(hover.bin.avgNs / 1e6).toFixed(2)} avg)` : ''}
						</div>
						<div className="mt-1 grid gap-0.5 text-[11px] text-deep">
							{RENDER_ORDER.map((pid) => ({ pid, ms: (hover.bin.avgPhases[PHASE_INDEX[pid]] ?? 0) / 1e6 }))
								.filter((x) => x.ms >= 0.05)
								.sort((a, b) => b.ms - a.ms)
								.slice(0, 4)
								.map((x) => (
									<div key={x.pid} className="flex items-center justify-between gap-4">
										<span className="flex items-center gap-1.5">
											<i className="inline-block size-2" style={{ background: PHASE_META[x.pid].color }} />
											{PHASE_META[x.pid].label}
										</span>
										<span className="tabular-nums">{x.ms.toFixed(2)} ms</span>
									</div>
								))}
						</div>
						{(hover.bin.flags & (FLAG_AUTOSAVE | FLAG_JOURNAL | FLAG_SPIKE)) !== 0 && (
							<div className="mt-1 flex gap-2 text-[10px] tracking-label text-[#9c2c2c] uppercase">
								{(hover.bin.flags & FLAG_SPIKE) !== 0 && <span>spike</span>}
								{(hover.bin.flags & FLAG_AUTOSAVE) !== 0 && <span>autosave</span>}
								{(hover.bin.flags & FLAG_JOURNAL) !== 0 && <span>journal</span>}
							</div>
						)}
					</div>
				)}
			</div>

			{/* Interactive phase legend (click to isolate a phase) */}
			<div className="flex flex-wrap items-center gap-x-4 gap-y-2 font-mono text-xs">
				{RENDER_ORDER.map((pid) => {
					const share =
						windowStats && windowStats.totalNs > 0
							? ((windowStats.phaseSums[PHASE_INDEX[pid]] ?? 0) / windowStats.totalNs) * 100
							: 0;
					if (share < 0.1 && soloPhase !== pid) return null;
					const active = soloPhase === pid;
					return (
						<button
							key={pid}
							type="button"
							onClick={() => setSoloPhase(active ? null : pid)}
							className={cn(
								'inline-flex items-center gap-1.5 px-1.5 py-0.5 text-left transition-none',
								active ? 'bg-ink text-paper' : 'hover:tint-12',
							)}
						>
							<i className="inline-block size-2.5 flex-none border border-ink/30" style={{ background: active ? '#f8f8f5' : PHASE_META[pid].color }} />
							<span>{PHASE_META[pid].short}</span>
							<span className={cn('tabular-nums', active ? 'text-paper/80' : 'text-soft')}>{share.toFixed(1)}%</span>
						</button>
					);
				})}
				<span className="ml-auto flex items-center gap-3 text-[11px] text-soft">
					<span className="inline-flex items-center gap-1">
						<i className="inline-block h-2 w-2.5 bg-[#9c2c2c]" /> autosave
					</span>
					<span className="inline-flex items-center gap-1">
						<i className="inline-block h-2 w-2.5 bg-ink" /> spike
					</span>
				</span>
			</div>
		</div>
	);
}
