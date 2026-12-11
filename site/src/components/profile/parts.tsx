'use client';

// The profiler's shared parts, in the house style: one ink on paper, every shade a dither tile,
// labels in mono caps, numbers tabular. Phases differ by density, never by colour: the phase that
// takes most of the tick is solid, the next two are 50% and 25% dots, and the rest share 12%.

import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { PHASE_META, TICK_PHASE_IDS, type CalciteProfile, type PhaseId } from '@/lib/profile-types';
import { cn } from '@/lib/cn';

/* ---- phase fills ------------------------------------------------------------------------------ */

/** A phase's fill: 0 solid, 1 at 50%, 2 at 25%, 3 the rest at 12%. */
export type Fill = 0 | 1 | 2 | 3;
export type Fills = Record<PhaseId, Fill>;

export const FILL_CLASS: Record<Fill, string> = { 0: 'bg-ink', 1: 'tint-50', 2: 'tint-25', 3: 'tint-12' };
/** The same fills as ink coverage, for the dithered canvases. */
export const FILL_TONE: Record<Fill, number> = { 0: 1, 1: 0.5, 2: 0.25, 3: 0.125 };

/** Ranks the phases by their share of the whole profile, so every view gives a phase the same fill. */
export function phaseFills(p: CalciteProfile): Fills {
	const sums: number[] = TICK_PHASE_IDS.map(() => 0);
	for (const t of p.ticks) for (let i = 0; i < sums.length; i++) sums[i] += t.p[i] ?? 0;
	if (!sums.some((v) => v > 0)) {
		for (const ph of p.phases) {
			const i = TICK_PHASE_IDS.indexOf(ph.id as PhaseId);
			if (i >= 0) sums[i] = ph.total_ns;
		}
	}
	const order = TICK_PHASE_IDS.map((id, i) => ({ id, v: sums[i] })).sort((a, b) => b.v - a.v);
	const out = {} as Fills;
	order.forEach((o, rank) => {
		out[o.id] = (o.v > 0 ? Math.min(rank, 3) : 3) as Fill;
	});
	return out;
}

export function Swatch({ fill, inverse, className }: { fill: Fill; inverse?: boolean; className?: string }) {
	return <i aria-hidden className={cn('inline-block size-2.5 flex-none border', inverse ? 'border-paper bg-paper' : cn('border-ink', FILL_CLASS[fill]), className)} />;
}

/** One bar split by phase, the phases in fill order with a cell of paper between them. */
export function PhaseBar({ p, fills, className }: { p: number[]; fills: Fills; className?: string }) {
	const total = p.reduce((a, b) => a + b, 0) || 1;
	const groups: [Fill, number][] = ([0, 1, 2, 3] as Fill[]).map((f) => [f, TICK_PHASE_IDS.reduce((a, id, i) => (fills[id] === f ? a + (p[i] ?? 0) : a), 0)]);
	return (
		<span className={cn('flex h-3 w-full gap-px', className)}>
			{groups.map(([f, v]) =>
				v / total >= 0.01 ? <i key={f} className={cn('block h-full', FILL_CLASS[f])} style={{ width: `${(v / total) * 100}%` }} /> : null,
			)}
		</span>
	);
}

export const phaseLabel = (id: string) => (id in PHASE_META ? PHASE_META[id as PhaseId].label : id);

/* ---- numbers ---------------------------------------------------------------------------------- */

export const ms = (ns: number, d = 2) => (ns / 1e6).toFixed(d);
export const pct = (v: number, d = 1) => `${v.toFixed(d)}%`;
/** A minus sign, not a hyphen, for numbers set in a column. */
export const signed = (v: number, d = 2) => {
	const s = Math.abs(v).toFixed(d);
	return (Number(s) === 0 ? '±' : v > 0 ? '+' : '−') + s;
};
export const coord = (v: number) => (v < 0 ? `−${-v}` : `${v}`);

/* ---- layout ----------------------------------------------------------------------------------- */

/** A figure's head, as the benchmark charts have: the title, and on its right what it's measured in. */
export function Head({ title, note, id, level = 2, children, className }: { title: ReactNode; note?: ReactNode; id?: string; level?: 2 | 3; children?: ReactNode; className?: string }) {
	const H = level === 2 ? 'h2' : 'h3';
	return (
		<div className={cn('mb-4 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1.5 rule-b pb-2.5', className)}>
			<H id={id} className={cn('scroll-mt-24 font-display leading-tight font-bold', level === 2 ? 'text-lg tracking-[-0.015em]' : 'text-[15px] tracking-[-0.01em]')}>
				{title}
			</H>
			{(note || children) && (
				<span className="flex flex-wrap items-center gap-x-4 gap-y-2">
					{note && <span className="font-mono text-[11px] leading-[1.4]">{note}</span>}
					{children}
				</span>
			)}
		</div>
	);
}

export function Empty({ children }: { children: ReactNode }) {
	return <p className="rule px-5 py-6 font-mono text-[13px] leading-normal">{children}</p>;
}

/** A row of choices, the chosen one solid: the house Segmented, as buttons for a view's own state. */
export function Seg<T extends string>({ label, value, options, onChange, className }: { label: string; value: T; options: { value: T; label: ReactNode }[]; onChange: (v: T) => void; className?: string }) {
	return (
		<div role="group" aria-label={label} className={cn('inline-flex max-w-full overflow-x-auto rule [scrollbar-width:none]', className)}>
			{options.map((o, i) => {
				const on = o.value === value;
				return (
					<button
						key={o.value}
						type="button"
						aria-pressed={on}
						onClick={() => onChange(o.value)}
						className={cn(
							'px-3 py-2 font-mono text-[12px] leading-none whitespace-nowrap',
							i > 0 && 'rule-l',
							on ? 'animate-fill-in bg-(image:--solid) bg-size-[8px_8px] text-paper' : 'text-ink hover:underline hover:decoration-2 hover:underline-offset-4',
						)}
					>
						{o.label}
					</button>
				);
			})}
		</div>
	);
}

/** A search field with the house underline: dotted, solid as it's pointed at, wiping in on focus. */
export function Search({ value, onChange, placeholder, label, className }: { value: string; onChange: (v: string) => void; placeholder: string; label: string; className?: string }) {
	return (
		<label className={cn('d-field block w-full sm:w-56', className)}>
			<span className="sr-only">{label}</span>
			<input
				type="search"
				value={value}
				spellCheck={false}
				onChange={(e) => onChange(e.target.value)}
				placeholder={placeholder}
				className="d-input block w-full border-0 px-0.5 pt-1.5 pb-2 font-mono text-[13px] leading-tight text-ink [&::-webkit-search-cancel-button]:hidden"
			/>
		</label>
	);
}

/** A share of something: a dotted track and a solid fill, its value beside it. */
export function Meter({ value, max = 100, label, className }: { value: number; max?: number; label?: ReactNode; className?: string }) {
	const w = Math.max(0, Math.min(100, (value / (max || 1)) * 100));
	return (
		<span className={cn('inline-flex items-center justify-end gap-2.5', className)}>
			<span className="relative inline-block h-2 w-16 flex-none tint4-12">
				<i className="absolute inset-y-0 left-0 bg-ink" style={{ width: `${w}%`, minWidth: value > 0 ? 1 : 0 }} />
			</span>
			{label !== undefined && <span className="min-w-[5ch] text-right">{label}</span>}
		</span>
	);
}

/* ---- the data table --------------------------------------------------------------------------- */

export interface Col {
	label: ReactNode;
	num?: boolean;
	className?: string;
}

// The house table (feedback.tsx), denser for data: dotted rules, labels in mono caps, numbers
// right and tabular, the rule under the row you point at solid. Rows can be picked; a picked row
// inverts.
export function DataTable({ cols, rows, onRow, picked, className }: { cols: Col[]; rows: { key: string; cells: ReactNode[] }[]; onRow?: (key: string) => void; picked?: string | null; className?: string }) {
	return (
		<div className={cn('overflow-x-auto', className)}>
			<table className="w-full border-collapse text-[14px] [&_tbody_tr:hover>*]:[border-bottom-style:solid]">
				<thead>
					<tr>
						{cols.map((c, j) => (
							<th key={j} scope="col" className={cn('label rule-b py-2.5 pr-4 text-left font-normal whitespace-nowrap last:pr-0', c.num && 'text-right', c.className)}>
								{c.label}
							</th>
						))}
					</tr>
				</thead>
				<tbody>
					{rows.map((r) => {
						const on = picked === r.key;
						return (
							<tr
								key={r.key}
								onClick={onRow ? () => onRow(r.key) : undefined}
								onKeyDown={onRow ? (e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onRow(r.key)) : undefined}
								tabIndex={onRow ? 0 : undefined}
								aria-selected={onRow ? on : undefined}
								className={cn(onRow && 'cursor-pointer outline-none focus-visible:[&>*]:[border-bottom-style:solid]', on && 'bg-ink text-paper [&_*]:text-paper [&>*]:border-paper')}
							>
								{r.cells.map((v, j) => {
									const c = cols[j];
									const Cell = j === 0 ? 'th' : 'td';
									return (
										<Cell
											key={j}
											scope={j === 0 ? 'row' : undefined}
											className={cn(
												'rule-b py-2 pr-4 text-left align-middle font-normal last:pr-0',
												j === 0 && 'font-mono text-[13px] text-ink',
												c.num && 'text-right font-mono text-[13px] whitespace-nowrap tabular-nums',
												c.className,
											)}
										>
											{v}
										</Cell>
									);
								})}
							</tr>
						);
					})}
				</tbody>
			</table>
		</div>
	);
}

/* ---- the floating tooltip --------------------------------------------------------------------- */

// Paper in a solid frame above the point, as the benchmark charts' is, kept inside the window:
// below the point (or yBelow) when there's no room above it under the sticky header.
export function FloatTip({ x, y, yBelow, children }: { x: number; y: number; yBelow?: number; children: ReactNode }) {
	const ref = useRef<HTMLDivElement>(null);
	const [fit, setFit] = useState({ dx: 0, below: false });
	useLayoutEffect(() => {
		const el = ref.current;
		if (!el) return;
		const w = el.offsetWidth, vw = document.documentElement.clientWidth, pad = 12;
		const left = x - w / 2;
		const dx = left < pad ? pad - left : left + w > vw - pad ? vw - pad - (left + w) : 0;
		const below = y - el.offsetHeight - 12 < 76;
		setFit((f) => (f.dx === dx && f.below === below ? f : { dx, below }));
	}, [x, y, children]);
	return (
		<div
			ref={ref}
			role="status"
			className={cn(
				'pointer-events-none fixed z-[60] min-w-[200px] -translate-x-1/2 border border-ink bg-paper px-3 py-2.5 font-mono text-xs leading-normal',
				fit.below ? 'translate-y-3' : '-translate-y-[calc(100%+12px)]',
			)}
			style={{ left: x + fit.dx, top: fit.below ? (yBelow ?? y) : y }}
		>
			{children}
		</div>
	);
}

/** A row in a tooltip: what, then how much, right aligned. */
export function TipRow({ k, v, strong }: { k: ReactNode; v: ReactNode; strong?: boolean }) {
	return (
		<div className={cn('flex items-center justify-between gap-6 whitespace-nowrap', strong && 'font-medium')}>
			<span className="flex items-center gap-2">{k}</span>
			<span className="tabular-nums">{v}</span>
		</div>
	);
}

/** A word on a block of ink: what a tick or a spike coincided with. */
export function Flag({ children, solid }: { children: ReactNode; solid?: boolean }) {
	return <span className={cn('inline-block px-1.5 py-[3px] font-mono text-[10px] leading-none tracking-label uppercase', solid ? 'bg-ink text-paper' : 'rule text-ink')}>{children}</span>;
}

/** Round step size for axis ticks given an approximate desired interval `raw`. */
export function niceStep(raw: number): number {
	if (!(raw > 0)) return 1;
	const mag = 10 ** Math.floor(Math.log10(raw));
	const f = raw / mag;
	return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * mag;
}
