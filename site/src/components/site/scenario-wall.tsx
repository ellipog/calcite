'use client';

// Every scenario the protocol bot plays on vanilla's server and on Calcite, a square each, in the
// order the rig lists them. They fill in as the wall comes into view, and then one at a time is
// picked out and named under the wall, so the names can be read without pointing. Pointing at a
// square, or stepping through them with the arrow keys, names that one.

import { useEffect, useRef, useState } from 'react';
import { useLocale } from '@/components/locale-provider';
import { surface, type Surface } from '@/lib/dither/canvas';
import { live } from '@/lib/dither/ink';
import { still } from '@/lib/dither/motion';
import { cn } from '@/lib/cn';

/** A square and the cell between it and the next, in cells. */
const CELL = 2, BLOCK = 4, PITCH = BLOCK + 1;

export function ScenarioWall({ names, label, className }: { names: string[]; label: string; className?: string }) {
	const box = useRef<HTMLDivElement>(null), cv = useRef<HTMLCanvasElement>(null);
	const pick = useRef<(i: number, held: boolean) => void>(() => {});
	const [at, setAt] = useState(-1);
	const [height, setHeight] = useState(0);
	const { intl } = useLocale();
	const n = names.length;

	useEffect(() => {
		const el = box.current, c = cv.current;
		if (!el || !c) return;
		const calm = still();
		let S: Surface | null = null, per = 1, shown = calm ? n : 0, cur = -1, held = false, on = false, id = 0, rid = 0;

		const draw = () => {
			if (!S) return;
			const { cols, rows, u32 } = S;
			u32.fill(0);
			const fill = (i: number, x0: number, y0: number, x1: number, y1: number, v: number) => {
				const ox = (i % per) * PITCH, oy = Math.floor(i / per) * PITCH;
				for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (ox + x >= 0 && ox + x < cols && oy + y >= 0 && oy + y < rows) u32[(oy + y) * cols + ox + x] = v;
			};
			for (let i = 0; i < shown; i++) fill(i, 0, 0, BLOCK, BLOCK, live().ink32);
			// the one picked out: a frame a cell out from its square, paper inside it and its middle left
			if (cur >= 0 && cur < shown) {
				fill(cur, -1, -1, BLOCK + 1, BLOCK + 1, live().ink32);
				fill(cur, 0, 0, BLOCK, BLOCK, 0);
				fill(cur, 1, 1, BLOCK - 1, BLOCK - 1, live().ink32);
			}
			S.flush();
		};
		const layout = () => {
			const dpr = window.devicePixelRatio || 1, cell = Math.max(1, Math.round(CELL * dpr)) / dpr;
			per = Math.max(1, Math.floor((Math.floor(el.getBoundingClientRect().width / cell) + 1) / PITCH));
			const h = (Math.ceil(n / per) * PITCH - 1) * cell;
			c.style.height = `${h}px`;
			setHeight(h);
			S = surface(c, CELL);
			draw();
		};
		const show = (i: number) => {
			cur = i;
			setAt(i);
			draw();
		};
		pick.current = (i, hold) => {
			held = hold;
			if (i >= 0) show(Math.min(n - 1, i));
		};
		// in steps: first the squares, a few rows' worth a step, then one picked out after another,
		// well apart, so the names read as a walk through the list and not down it
		const step = () => {
			if (shown < n) {
				shown = Math.min(n, shown + Math.ceil(n / 24));
				draw();
				id = window.setTimeout(step, 50);
				return;
			}
			if (!held) show(((cur < 0 ? 0 : cur) + 389) % n);
			id = window.setTimeout(step, 1400);
		};
		const io = new IntersectionObserver(
			([e]) => {
				const now = e.isIntersecting;
				if (now === on) return;
				on = now;
				clearTimeout(id);
				if (on && !calm) id = window.setTimeout(step, shown < n ? 200 : 1400);
			},
			{ threshold: 0.35 },
		);
		io.observe(el);
		let w = -1;
		const ro = new ResizeObserver(() => {
			const nw = Math.round(el.getBoundingClientRect().width);
			if (nw === w) return;
			clearTimeout(rid);
			rid = window.setTimeout(layout, w < 0 ? 0 : 120);
			w = nw;
		});
		ro.observe(el);
		return () => {
			io.disconnect();
			ro.disconnect();
			clearTimeout(id);
			clearTimeout(rid);
		};
	}, [n]);

	// which square the pointer is over, from where it is in the wall
	const point = (e: React.PointerEvent) => {
		const r = cv.current!.getBoundingClientRect(), dpr = window.devicePixelRatio || 1, cell = Math.max(1, Math.round(CELL * dpr)) / dpr;
		const per = Math.max(1, Math.floor((Math.floor(r.width / cell) + 1) / PITCH));
		const x = Math.min(per - 1, Math.floor((e.clientX - r.left) / (PITCH * cell))), y = Math.floor((e.clientY - r.top) / (PITCH * cell));
		const i = y * per + x;
		if (i >= 0 && i < n) pick.current(i, true);
	};
	const key = (e: React.KeyboardEvent) => {
		const r = cv.current!.getBoundingClientRect(), dpr = window.devicePixelRatio || 1, cell = Math.max(1, Math.round(CELL * dpr)) / dpr;
		const per = Math.max(1, Math.floor((Math.floor(r.width / cell) + 1) / PITCH));
		const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -per, ArrowDown: per }[e.key];
		if (!d) return;
		e.preventDefault();
		pick.current(Math.max(0, Math.min(n - 1, (at < 0 ? 0 : at) + d)), true);
	};

	return (
		<div className={cn('grid gap-3', className)}>
			<div ref={box} style={height ? undefined : { minHeight: 110 }}>
				<canvas
					ref={cv}
					role="img"
					aria-label={label}
					tabIndex={0}
					className="block w-full cursor-crosshair touch-pan-y outline-none"
					onPointerMove={point}
					onPointerDown={point}
					onPointerLeave={() => pick.current(-1, false)}
					onKeyDown={key}
					onBlur={() => pick.current(-1, false)}
				/>
			</div>
			<p className="flex h-4 items-baseline gap-3 font-mono text-xs leading-none text-ink" aria-live="off">
				{at >= 0 && (
					<>
						<span className="tabular-nums">{(at + 1).toLocaleString(intl, { minimumIntegerDigits: 4, useGrouping: false })}</span>
						<b className="font-medium">{names[at]}</b>
					</>
				)}
			</p>
		</div>
	);
}
