'use client';

// Each day's shares, stacked to the full height, so the bands move as the shares do. Every band is
// one level of the 8×8 matrix, with a cell of ink along its top and a cell of paper over that.
// Picking a band, its name or a model in the full list shows the pull requests made with it.

import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocale } from '@/components/locale-provider';
import { ModelLogo } from '@/components/site/model-logo';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/cn';
import { threshold } from '@/lib/dither/bayer';
import { surface, type Surface } from '@/lib/dither/canvas';
import { still, useSized } from '@/lib/dither/motion';
import { modelBands, modelName, type ModelPulls } from '@/lib/github';
import { t as tpl } from '@/lib/i18n/client-en';
import type { GithubDict } from '@/lib/i18n/github';
import { SITE } from '@/lib/site';

/** The bands' levels from the bottom up, and the tint utility that draws the same one. */
const LEVELS = [
	[1, 'bg-ink'],
	[0.5, 'tint-50'],
	[0.25, 'tint-25'],
	[0.75, 'tint-75'],
	[0.12, 'tint-12'],
	[0.38, 'tint-38'],
	[0.62, 'tint-62'],
] as const;

export interface ShareDay {
	day: string;
	/** The day as it's shown under the chart. */
	label: string;
	/** Pull requests by model. */
	models: Record<string, number>;
}

const STEPS = 20, LEFT = 46, TOP = 8, BOTTOM = 28, GAP = 20;
/** The room for the names beside the chart, where it's wide enough to have them. */
const NAMES = 236;
/** The bands with a model of their own, before one is picked from the rest. */
const MOST_MODELS = 5;
/** A list of models longer than this can be searched. */
const SEARCHED = 8;
const FIRST_PULLS = 20;

/** Where day `t`, which may lie between two days, is between them: the first one, and how far along its curve. */
const between = (t: number, last: number) => {
	const i = Math.min(Math.floor(t), Math.max(0, last - 1)), f = t - i;
	return { i, e: f * f * (3 - 2 * f) };
};

export function ModelShare({ days, counts, texts, away }: { days: ShareDay[]; counts: Record<string, number>; texts: GithubDict['models']; away: string }) {
	const { intl } = useLocale();
	const box = useRef<HTMLDivElement>(null), cv = useRef<HTMLCanvasElement>(null);
	const S = useRef<Surface | null>(null), shown = useRef(0);
	const [size, setSize] = useState({ w: 0, h: 0 });
	const [at, setAt] = useState<number | null>(null);
	/** The band pointed at, the model picked, and whether every model is listed. */
	const [over, setOver] = useState<number | null>(null);
	const [picked, setPicked] = useState<string | null>(null);
	const [all, setAll] = useState(false);

	const { bands, shares } = useMemo(() => modelBands(days, MOST_MODELS, picked), [days, picked]);
	const nameOf = (m: string | null) => (m === null ? texts.other : m === 'none' ? texts.none : modelName(m));
	const percent = (v: number) => {
		const p = (n: number) => n.toLocaleString(intl, { style: 'percent', maximumFractionDigits: 0 });
		return v > 0 && v < 0.01 ? `<${p(0.01)}` : p(v);
	};
	const last = days.length - 1;
	const right = size.w >= 640 ? NAMES : 0;
	const plot = { w: Math.max(1, size.w - LEFT - right), h: Math.max(1, size.h - TOP - BOTTOM) };
	const x = (i: number) => LEFT + (last ? (i / last) * plot.w : plot.w / 2);
	const pickedBand = picked === null ? -1 : bands.indexOf(picked);
	const lit = over !== null && over < bands.length ? over : pickedBand >= 0 ? pickedBand : null;

	const choose = (m: string | null) => {
		if (m === null) setAll(!all);
		else setPicked(m === picked ? null : m);
		// the bands may move
		setOver(null);
	};

	const paint = () => {
		const s = S.current;
		if (!s) return;
		const { cols, rows } = s, dot = s.w / cols, bits = new Uint8Array(cols * rows);
		const wide = s.w >= 640 ? NAMES : 0;
		const L = Math.round(LEFT / dot), R = cols - Math.round(wide / dot), T = Math.round(TOP / dot), B = rows - Math.round(BOTTOM / dot);
		const upTo = L + (R - L) * shown.current;
		const levels = bands.map((_, k) => {
			const level = LEVELS[k % LEVELS.length][0];
			return lit === null ? level : k === lit ? Math.max(level, 0.5) : level * 0.15;
		});
		for (let cx = L; cx < Math.min(R, upTo); cx++) {
			const { i, e } = between(last ? ((cx - L) / Math.max(1, R - L - 1)) * last : 0, last);
			const a = shares[i], b = shares[Math.min(i + 1, last)];
			let sum = 0;
			for (let k = 0; k < bands.length; k++) {
				const lo = Math.round(B - sum * (B - T));
				sum += a[k] + (b[k] - a[k]) * e;
				const hi = Math.round(B - sum * (B - T));
				for (let y = hi; y < lo; y++) {
					const edge = y - hi;
					bits[y * cols + cx] = edge === 0 && lo - hi > 1 ? 0 : edge === 1 ? 1 : levels[k] > threshold(cx, y) ? 1 : 0;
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
	useEffect(() => draw.current(), [lit, bands]);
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

	/** What the pointer is on: a name beside the chart, or a day and the band there. */
	const pointed = (e: React.MouseEvent): { day: number | null; band: number | null } => {
		const name = (e.target as Element).closest<HTMLElement>('[data-band]');
		if (name) return { day: null, band: Number(name.dataset.band) };
		const r = box.current!.getBoundingClientRect(), px = e.clientX - r.left - LEFT, v = 1 - (e.clientY - r.top - TOP) / plot.h;
		if (px > plot.w) return { day: null, band: null };
		const t = Math.max(0, px / plot.w) * last, day = Math.round(t);
		if (px < 0 || v < 0 || v > 1) return { day, band: null };
		const { i, e: f } = between(t, last), a = shares[i], b = shares[Math.min(i + 1, last)];
		let sum = 0;
		const band = bands.findIndex((_, k) => (sum += a[k] + (b[k] - a[k]) * f) >= v);
		return { day, band: band < 0 ? bands.length - 1 : band };
	};

	// the names beside the last day, each at the middle of its band, moved apart where they'd touch
	const ends: { k: number; y: number }[] = [];
	let sum = 0;
	for (let k = 0; k < bands.length; k++) {
		const v = shares[last][k];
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
				aria-label={`${texts.title}, ${days[last].label}: ${bands.map((m, k) => `${nameOf(m)} ${percent(shares[last][k])}`).join(', ')}`}
				className={cn('relative h-[340px] md:h-[420px]', over !== null && 'cursor-pointer')}
				onPointerMove={(e) => {
					const p = pointed(e);
					setAt(p.day);
					setOver(p.band);
				}}
				onPointerLeave={() => {
					setAt(null);
					setOver(null);
				}}
				onClick={(e) => {
					const { band } = pointed(e);
					if (band !== null) choose(bands[band]);
				}}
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
									<span key={d.day} className={cn('absolute pt-2', i === last && last > 0 ? '-translate-x-full' : i === 0 && last > 0 ? '' : '-translate-x-1/2')} style={{ left: x(i), top: size.h - BOTTOM + 2 }}>
										{d.label}
									</span>
								),
						)}
						{right > 0 &&
							ends.map(({ k, y }) => (
								<span key={k} data-band={k} className="pointer-events-auto absolute -translate-y-1/2 py-0.5 pl-3 text-[13px]" style={{ left: size.w - right, top: y }}>
									<span className={cn('-mx-1 flex items-center gap-2 px-1', k === lit && 'bg-ink text-paper')}>
										{bands[k] !== null && bands[k] !== 'none' && <ModelLogo model={bands[k]} />}
										{nameOf(bands[k])} <b className="font-medium">{percent(shares[last][k])}</b>
									</span>
								</span>
							))}
						{at !== null && <i className="absolute w-0.5 bg-ink outline-2 outline-paper" style={{ left: x(at) - 1, top: TOP, height: plot.h }} />}
					</div>
				)}
			</div>
			<div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[13px] leading-none">
				<b className="mr-2 min-w-[7ch] font-medium">{days[day].label}</b>
				{bands.map((m, k) => (
					<button
						key={m ?? ''}
						type="button"
						aria-pressed={m === null ? undefined : m === picked}
						aria-expanded={m === null ? all : undefined}
						className={cn('-ml-1 flex cursor-pointer items-center gap-2 px-1 py-1.5', k === lit && 'bg-ink text-paper')}
						onPointerEnter={(e) => e.pointerType === 'mouse' && setOver(k)}
						onPointerLeave={() => setOver(null)}
						onClick={() => choose(m)}
					>
						<span aria-hidden className="bg-paper">
							<i className={cn('block size-4 border border-ink', LEVELS[k % LEVELS.length][1])} />
						</span>
						{nameOf(m)} <b className="min-w-[4ch] text-left font-medium tabular-nums">{percent(shares[day][k])}</b>
						{m === null && <span aria-hidden>{all ? '−' : '+'}</span>}
					</button>
				))}
			</div>
			{all && <ModelList days={days} counts={counts} picked={picked} texts={texts} nameOf={nameOf} choose={choose} />}
			{picked !== null && <PullList key={picked} model={picked} name={nameOf(picked)} count={counts[picked] ?? 0} texts={texts} away={away} />}
		</div>
	);
}

function ModelList({ days, counts, picked, texts, nameOf, choose }: { days: ShareDay[]; counts: Record<string, number>; picked: string | null; texts: GithubDict['models']; nameOf: (m: string) => string; choose: (m: string) => void }) {
	const { intl } = useLocale();
	const [query, setQuery] = useState('');
	const models = useMemo(() => {
		const ids = new Set([...Object.keys(counts), ...days.flatMap((d) => Object.keys(d.models))]);
		return [...ids].sort((a, b) => (counts[b] ?? 0) - (counts[a] ?? 0) || (a < b ? -1 : 1));
	}, [days, counts]);
	const words = query.toLowerCase().split(/\s+/).filter(Boolean);
	// `opus 5.6` and `opus-5-6` both find Claude Opus 5.6
	const found = models.filter((m) => words.every((w) => `${m} ${nameOf(m).toLowerCase()}`.includes(w)));
	return (
		<div className="mt-8">
			{models.length > SEARCHED && (
				<input type="search" aria-label={texts.search} placeholder={texts.search} value={query} maxLength={60} onChange={(e) => setQuery(e.target.value)} className="mb-4 w-full max-w-[340px] rule px-3 py-2 text-sm" />
			)}
			{found.length === 0 && <p className="text-sm">{texts.nothing}</p>}
			<ul className="grid max-h-[420px] grid-cols-1 gap-x-10 overflow-y-auto sm:grid-cols-2 lg:grid-cols-3">
				{found.map((m) => (
					<li key={m} className="rule-b">
						<button type="button" aria-pressed={m === picked} onClick={() => choose(m)} className={cn('flex w-full cursor-pointer items-center gap-3 px-2 py-2.5 text-left font-mono text-[13px] leading-tight', m === picked ? 'bg-ink text-paper' : 'hover:underline')}>
							{m !== 'none' && <ModelLogo model={m} className={cn(m !== picked && 'text-ink')} />}
							<span className="min-w-0 flex-1 truncate">{nameOf(m)}</span>
							<b className="font-medium tabular-nums">{(counts[m] ?? 0).toLocaleString(intl)}</b>
						</button>
					</li>
				))}
			</ul>
		</div>
	);
}

function PullList({ model, name, count, texts, away }: { model: string; name: string; count: number; texts: GithubDict['models']; away: string }) {
	const { intl } = useLocale();
	const [limit, setLimit] = useState(FIRST_PULLS);
	const [got, setGot] = useState<ModelPulls | null>(null);
	const [failed, setFailed] = useState(false);
	// asked again when the page's own count changes, as after a merge
	useEffect(() => {
		const stop = new AbortController();
		fetch(`/api/github/pulls?model=${encodeURIComponent(model)}&limit=${limit}`, { signal: stop.signal })
			.then(async (r) => {
				if (!r.ok) throw new Error(`${r.status}`);
				const pulls = (await r.json()) as ModelPulls;
				setGot(pulls);
				setFailed(false);
			})
			.catch(() => {
				if (!stop.signal.aborted) setFailed(true);
			});
		return () => stop.abort();
	}, [model, limit, count]);
	const total = got?.total ?? count;
	return (
		<section aria-label={name} aria-busy={!got && !failed} className="mt-10">
			<div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
				<h3 className="flex items-center gap-2.5 font-display text-2xl leading-tight font-bold">
					{model !== 'none' && <ModelLogo model={model} className="size-5" />}
					{name}
				</h3>
				<span className="font-mono text-[13px]">{tpl(texts.merged, { n: total.toLocaleString(intl) })}</span>
			</div>
			{failed && <p className="mt-4 text-sm">{away}</p>}
			<ol className="mt-3">
				{got?.pulls.map((p) => (
					<li key={p.number} className="rule-b">
						<a href={`${SITE.github}/pull/${p.number}`} className="group flex items-baseline gap-x-4 py-2.5 text-[15px] leading-snug">
							<span className="w-[6ch] shrink-0 font-mono text-[13px] tabular-nums">#{p.number}</span>
							<span className="min-w-0 flex-1 group-hover:underline">{p.title}</span>
							<span className="shrink-0 font-mono text-[13px] max-sm:hidden">{p.login}</span>
							<time dateTime={new Date(p.merged * 1000).toISOString()} className="w-[8ch] shrink-0 text-right font-mono text-[13px]">
								{new Date(p.merged * 1000).toLocaleDateString(intl, { day: 'numeric', month: 'short', timeZone: 'UTC' })}
							</time>
						</a>
					</li>
				))}
			</ol>
			{got && got.pulls.length < got.total && (
				<Button variant="secondary" size="sm" className="mt-5" onClick={() => setLimit(limit * 3)}>
					{texts.more}
				</Button>
			)}
		</section>
	);
}
