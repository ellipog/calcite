'use client';

// The call tree two ways. In the flamegraph a frame's width is its share of the scope you're in,
// and its density is its own time: a frame that only calls others is a dotted outline, and the
// more time a frame spends in itself, the denser its dots, up to solid. Labels on dots sit on a
// block of paper. Click a frame to zoom into it, the scope at the top to step back out.

import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocale } from '@/components/locale-provider';
import { t as tpl } from '@/lib/i18n/client-en';
import { profileNoun } from '@/lib/i18n/profile';
import { profileCharts } from '@/lib/i18n/profile-charts';
import { stepLabel } from '@/lib/i18n/profile-steps';
import { type Locale } from '@/lib/i18n/config';
import { shortId, type ProfileTreeNode } from '@/lib/profile-types';
import { cn } from '@/lib/cn';
import { DataTable, FloatTip, Meter, Search, Seg, TipRow } from './parts';

const ROW = 22, PITCH = 24;
const HEAT = ['border border-dotted border-ink bg-paper', 'tint-12', 'tint-25', 'tint-50', 'tint-75', 'bg-ink'] as const;
type Heat = 0 | 1 | 2 | 3 | 4 | 5;

interface FlameRect {
	node: ProfileTreeNode;
	depth: number;
	x: number;
	w: number;
	path: number[];
}

function layoutFlame(root: ProfileTreeNode, basePath: number[]) {
	const rects: FlameRect[] = [];
	const total = Math.max(1, root.total_ns);
	let maxDepth = 0, maxSelf = 0;
	const walk = (node: ProfileTreeNode, depth: number, x0: number, span: number, path: number[]) => {
		if (span < 0.002) return;
		maxDepth = Math.max(maxDepth, depth);
		maxSelf = Math.max(maxSelf, node.self_ns);
		rects.push({ node, depth, x: x0, w: span, path });
		let x = x0;
		const kids = node.children.map((child, idx) => ({ child, idx })).sort((a, b) => b.child.total_ns - a.child.total_ns);
		for (const { child, idx } of kids) {
			const cw = Math.min(child.total_ns / total, x0 + span - x);
			if (cw >= 0.002) {
				walk(child, depth + 1, x, cw, [...path, idx]);
				x += cw;
			}
		}
	};
	walk(root, 0, 0, 1, basePath);
	return { rects, maxDepth, maxSelf: Math.max(1, maxSelf) };
}

function heatOf(n: ProfileTreeNode, maxSelf: number): Heat {
	if (n.self_ns <= 0 || n.self_ns < n.total_ns * 0.05) return 0;
	const r = n.self_ns / maxSelf;
	return r >= 0.75 ? 5 : r >= 0.45 ? 4 : r >= 0.22 ? 3 : r >= 0.08 ? 2 : 1;
}

function resolvePath(root: ProfileTreeNode, path: number[]) {
	let cur = root;
	const crumbs: { name: string; path: number[] }[] = [{ name: cur.name, path: [] }];
	const acc: number[] = [];
	for (const idx of path) {
		const next = cur.children[idx];
		if (!next) break;
		acc.push(idx);
		cur = next;
		crumbs.push({ name: cur.name, path: [...acc] });
	}
	return { node: cur, crumbs };
}

function nodeName(locale: Locale, name: string) {
	return name.startsWith('level:') ? shortId(name.slice('level:'.length)) : stepLabel(locale, shortId(name));
}

function finds(locale: Locale, name: string, needle: string) {
	return name.toLowerCase().includes(needle) || nodeName(locale, name).toLowerCase().includes(needle);
}

const HeatSwatch = ({ h }: { h: Heat }) => <i aria-hidden className={cn('inline-block size-2.5 flex-none', h === 0 ? HEAT[0] : cn('border border-ink', HEAT[h]))} />;

export function FlamegraphView({ tree, ticks }: { tree: ProfileTreeNode; ticks: number }) {
	const { locale } = useLocale();
	const { label, number, percent, milli } = profileCharts(locale);
	const callsPerTick = (v: number) => number(v, v >= 10 ? 0 : 1);
	const displayName = (name: string) => nodeName(locale, name);
	const [zoomPath, setZoomPath] = useState<number[]>([]);
	const [search, setSearch] = useState('');
	const [mode, setMode] = useState<'both' | 'flame' | 'tree'>('both');
	const [hover, setHover] = useState<{ rect: FlameRect; x: number; y: number; yb: number } | null>(null);
	const [expanded, setExpanded] = useState<Set<string>>(() => new Set(['0', '0.0', '0.0.0', '0.0.1']));
	const [width, setWidth] = useState(0);
	const flameRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		const el = flameRef.current;
		if (!el) return;
		const ro = new ResizeObserver(() => setWidth(el.getBoundingClientRect().width));
		ro.observe(el);
		return () => ro.disconnect();
	}, [mode]);

	const tickDiv = Math.max(1, ticks);
	const tickTotal = Math.max(1, tree.total_ns);
	const { node: focused, crumbs } = useMemo(() => resolvePath(tree, zoomPath), [tree, zoomPath]);
	const { rects, maxDepth, maxSelf } = useMemo(() => layoutFlame(focused, zoomPath), [focused, zoomPath]);
	const scopeTotal = Math.max(1, focused.total_ns);

	const needle = search.trim().toLowerCase();
	const matched = useMemo(() => {
		if (!needle) return null;
		let sum = 0, n = 0;
		const walk = (x: ProfileTreeNode) => {
			if (finds(locale, x.name, needle)) {
				sum += x.total_ns;
				n++;
				return;
			}
			for (const c of x.children) walk(c);
		};
		walk(focused);
		return { n, msTick: sum / 1e6 / tickDiv, pct: (sum / tickTotal) * 100 };
	}, [focused, locale, needle, tickDiv, tickTotal]);

	const toggle = (key: string) =>
		setExpanded((prev) => {
			const next = new Set(prev);
			if (next.has(key)) next.delete(key);
			else next.add(key);
			return next;
		});

	const treeRows: { key: string; cells: React.ReactNode[] }[] = [];
	const addRows = (node: ProfileTreeNode, depth: number, key: string, parentNs: number): boolean => {
		const hit = needle.length > 0 && finds(locale, node.name, needle);
		const hasKids = node.children.length > 0;
		const open = expanded.has(key) || (needle.length > 0 && hasKids);
		const at = treeRows.length;
		let kidsShown = false;
		if (open) {
			[...node.children]
				.sort((a, b) => b.total_ns - a.total_ns)
				.forEach((ch, i) => {
					if (addRows(ch, depth + 1, `${key}.${i}`, node.total_ns)) kidsShown = true;
				});
		}
		if (needle && !hit && !kidsShown) return false;
		const share = (node.total_ns / tickTotal) * 100;
		const calls = node.calls / tickDiv;
		treeRows.splice(at, 0, {
			key,
			cells: [
				<span key="n" className="flex items-center gap-2 whitespace-nowrap" style={{ paddingLeft: depth * 16 }}>
					{hasKids ? (
						<button
							type="button"
							onClick={() => toggle(key)}
							aria-expanded={open}
							aria-label={`${open ? label.collapse : label.expand} ${displayName(node.name)}`}
							className={cn('size-3.5 flex-none rule bg-size-[10px_10px] bg-center bg-no-repeat hover:[border-style:solid]', open ? 'bg-(image:--minus)' : 'bg-(image:--plus)')}
						/>
					) : (
						<span className="size-3.5 flex-none" />
					)}
					<HeatSwatch h={heatOf(node, maxSelf)} />
					<span className={cn(depth === 0 && 'font-medium', hit && 'bg-ink px-1 text-paper')}>{displayName(node.name)}</span>
				</span>,
				<Meter key="s" value={share} label={percent(share)} />,
				percent(parentNs > 0 ? (node.total_ns / parentNs) * 100 : 100),
				<b key="m" className="font-medium text-ink">{number(node.total_ns / 1e6 / tickDiv, 2)}</b>,
				number(node.self_ns / 1e6 / tickDiv, 2),
				node.max_ns > 0 ? number(node.max_ns / 1e6, 2) : '–',
				callsPerTick(calls),
			],
		});
		return true;
	};
	if (mode !== 'flame') addRows(focused, 0, '0', focused.total_ns);

	return (
		<div className="grid min-w-0 grid-cols-1 gap-5">
			<div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
				<nav aria-label={label.scope} className="flex min-w-0 flex-wrap items-center gap-1 font-mono text-[12px] leading-none">
					{crumbs.map((c, i) => {
						const last = i === crumbs.length - 1;
						return (
							<span key={i} className="inline-flex items-center gap-1">
								{i > 0 && <span aria-hidden>/</span>}
								<button
									type="button"
									onClick={() => setZoomPath(c.path)}
									aria-current={last ? 'location' : undefined}
									className={cn('px-1.5 py-1', last ? 'bg-ink text-paper' : 'hover:underline hover:decoration-2 hover:underline-offset-4')}
								>
									{displayName(c.name)}
								</button>
							</span>
						);
					})}
				</nav>
				<div className="flex flex-wrap items-center gap-x-4 gap-y-2">
					<Search value={search} onChange={setSearch} label={label.find} placeholder={label.placeholder} />
					<Seg
						label={label.view}
						value={mode}
						onChange={setMode}
						options={[
							{ value: 'both', label: label.both },
							{ value: 'flame', label: label.flame },
							{ value: 'tree', label: label.tree },
						]}
					/>
				</div>
			</div>

			{matched && (
				<p className="-mt-2 font-mono text-[12px] leading-none tabular-nums">
					{matched.n === 0 ? (
						label.noMatch
					) : (
						<>
							<b className="bg-ink px-1 font-normal text-paper">{number(matched.n)}</b> {profileNoun(locale, matched.n, 'frame', matched.n === 1 ? label.frame : label.frames)} · {number(matched.msTick, 2)} {label.msTick} · {tpl(label.ofTick, { pct: percent(matched.pct) })}
						</>
					)}
				</p>
			)}

			{mode !== 'tree' && (
				<figure className="m-0">
					<div ref={flameRef} className="relative w-full overflow-hidden" style={{ height: (maxDepth + 1) * PITCH - (PITCH - ROW) }}>
						{rects.map((r, i) => {
							const hit = needle.length > 0 && finds(locale, r.node.name, needle);
							const h: Heat = needle ? (hit ? 5 : 0) : heatOf(r.node, maxSelf);
							const px = r.w * (width || 1000);
							const isScope = r.depth === 0;
							return (
								<button
									key={i}
									type="button"
									aria-label={`${displayName(r.node.name)}, ${number(r.node.total_ns / 1e6 / tickDiv, 2)} ${label.msTick}`}
									onClick={() => (isScope ? zoomPath.length > 0 && setZoomPath(crumbs[crumbs.length - 2].path) : setZoomPath(r.path))}
									onPointerMove={(e) => {
										const b = e.currentTarget.getBoundingClientRect();
										setHover({ rect: r, x: e.clientX, y: b.top, yb: b.bottom });
									}}
									onPointerLeave={() => setHover(null)}
									onFocus={(e) => {
										const b = e.currentTarget.getBoundingClientRect();
										setHover({ rect: r, x: b.left + b.width / 2, y: b.top, yb: b.bottom });
									}}
									onBlur={() => setHover(null)}
									className={cn(
										'absolute flex items-center overflow-hidden text-left font-mono text-[11px] leading-none whitespace-nowrap outline-none',
										isScope && zoomPath.length > 0 ? 'cursor-zoom-out' : isScope ? 'cursor-default' : 'cursor-zoom-in',
										HEAT[h],
										h === 5 ? 'text-paper hover:outline-2 hover:-outline-offset-4 hover:outline-paper focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-paper' : 'text-ink hover:outline-2 hover:-outline-offset-2 hover:outline-ink focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink',
									)}
									style={{ left: `${r.x * 100}%`, width: `max(1px, calc(${r.w * 100}% - 2px))`, top: r.depth * PITCH, height: ROW }}
								>
									{px >= 44 && (
										<span className={cn('truncate', h > 0 && h < 5 ? 'mx-1 bg-paper px-1 py-0.5' : 'px-1.5')}>
											{displayName(r.node.name)}
											{px >= 150 && <span className="ml-2 tabular-nums">{number(r.node.total_ns / 1e6 / tickDiv, 2)}</span>}
										</span>
									)}
								</button>
							);
						})}
					</div>
					<figcaption className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 font-mono text-[11px] leading-none">
						<span className="label">{label.ownTime}</span>
						<span className="inline-flex items-center gap-1.5">
							<HeatSwatch h={0} /> {label.none}
						</span>
						<span className="inline-flex items-center gap-1">
							{([1, 2, 3, 4, 5] as const).map((h) => (
								<HeatSwatch key={h} h={h} />
							))}
						</span>
						<span className="tabular-nums">{label.upTo} {number(maxSelf / 1e6 / tickDiv, 2)} {label.msTick}</span>
					</figcaption>
				</figure>
			)}

			{hover && (
				<FloatTip x={hover.x} y={hover.y} yBelow={hover.yb}>
					<b className="mb-1.5 block font-medium">{displayName(hover.rect.node.name)}</b>
					<div className="mb-2 flex items-baseline gap-2 rule-b pb-2 whitespace-nowrap">
						<b className="font-display text-[22px] leading-none font-extrabold tracking-[-0.03em] tabular-nums">{number(hover.rect.node.total_ns / 1e6 / tickDiv, 2)}</b>
						<span>{label.msTick}</span>
						<span className="ml-auto tabular-nums">{tpl(label.ofTick, { pct: percent((hover.rect.node.total_ns / tickTotal) * 100) })}</span>
					</div>
					<div className="grid gap-1">
						<TipRow k={label.ownTime} v={`${number(hover.rect.node.self_ns / 1e6 / tickDiv, 2)} ${milli}`} />
						{zoomPath.length > 0 && <TipRow k={label.ofScope} v={percent((hover.rect.node.total_ns / scopeTotal) * 100)} />}
						<TipRow k={label.callsTick} v={callsPerTick(hover.rect.node.calls / tickDiv)} />
						{hover.rect.node.max_ns > 0 && <TipRow k={label.slowest} v={`${number(hover.rect.node.max_ns / 1e6, 2)} ${milli}`} />}
					</div>
				</FloatTip>
			)}

			{mode !== 'flame' && (
				<DataTable
					cols={[{ label: label.scope }, { label: label.share, num: true }, { label: label.ofParent, num: true }, { label: label.msColumn, num: true }, { label: label.ownMs, num: true }, { label: label.slowest, num: true }, { label: label.calls, num: true }]}
					rows={treeRows}
				/>
			)}
		</div>
	);
}
