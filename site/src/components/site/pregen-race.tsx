'use client';

// Calcite beside C2ME, Paper and vanilla generating the worldgen benchmark's area: four squares of
// the same world from above, a dot a chunk, each filling at the rate that server recorded, in real
// time. The area is the benchmark's own, 128 chunks a side, taken a region file's 32 × 32 chunks
// at a time, as pregen and Chunky go, and within a region in no order, as a server's generator
// threads finish them. Calcite's square is whole in seconds, and the others are still filling.
//
// The clock runs only while the squares are on screen. With reduced motion every square is whole.

import { useEffect, useRef, useState } from 'react';
import { useLocale } from '@/components/locale-provider';
import { PregenPlan } from '@/components/site/pregen-plan';
import { Segmented, Switch } from '@/components/ui/form';
import { threshold } from '@/lib/dither/bayer';
import { live } from '@/lib/dither/ink';
import { still } from '@/lib/dither/motion';
import { hash } from '@/lib/brand/blocks';
import { at, getBlurred, getWorld, WATER } from '@/lib/brand/terrain';
import { DATA } from '@/lib/data';
import { t as tpl } from '@/lib/i18n/client-en';
import { cn } from '@/lib/cn';

export interface RaceCopy {
	unit: string;
	progress: string;
	done: string;
	again: string;
	clock: string;
	caption: string;
	captionPacks: string;
	aria: string;
}

const P = DATA.packs, W = DATA.worldgen;
const SIDE = Math.round(Math.sqrt(P.chunks)), TOTAL = SIDE * SIDE, REGION = 32, ACROSS = SIDE / REGION;
const THREADS = P.calcite.map((r) => r.threads);
const rate = (runs: readonly { threads: number; cps: number }[], n: number) => runs.find((r) => r.threads === n)!.cps;

// When each chunk is made: the regions in rings out from the middle, and a region's chunks in an
// order of their own.
const ORDER = (() => {
	const mid = (ACROSS - 1) / 2, regions: [number, number, number][] = [];
	for (let rz = 0; rz < ACROSS; rz++)
		for (let rx = 0; rx < ACROSS; rx++) regions.push([rx, rz, Math.max(Math.abs(rx - mid), Math.abs(rz - mid)) * 10 + (Math.atan2(rz - mid, rx - mid) + Math.PI) / 7]);
	regions.sort((a, b) => a[2] - b[2]);
	const order = new Int32Array(TOTAL), cells: [number, number][] = [];
	for (let z = 0; z < REGION; z++) for (let x = 0; x < REGION; x++) cells.push([z * REGION + x, hash(x + 71, z + 13)]);
	cells.sort((a, b) => a[1] - b[1]);
	regions.forEach(([rx, rz], r) =>
		cells.forEach(([c], k) => {
			order[(rz * REGION + Math.floor(c / REGION)) * SIDE + rx * REGION + (c % REGION)] = r * REGION * REGION + k;
		}),
	);
	return order;
})();

// The world from above, a cell a chunk: water, its shores, contours and the light on the slopes,
// as the brand's maps are drawn. And what a chunk not yet made shows: the region files' corners.
let MAP: Uint8Array | null = null;
function map() {
	if (MAP) return MAP;
	const { LIT } = getWorld(), HB = getBlurred(), bits = new Uint8Array(TOTAL);
	const ox = 168, oy = 96, sc = 1.9, lev = (h: number) => Math.floor(h / 0.11);
	for (let y = 0; y < SIDE; y++)
		for (let x = 0; x < SIDE; x++) {
			const wx = ox + x * sc, wy = oy + y * sc, h = at(HB, wx, wy), hr = at(HB, wx + sc, wy), hd = at(HB, wx, wy + sc);
			let t;
			if (h < WATER) t = hr >= WATER || hd >= WATER ? 1 : 0.1;
			else if (hr < WATER || hd < WATER) t = 1;
			else if (lev(h) !== lev(hr) || lev(h) !== lev(hd)) t = 0.82;
			else t = 0.05 + 0.6 * (1 - at(LIT, wx, wy)) ** 1.5;
			bits[y * SIDE + x] = t > threshold(x, y, 8) ? 1 : 0;
		}
	return (MAP = bits);
}
const AHEAD = (() => {
	const bits = new Uint8Array(TOTAL);
	for (let y = 0; y < SIDE; y++) for (let x = 0; x < SIDE; x++) bits[y * SIDE + x] = x % 8 === 3 && y % 8 === 3 ? 1 : 0;
	return bits;
})();

export function PregenRace({ copy, packsLabel, className }: { copy: RaceCopy; packsLabel: string; className?: string }) {
	const [threads, setThreads] = useState(32);
	const [packs, setPacks] = useState(false);
	const [run, setRun] = useState(0);
	const { dict, intl } = useLocale();
	const bc = dict.benchCharts;
	const box = useRef<HTMLDivElement>(null), clock = useRef<HTMLSpanElement>(null);
	const cvs = useRef<(HTMLCanvasElement | null)[]>([]), notes = useRef<(HTMLSpanElement | null)[]>([]);

	const rows = packs
		? [
				{ name: 'Calcite', v: rate(P.calcite, threads) },
				{ name: 'C2ME', v: rate(P.c2me, threads) },
				{ name: 'Paper', v: rate(P.paper, threads) },
				{ name: bc.vanilla, v: rate(P.vanilla, threads) },
			]
		: [
				{ name: 'Calcite', v: rate(W.runs, threads) },
				{ name: 'Pumpkin', v: rate(W.pumpkin, threads) },
				{ name: 'C2ME', v: rate(W.c2me, threads) },
				{ name: 'Paper', v: rate(W.paper, threads) },
				{ name: bc.vanilla, v: rate(W.vanilla, threads) },
			];
	const lead = rows[0].v / Math.max(...rows.slice(1).map((r) => r.v));
	const n0 = (v: number) => Math.round(v).toLocaleString(intl);
	const rates = rows.map((r) => r.v).join(' ');

	useEffect(() => {
		const el = box.current;
		if (!el) return;
		const cps = rates.split(' ').map(Number), calm = still();
		cvs.current.length = cps.length;
		notes.current.length = cps.length;
		// One pixel per chunk. CSS scales the maps together, including between integer zoom levels.
		const img = new ImageData(SIDE, SIDE), u32 = new Uint32Array(img.data.buffer);
		// Reset reused canvases and notes immediately so toggling packs never leaves stale output.
		if (!calm) {
			for (let k = 0; k < TOTAL; k++) u32[k] = AHEAD[k] ? live().ink32 : 0;
			for (let i = 0; i < cps.length; i++) {
				const c = cvs.current[i], note = notes.current[i];
				if (c) c.getContext('2d')!.putImageData(img, 0, 0);
				if (note) note.textContent = '\u00a0';
			}
			if (clock.current) clock.current.textContent = '';
		}
		const was = cps.map(() => -1);
		let raf = 0, on = false, last = 0, elapsed = 0, world: Uint8Array | null = null;

		const paint = () => {
			if (!world) return;
			let whole = true;
			cps.forEach((v, i) => {
				const n = calm ? TOTAL : Math.min(TOTAL, Math.floor(v * elapsed)), c = cvs.current[i], note = notes.current[i];
				if (n < TOTAL) whole = false;
				if (n === was[i] || !c) return;
				was[i] = n;
				for (let k = 0; k < TOTAL; k++) u32[k] = (ORDER[k] < n ? world![k] : AHEAD[k]) ? live().ink32 : 0;
				c.getContext('2d')!.putImageData(img, 0, 0);
				if (note) note.textContent = n < TOTAL ? tpl(copy.progress, { n: n.toLocaleString(intl), total: TOTAL.toLocaleString(intl) }) : tpl(copy.done, { total: TOTAL.toLocaleString(intl), s: (TOTAL / v).toLocaleString(intl, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) });
			});
			if (clock.current) clock.current.textContent = calm ? '' : tpl(copy.clock, { s: Math.min(elapsed, TOTAL / Math.min(...cps)).toLocaleString(intl, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) });
			return whole;
		};
		const frame = (now: number) => {
			raf = 0;
			elapsed += last ? Math.min(0.25, (now - last) / 1000) : 0;
			last = now;
			if (!paint() && on) raf = requestAnimationFrame(frame);
		};
		const io = new IntersectionObserver(
			([e]) => {
				on = e.isIntersecting;
				if (!on) return;
				world ??= map();
				last = 0;
				if (!raf) raf = requestAnimationFrame(frame);
			},
			{ threshold: 0.25 },
		);
		io.observe(el);
		return () => {
			io.disconnect();
			cancelAnimationFrame(raf);
		};
	}, [rates, run, intl, copy]);

	const th = tpl(threads === 1 ? bc.threadsOne : bc.threadsMany, { n: threads });
	return (
		<div className={cn('m-0', className)}>
			<div className="mb-6 flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
				<div className="flex flex-wrap items-end gap-x-8 gap-y-4">
					<Segmented label={bc.threadsLabel} name="pregen-threads" options={THREADS.map(String)} value={String(threads)} onChange={(v) => setThreads(+v)} />
					<Switch checked={packs} onChange={(e) => setPacks(e.currentTarget.checked)} className="pb-1.5">
						<span>
							<span className="font-medium">{packsLabel}</span> <span className="font-mono text-xs">{P.packs.join(' & ')}</span>
						</span>
					</Switch>
				</div>
				<p className="flex flex-wrap items-center gap-x-6 gap-y-2 font-mono text-xs leading-none" aria-live="off">
					<span>
						{th} · {tpl(bc.nextFastest, { x: lead.toLocaleString(intl, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) })}
					</span>
					<span ref={clock} className="tabular-nums" />
					<button type="button" className="link" onClick={() => setRun((r) => r + 1)}>
						{copy.again}
					</button>
				</p>
			</div>
			<div ref={box} className="bleed rule-t rule-b">
				<div className={cn('wrap grid grid-cols-2 gap-x-8', packs ? 'lg:grid-cols-4 lg:gap-x-12' : 'sm:grid-cols-3 lg:grid-cols-5 lg:gap-x-8')}>
					{rows.map((r, i) => (
						<div key={r.name} className={cn('min-w-0 py-7 lg:py-9', packs && i >= 2 && 'max-lg:rule-t', !packs && i >= 2 && 'max-sm:rule-t', !packs && i >= 3 && 'sm:max-lg:rule-t')}>
							<div>
								<canvas
									width={SIDE}
									height={SIDE}
									ref={(c) => {
										cvs.current[i] = c;
									}}
									role="img"
									aria-label={tpl(copy.aria, { name: r.name, v: n0(r.v), threads: th })}
									className="block aspect-square w-full max-w-[512px] [image-rendering:pixelated]"
								/>
							</div>
							<span className={cn('label mt-5 block leading-none', i === 0 && 'font-medium')}>{r.name}</span>
							<b className={cn('mt-3 mb-2.5 block font-display leading-none font-extrabold tracking-[-0.035em] whitespace-nowrap tabular-nums', packs ? 'text-[clamp(36px,3.8vw,80px)]' : 'text-[clamp(30px,3.1vw,64px)]')}>{n0(r.v)}</b>
							<span className="block font-mono text-xs leading-normal">
								{copy.unit}
								<span
									ref={(s) => {
										notes.current[i] = s;
									}}
									className="block tabular-nums"
								>
									&nbsp;
								</span>
							</span>
						</div>
					))}
				</div>
			</div>
			<p className="mt-5 max-w-[96ch] font-mono text-xs leading-normal">{packs ? copy.captionPacks : copy.caption}</p>
			<PregenPlan threads={threads} packs={packs} />
		</div>
	);
}
