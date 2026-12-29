'use client';

// The hero: a world of blocks flown over (src/lib/brand/hero.ts). It draws in a worker, on a
// canvas the page hands over, so the flight never holds up scrolling or input; where a worker
// can't draw, it draws on the page.

import { useEffect, useRef, useState } from 'react';
import { useLocale } from '@/components/locale-provider';
import { live, onTheme } from '@/lib/dither/ink';
import { still } from '@/lib/dither/motion';
import { t } from '@/lib/i18n/client-en';
import { cn } from '@/lib/cn';

type Message = { type: 'size'; w: number; h: number; dpr: number } | { type: 'point'; p: [number, number] | null } | { type: 'wake' } | { type: 'ink'; ink: number } | { type: 'show'; on: boolean } | { type: 'pause'; on: boolean };

export function Flyover({ className, cps = 2000 }: { className?: string; cps?: number }) {
	const [world, setWorld] = useState(0);
	const [paused, setPaused] = useState(false);
	const pause = useRef<(on: boolean) => void>(() => {});
	const fly = useRef<HTMLDivElement>(null), count = useRef<HTMLSpanElement>(null);
	const { dict, intl } = useLocale();
	const chunkTpl = useRef(dict.flyover.chunks);
	const labelRef = useRef(dict.flyover.label);
	const intlRef = useRef(intl);
	useEffect(() => {
		chunkTpl.current = dict.flyover.chunks;
		labelRef.current = dict.flyover.label;
		intlRef.current = intl;
	}, [dict.flyover.chunks, dict.flyover.label, intl]);

	useEffect(() => {
		const box = fly.current;
		if (!box) return;
		// reduced motion, or a reader saving data, gets one still frame; a touch screen, fewer frames
		const o = {
			cps,
			still: still() || !!(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData,
			touch: matchMedia('(pointer: coarse)').matches,
			seed: Math.floor(Math.random() * 1e9),
			ink: live().ink32,
		};
		const shown = (n: number) => {
			if (count.current) count.current.textContent = t(chunkTpl.current, { n: n.toLocaleString(intlRef.current) });
		};
		// a canvas of its own each time, since one can be handed to a worker only once
		const make = () => {
			const c = document.createElement('canvas');
			c.className = 'absolute inset-0 size-full cursor-crosshair touch-pan-y';
			c.setAttribute('role', 'img');
			c.setAttribute('aria-label', labelRef.current);
			box.prepend(c);
			return c;
		};
		let canvas = make(), send: (m: Message) => void = () => {}, end = () => {}, size: Message | null = null, show: Message | null = null;
		let frozen = false, disposed = false;

		// on the page, where a worker can't draw
		const local = async () => {
			send = () => {};
			const { Hero } = await import('@/lib/brand/hero');
			if (disposed) return;
			const hero = new Hero(canvas, { ...o, raf: (f) => requestAnimationFrame(f), caf: (id) => cancelAnimationFrame(id), count: shown });
			send = (m) => {
				if (m.type === 'size') hero.resize(m.w, m.h, m.dpr);
				else if (m.type === 'point') hero.point(m.p);
				else if (m.type === 'wake') hero.wake();
				else if (m.type === 'ink') hero.tint(m.ink);
				else if (m.type === 'pause') hero.pause(m.on);
				else hero.show(m.on);
			};
			end = () => hero.stop();
			if (size) send(size);
			if (show) send(show);
			send({ type: 'pause', on: frozen });
		};
		let worker: Worker | null = null;
		if (typeof Worker !== 'undefined' && typeof OffscreenCanvas !== 'undefined' && 'transferControlToOffscreen' in canvas) {
			try {
				worker = new Worker(new URL('../lib/brand/hero.worker.ts', import.meta.url), { type: 'module' });
				const off = canvas.transferControlToOffscreen();
				worker.postMessage({ type: 'init', canvas: off, o }, [off]);
			} catch {
				worker?.terminate();
				worker = null;
			}
		}
		if (worker) {
			const w = worker;
			w.onmessage = (e: MessageEvent<{ type: string; n: number }>) => e.data.type === 'count' && shown(e.data.n);
			// if the worker can't start, draw on the page instead, on a fresh canvas
			w.onerror = () => {
				w.terminate();
				canvas.remove();
				canvas = make();
				void local();
			};
			send = (m) => w.postMessage(m);
			end = () => w.terminate();
		} else void local();
		pause.current = (on) => {
			frozen = on;
			send({ type: 'pause', on });
		};
		const post = (m: Message) => {
			if (m.type === 'size') size = m;
			if (m.type === 'show') show = m;
			send(m);
		};

		// the canvas's size, at once and then as it changes
		let id = 0, first = true;
		const measure = () => {
			const r = box.getBoundingClientRect();
			post({ type: 'size', w: r.width, h: r.height, dpr: window.devicePixelRatio || 1 });
		};
		const ro = new ResizeObserver(() => {
			clearTimeout(id);
			if (first) {
				first = false;
				measure();
			} else id = window.setTimeout(measure, 120);
		});
		ro.observe(box);
		// on screen and the page shown, or the flight stops
		let seen = false;
		const tell = () => post({ type: 'show', on: seen && !document.hidden });
		const io = new IntersectionObserver(([e]) => {
			seen = e.isIntersecting;
			tell();
		});
		io.observe(box);
		document.addEventListener('visibilitychange', tell);
		// the camera flies where the pointer points, and a sideways drag steers it on a touch screen;
		// a touch wakes a resting flight
		const move = (e: PointerEvent) => {
			const r = box.getBoundingClientRect();
			post({ type: 'point', p: [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height] });
		};
		const leave = () => post({ type: 'point', p: null });
		const down = () => post({ type: 'wake' });
		const untheme = onTheme(() => {
			o.ink = live().ink32;
			post({ type: 'ink', ink: o.ink });
		});
		box.addEventListener('pointermove', move, { passive: true });
		box.addEventListener('pointerleave', leave);
		box.addEventListener('pointerdown', down, { passive: true });
		return () => {
			disposed = true;
			untheme();
			ro.disconnect();
			io.disconnect();
			clearTimeout(id);
			document.removeEventListener('visibilitychange', tell);
			box.removeEventListener('pointermove', move);
			box.removeEventListener('pointerleave', leave);
			box.removeEventListener('pointerdown', down);
			end();
			canvas.remove();
		};
	}, [cps, world]);

	useEffect(() => pause.current(paused), [paused, world]);

	return (
		<div ref={fly} className={cn('relative min-h-[260px]', className)}>
			<div className="absolute inset-x-(--gutter) bottom-5 flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
				<span ref={count} className="bg-ink px-3 py-2 text-paper tabular-nums max-sm:hidden">
					{t(dict.flyover.chunks, { n: 0 })}
				</span>
				<div className="ml-auto flex border border-ink bg-paper">
					<button type="button" className="px-3 py-3 hover:bg-ink hover:text-paper" onClick={() => setWorld((w) => w + 1)}>
						<span aria-hidden>↻ </span>{dict.flyover.shuffle}
					</button>
					<button type="button" className="rule-l px-3 py-3 hover:bg-ink hover:text-paper motion-reduce:hidden" onClick={() => setPaused(!paused)}>
						{paused ? dict.flyover.resume : dict.flyover.pause}
					</button>
				</div>
			</div>
		</div>
	);
}
