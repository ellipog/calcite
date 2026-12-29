'use client';

// Each day's shares, stacked to the full height, so the bands move as the shares do. Every band is
// one level of the 8×8 matrix, with a cell of ink along its top and a cell of paper over that.

import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/cn';
import { threshold } from '@/lib/dither/bayer';
import { surface, type Surface } from '@/lib/dither/canvas';
import { still, useSized } from '@/lib/dither/motion';

/** The bands' levels from the bottom up, and the tint utility that draws the same one. */
const LEVELS = [
	[1, 'bg-ink'],
	[0.5, 'tint-50'],
	[0.25, 'tint-25'],
	[0.75, 'tint-75'],
	[0.12, 'tint-12'],
	[0.38, 'tint-38'],
] as const;

export interface ShareDay {
	/** The day as it's shown under the chart. */
	label: string;
	/** Each band's part of the day, from the bottom up, adding up to 1. */
	shares: number[];
}

const STEPS = 20, LEFT = 46, TOP = 8, BOTTOM = 28, GAP = 19;

export function ModelShare({ names, days, percent, label }: { names: string[]; days: ShareDay[]; percent: string[][]; label: string }) {
	const box = useRef<HTMLDivElement>(null), cv = useRef<HTMLCanvasElement>(null);
	const S = useRef<Surface | null>(null), shown = useRef(0);
	const [size, setSize] = useState({ w: 0, h: 0 });
	const [at, setAt] = useState<number | null>(null);
	const last = days.length - 1;
	const right = size.w >= 640 ? 210 : 0;
	const plot = { w: Math.max(1, size.w - LEFT - right), h: Math.max(1, size.h - TOP - BOTTOM) };
	const x = (i: number) => LEFT + (last ? (i / last) * plot.w : plot.w / 2);

	const paint = () => {
		const s = S.current;
		if (!s) return;
		const { cols, rows } = s, dot = s.w / cols, bits = new Uint8Array(cols * rows);
		const wide = s.w >= 640 ? 210 : 0;
		const L = Math.round(LEFT / dot), R = cols - Math.round(wide / dot), T = Math.round(TOP / dot), B = rows - Math.round(BOTTOM / dot);
		const upTo = L + (R - L) * shown.current;
		for (let cx = L; cx < Math.min(R, upTo); cx++) {
			const t = last ? ((cx - L) / Math.max(1, R - L - 1)) * last : 0, i = Math.min(Math.floor(t), Math.max(0, last - 1)), f = t - i, e = f * f * (3 - 2 * f);
			const a = days[i].shares, b = days[Math.min(i + 1, last)].shares;
			let sum = 0;
			for (let k = 0; k < names.length; k++) {
				const lo = Math.round(B - sum * (B - T));
				sum += a[k] + (b[k] - a[k]) * e;
				const hi = Math.round(B - sum * (B - T));
				for (let y = hi; y < lo; y++) {
					const edge = y - hi;
					bits[y * cols + cx] = edge === 0 && lo - hi > 1 ? 0 : edge === 1 ? 1 : LEVELS[k % LEVELS.length][0] > threshold(cx, y) ? 1 : 0;
				}
			}
		}
		for (let cx = L; cx < R; cx++) bits[B * cols + cx] = 1;
		s.bits(bits);
		s.flush();
	};
	useSized(box, () => {
		S.current = surface(cv.current!, 2);
		setSize({ w: S.current.w, h: S.current.h });
		paint();
	}, [days]);
	// drawn from the first day to the last, once, as it comes into view
	const draw = useRef(paint);
	useEffect(() => {
		draw.current = paint;
	});
	useEffect(() => {
		let id = 0;
		const io = new IntersectionObserver(
			([e]) => {
				if (!e.isIntersecting) return;
				io.disconnect();
				let k = still() ? STEPS - 1 : 0;
				const go = () => {
					shown.current = ++k / STEPS;
					draw.current();
					if (k < STEPS) id = window.setTimeout(go, 40);
				};
				go();
			},
			{ threshold: 0.3 },
		);
		io.observe(box.current!);
		return () => {
			io.disconnect();
			clearTimeout(id);
		};
	}, []);

	// the names beside the last day, each at the middle of its band, moved apart where they'd touch
	const ends: { k: number; y: number }[] = [];
	let sum = 0;
	for (let k = 0; k < names.length; k++) {
		const v = days[last].shares[k];
		if (v > 0) ends.push({ k, y: TOP + (1 - sum - v / 2) * plot.h });
		sum += v;
	}
	for (let i = ends.length - 1, y = TOP + 4; i >= 0; i--) {
		ends[i].y = Math.max(ends[i].y, y);
		y = ends[i].y + GAP;
	}
	const every = Math.max(1, Math.ceil(days.length / Math.max(2, Math.floor(plot.w / 90))));
	const day = at ?? last;

	return (
		<div>
			<div
				ref={box}
				role="img"
				tabIndex={0}
				aria-label={label}
				className="relative h-[340px] md:h-[420px]"
				onPointerMove={(e) => {
					const r = box.current!.getBoundingClientRect();
					setAt(Math.max(0, Math.min(last, Math.round(((e.clientX - r.left - LEFT) / plot.w) * last))));
				}}
				onPointerLeave={() => setAt(null)}
				onBlur={() => setAt(null)}
				onKeyDown={(e) => {
					if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
					e.preventDefault();
					setAt(Math.max(0, Math.min(last, day + (e.key === 'ArrowRight' ? 1 : -1))));
				}}
			>
				<canvas ref={cv} className="absolute inset-0 size-full" />
				{size.w > 0 && (
					<div aria-hidden className="pointer-events-none font-mono text-[11px] leading-none whitespace-nowrap">
						{[0, 0.5, 1].map((v) => (
							<span key={v} className="absolute -translate-x-full -translate-y-1/2 pr-2" style={{ left: LEFT, top: TOP + (1 - v) * plot.h }}>
								{v * 100}%
							</span>
						))}
						{days.map(
							(d, i) =>
								(last - i) % every === 0 && (
									<span key={d.label} className={cn('absolute pt-2', i === last && last > 0 ? '-translate-x-full' : i === 0 && last > 0 ? '' : '-translate-x-1/2')} style={{ left: x(i), top: size.h - BOTTOM + 2 }}>
										{d.label}
									</span>
								),
						)}
						{right > 0 &&
							ends.map(({ k, y }) => (
								<span key={k} className="absolute -translate-y-1/2 pl-3 text-[13px]" style={{ left: size.w - right, top: y }}>
									{names[k]} <b className="font-medium">{percent[last][k]}</b>
								</span>
							))}
						{at !== null && <i className="absolute w-0.5 bg-ink outline-2 outline-paper" style={{ left: x(at) - 1, top: TOP, height: plot.h }} />}
					</div>
				)}
			</div>
			<div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2.5 font-mono text-[13px] leading-none">
				<b className="min-w-[7ch] font-medium">{days[day].label}</b>
				{names.map((n, k) => (
					<span key={n} className="flex items-center gap-2">
						<i aria-hidden className={cn('size-4 border border-ink', LEVELS[k % LEVELS.length][1])} />
						{n} <b className="min-w-[4ch] font-medium tabular-nums">{percent[day][k]}</b>
					</span>
				))}
			</div>
		</div>
	);
}
