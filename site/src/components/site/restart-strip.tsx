'use client';

// Restarts and crashes as they happen: two lanes of ticks across the window, Calcite's and one
// that stops and saves as vanilla does. Each tick is drawn as it's made, 20 a second, the newest
// on the right, and the line under a lane is its players' connection. A restart or a crash takes
// as long here as hosting.md measured it, in real time: Calcite's lane misses the ticks of its
// freeze and goes on, its line unbroken, and the other lane stops, its line gone, until it's
// started again. What a crash rolls back is drawn half-tone.
//
// The page opens a few seconds after a restart, so the lanes say what they're for before anything
// is pressed, and left alone for nine seconds it restarts them itself, starting the lower lane
// again a while after, as someone would have to. The lanes run only while they're on screen. With
// reduced motion they're still: a restart and a crash, already drawn.

import { useEffect, useRef, useState } from 'react';
import { useLocale } from '@/components/locale-provider';
import { Button } from '@/components/ui/button';
import { surface, type Surface } from '@/lib/dither/canvas';
import { live as colours } from '@/lib/dither/ink';
import { still } from '@/lib/dither/motion';
import { t as tpl } from '@/lib/i18n/client-en';
import { cn } from '@/lib/cn';

export interface StripCopy {
	caption: string;
	restart: string;
	crash: string;
	calcite: string;
	vanilla: string;
	ticking: string;
	held: string;
	stopped: string;
	startAgain: string;
	started: string;
	gapRestart: string;
	gapCrash: string;
	vanillaStop: string;
	vanillaCrash: string;
	label: string;
}
export interface StripNumbers {
	/** A hot restart's freeze, in milliseconds. */
	restart: number;
	/** Seconds until players are back in play after a crash, and the most play a crash rolls back. */
	back: number;
	lost: number;
	/** The most a crash rolls back saving as vanilla does, in seconds. */
	vanillaLost: number;
}

/** A tick's milliseconds, and a lane in cells: a tick's bar and the cell after it, the bars, and those with the connection's line under them. The room over the bars is `--top`, as a phone's has two lines: the lane's name, and what's said of a gap. */
const SLOT = 50, PITCH = 4, BAR = 3, BAR_H = 14, FOOT = BAR_H + 2 + 6, CELL = 2;
const NONE = 0, TICK = 1, LOST = 2, HELD = 3, DOWN = 4;
/** The ticks the lanes are left alone before the page restarts them itself, and from that restart to its starting the lower lane again. */
const IDLE = 180, REVIVE = 50;
/** The ticks that the longest of what's said of a stop, a start and a crash runs over, in any language, and the pixels kept between two of them. */
const STOP_ROOM = 19, START_ROOM = 20, CRASH_ROOM = 43, GAP = 8;

interface Chip {
	id: number;
	lane: number;
	slot: number;
	text: string;
}

export function RestartStrip({ copy, numbers, className }: { copy: StripCopy; numbers: StripNumbers; className?: string }) {
	const box = useRef<HTMLDivElement>(null), cv = useRef<HTMLCanvasElement>(null);
	const chipEls = useRef(new Map<number, HTMLSpanElement>());
	const api = useRef<{ restart(user?: boolean): void; crash(): void; start(text?: string): void; place(): void }>({ restart() {}, crash() {}, start() {}, place() {} });
	const [busy, setBusy] = useState(false);
	const [down, setDown] = useState(false);
	const [chips, setChips] = useState<Chip[]>([]);
	const { intl } = useLocale();

	useEffect(() => {
		const el = box.current, c = cv.current;
		if (!el || !c) return;
		const calm = still(), sec = (v: number) => v.toLocaleString(intl, { maximumFractionDigits: 2 });
		const lanes: number[][] = [[], []], list: Chip[] = [];
		let S: Surface | null = null, top = 0, cap = 0, head = 0, hold = 0, vDown = false, vSince = 0, ids = 0;
		// left alone, the page restarts them itself now and then, and starts the lower lane again a while after
		let raf = 0, on = false, due = 0, live = false, quiet = 0, revive = 0;

		const say = (lane: number, text: string) => {
			list.push({ id: ++ids, lane, slot: head, text });
			setChips([...list]);
		};
		const push = () => {
			lanes[0].push(hold > 0 ? HELD : TICK);
			if (hold > 0 && --hold === 0) setBusy(false);
			lanes[1].push(vDown ? DOWN : TICK);
			head++;
			if (live && revive && head >= revive) {
				revive = 0;
				act.start(copy.started);
			} else if (live && hold === 0 && head - quiet >= Math.min(IDLE, Math.max(100, Math.round(cap * 0.6)))) {
				act.restart();
				revive = head + REVIVE;
			}
			for (const l of lanes) if (l.length > cap) l.splice(0, l.length - cap);
			// what's said of a gap goes with it, off the left edge
			if (list.length && head - list[0].slot > cap + 80) {
				list.shift();
				setChips([...list]);
			}
		};
		const stop = (text: string) => {
			if (vDown) return;
			vDown = true;
			setDown(true);
			say(1, text);
		};
		const act = {
			restart(user = false) {
				if (hold > 0) return;
				hold = Math.max(1, Math.round(numbers.restart / SLOT));
				quiet = head;
				if (user) revive = 0;
				setBusy(user);
				say(0, tpl(copy.gapRestart, { ms: Math.round(numbers.restart).toLocaleString(intl) }));
				stop(copy.vanillaStop);
			},
			crash() {
				if (hold > 0) return;
				const a = lanes[0], b = lanes[1];
				for (let i = a.length - 1, n = Math.round((numbers.lost * 1000) / SLOT); i >= 0 && n > 0 && a[i] === TICK; i--, n--) a[i] = LOST;
				hold = Math.max(1, Math.round((numbers.back * 1000) / SLOT));
				quiet = head;
				revive = 0;
				setBusy(true);
				say(0, tpl(copy.gapCrash, { s: sec(numbers.back), lost: sec(numbers.lost) }));
				if (!vDown) for (let i = b.length - 1, n = Math.min(head - vSince, Math.round((numbers.vanillaLost * 1000) / SLOT)); i >= 0 && n > 0 && b[i] === TICK; i--, n--) b[i] = LOST;
				stop(tpl(copy.vanillaCrash, { lost: sec(numbers.vanillaLost) }));
			},
			start(text = '') {
				if (!vDown) return;
				vDown = false;
				vSince = quiet = head;
				revive = 0;
				setDown(false);
				if (text) say(1, text);
			},
			// the newest first: one that would run into what's said after it isn't shown
			place() {
				if (!S) return;
				const cell = S.px / S.dpr, next = [Infinity, Infinity];
				for (let i = list.length - 1; i >= 0; i--) {
					const ch = list[i], e = chipEls.current.get(ch.id), x = (S.cols - (head - ch.slot) * PITCH) * cell;
					if (!e) continue;
					const fits = x + e.offsetWidth + GAP <= next[ch.lane];
					if (fits) next[ch.lane] = x;
					e.style.transform = `translateX(${x}px)`;
					e.style.visibility = fits ? '' : 'hidden';
				}
			},
		};
		api.current = act;
		const draw = () => {
			if (!S) return;
			const { cols, rows, u32 } = S;
			u32.fill(0);
			const set = (x: number, y: number) => {
				if (x >= 0 && x < cols && y < rows) u32[y * cols + x] = colours().ink32;
			};
			lanes.forEach((lane, l) => {
				const y0 = l * (top + FOOT) + top, line = y0 + BAR_H + 1;
				for (let i = 0; i < lane.length; i++) {
					const x0 = cols - (lane.length - i) * PITCH, s = lane[i];
					if (x0 + PITCH <= 0 || s === NONE) continue;
					if (s === TICK || s === LOST) for (let y = 0; y < BAR_H; y++) for (let x = 0; x < BAR; x++) if (s === TICK || ((x0 + x + y) & 1) === 0) set(x0 + x, y0 + y);
					// the connection: whole while it's held, a dot a tick where there's none
					if (s === DOWN) set(x0 + 1, line);
					else for (let x = 0; x < PITCH; x++) set(x0 + x, line);
				}
			});
			S.flush();
			act.place();
		};

		// The lanes as the page opens: a restart a few seconds ago, and the lower lane started again
		// since. Still, a crash after it too, and on a phone the crash alone. What's said of the last of
		// them has room to its right, and of each before it up to the next.
		const build = () => {
			S = surface(c, CELL);
			top = parseFloat(getComputedStyle(el).getPropertyValue('--top')) / CELL;
			const want = Math.ceil(S.cols / PITCH) + 1;
			if (want === cap) return draw();
			cap = want;
			lanes[0].length = lanes[1].length = list.length = 0;
			head = hold = vSince = quiet = revive = 0;
			vDown = live = false;
			const at = (f: number, last: number) => Math.min(Math.round(cap * f), last);
			const crash = calm ? at(0.7, cap - CRASH_ROOM) : cap;
			const start = at(calm ? 0.4 : 0.72, crash - START_ROOM);
			const restart = at(calm ? 0.25 : 0.55, start - STOP_ROOM);
			for (let i = 0; i < cap; i++) {
				if (i === restart) act.restart();
				if (i === start) act.start(copy.started);
				if (i === crash) act.crash();
				push();
			}
			setChips([...list]);
			setBusy(false);
			live = !calm;
			draw();
		};

		const frame = (now: number) => {
			raf = 0;
			if (!due || now - due > 1000) due = now;
			let moved = false;
			while (now >= due) {
				push();
				due += SLOT;
				moved = true;
			}
			if (moved) draw();
			if (on) raf = requestAnimationFrame(frame);
		};
		const io = new IntersectionObserver(([e]) => {
			on = e.isIntersecting && !calm;
			due = 0;
			if (on && !raf) raf = requestAnimationFrame(frame);
		});
		io.observe(el);
		let w = -1, rid = 0;
		const ro = new ResizeObserver(() => {
			const nw = Math.round(el.getBoundingClientRect().width);
			if (nw === w) return;
			clearTimeout(rid);
			rid = window.setTimeout(build, w < 0 ? 0 : 120);
			w = nw;
		});
		ro.observe(el);
		return () => {
			io.disconnect();
			ro.disconnect();
			cancelAnimationFrame(raf);
			clearTimeout(rid);
		};
	}, [copy, numbers, intl]);

	// once they're on the page: still lanes draw no frame that would place them
	useEffect(() => api.current.place(), [chips]);

	const lane = (l: number, px: string) => `calc((var(--top) + ${FOOT * CELL}px) * ${l} + ${px})`;
	// a lane's name and what it's doing, in the room over its bars, on paper so what's said of a gap passes under it
	const head = 'pointer-events-auto absolute left-0 flex h-6 items-center gap-2.5 bg-paper pr-4 pl-(--side) font-mono text-xs leading-none whitespace-nowrap';
	return (
		<figure className={cn('m-0', className)}>
			<div className="mb-6 grid gap-y-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:items-end lg:gap-x-10">
				<figcaption className="max-w-[62ch] font-mono text-xs leading-normal">{copy.caption}</figcaption>
				<div className="flex flex-wrap gap-2.5 motion-reduce:hidden">
					<Button disabled={busy} onClick={() => api.current.restart(true)} className="font-mono font-medium">
						{copy.restart}
					</Button>
					<Button variant="secondary" disabled={busy} onClick={() => api.current.crash()}>
						{copy.crash}
					</Button>
				</div>
			</div>
			<div ref={box} className="bleed relative overflow-hidden rule-t [--top:44px] sm:[--top:26px]">
				<canvas ref={cv} role="img" aria-label={copy.label} className="block w-full" style={{ height: lane(2, '0px') }} />
				<i className="pointer-events-none absolute inset-x-0 rule-t" style={{ top: lane(1, '0px') }} aria-hidden />
				{chips.map((ch) => (
					<span
						key={ch.id}
						ref={(e) => {
							if (e) chipEls.current.set(ch.id, e);
							else chipEls.current.delete(ch.id);
						}}
						className="pointer-events-none absolute left-0 pl-0.5 font-mono text-[11px] leading-none whitespace-nowrap will-change-transform"
						style={{ top: lane(ch.lane, 'var(--top) - 18px'), transform: 'translateX(-200vw)' }}
					>
						{ch.text}
					</span>
				))}
				<div className="pointer-events-none absolute inset-0">
					<p className={head} style={{ top: 1 }}>
						<b className="font-medium">{copy.calcite}</b>
						<span>{busy ? copy.held : copy.ticking}</span>
					</p>
					<p className={head} style={{ top: lane(1, '1px') }}>
						<b className="font-medium">{copy.vanilla}</b>
						<span>{down ? copy.stopped : copy.ticking}</span>
						{down && (
							<button type="button" className="link motion-reduce:hidden" onClick={() => api.current.start(copy.started)}>
								{copy.startAgain}
							</button>
						)}
					</p>
				</div>
			</div>
		</figure>
	);
}
