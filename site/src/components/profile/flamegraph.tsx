'use client';

import { useMemo, useState } from 'react';
import { PHASE_META, shortId, type PhaseId, type ProfileTreeNode } from '@/lib/profile-types';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/cn';

interface FlameRect {
	node: ProfileTreeNode;
	depth: number;
	x: number; // 0..1
	w: number; // 0..1
	path: number[];
	color: string;
}

function colorForFrame(name: string, depth: number): string {
	if (name in PHASE_META) return PHASE_META[name as PhaseId].color;
	if (name.startsWith('level:')) return '#1a2766';
	const palette = ['#1838d0', '#0868c8', '#006e7a', '#3d3bc9', '#4a5689', '#5373e6'];
	let h = depth * 31;
	for (let i = 0; i < name.length; i++) h = (h * 33 + name.charCodeAt(i)) >>> 0;
	return palette[h % palette.length];
}

function layoutFlame(root: ProfileTreeNode, basePath: number[]): { rects: FlameRect[]; maxDepth: number } {
	const rects: FlameRect[] = [];
	const rootTotal = Math.max(1, root.total_ns);
	let maxDepth = 0;

	const walk = (node: ProfileTreeNode, depth: number, x0: number, span: number, path: number[]) => {
		if (span < 0.0025) return;
		if (depth > maxDepth) maxDepth = depth;
		rects.push({
			node,
			depth,
			x: x0,
			w: span,
			path,
			color: colorForFrame(node.name, depth),
		});
		let curX = x0;
		const sorted = node.children
			.map((child, idx) => ({ child, idx }))
			.sort((a, b) => b.child.total_ns - a.child.total_ns);
		for (const { child, idx } of sorted) {
			const cw = (child.total_ns / rootTotal) * 1;
			const clamped = Math.min(cw, x0 + span - curX);
			if (clamped >= 0.0025) {
				walk(child, depth + 1, curX, clamped, [...path, idx]);
				curX += clamped;
			}
		}
	};

	walk(root, 0, 0, 1, basePath);
	return { rects, maxDepth };
}

function resolvePath(root: ProfileTreeNode, path: number[]): { node: ProfileTreeNode; crumbs: { name: string; path: number[] }[] } {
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

function displayName(name: string): string {
	if (name.startsWith('level:')) return `level:${shortId(name.slice('level:'.length))}`;
	return shortId(name);
}

export function FlamegraphView({ tree, ticks }: { tree: ProfileTreeNode; ticks: number }) {
	const [zoomPath, setZoomPath] = useState<number[]>([]);
	const [search, setSearch] = useState('');
	const [mode, setMode] = useState<'both' | 'flame' | 'tree'>('both');
	const [hover, setHover] = useState<{ rect: FlameRect; x: number; y: number } | null>(null);
	const [expanded, setExpanded] = useState<Set<string>>(() => new Set(['0', '0.0', '0.1', '0.0.0', '0.0.1']));

	const tickDiv = Math.max(1, ticks);
	const rootTotal = Math.max(1, tree.total_ns);
	const { node: focused, crumbs } = useMemo(() => resolvePath(tree, zoomPath), [tree, zoomPath]);
	const { rects, maxDepth } = useMemo(() => layoutFlame(focused, zoomPath), [focused, zoomPath]);

	const needle = search.trim().toLowerCase();
	const matchedShare = useMemo(() => {
		if (!needle) return null;
		let sum = 0;
		const walk = (n: ProfileTreeNode) => {
			if (n.name.toLowerCase().includes(needle)) {
				sum += n.total_ns;
				return; // avoid double counting children of an already matched node
			}
			for (const c of n.children) walk(c);
		};
		walk(focused);
		return {
			msPerTick: sum / 1e6 / tickDiv,
			pct: (sum / rootTotal) * 100,
		};
	}, [focused, needle, tickDiv, rootTotal]);

	const toggleRow = (key: string) => {
		setExpanded((prev) => {
			const next = new Set(prev);
			if (next.has(key)) next.delete(key);
			else next.add(key);
			return next;
		});
	};

	const rowH = 28;
	const svgH = Math.max(140, (maxDepth + 1) * (rowH + 2) + 12);

	const renderTreeRows = (node: ProfileTreeNode, depth: number, key: string, parentNs: number): React.ReactNode[] => {
		const isMatch = !needle || node.name.toLowerCase().includes(needle);
		const hasKids = node.children.length > 0;
		const isOpen = expanded.has(key) || (needle.length > 0 && hasKids);
		const pctTick = (node.total_ns / rootTotal) * 100;
		const pctParent = parentNs > 0 ? (node.total_ns / parentNs) * 100 : 100;
		const msTick = node.total_ns / 1e6 / tickDiv;
		const callsTick = node.calls / tickDiv;

		const childNodes = isOpen
			? [...node.children]
					.sort((a, b) => b.total_ns - a.total_ns)
					.flatMap((ch, i) => renderTreeRows(ch, depth + 1, `${key}.${i}`, node.total_ns))
			: [];

		if (needle && !isMatch && childNodes.length === 0) return [];

		return [
			<tr key={key} className={cn('rule-b', isMatch && needle && 'bg-ink/8 font-medium')}>
				<td className="py-2 pr-3 font-mono text-xs text-deep" style={{ paddingLeft: `${depth * 18 + 8}px` }}>
					<div className="flex items-center gap-1.5">
						{hasKids ? (
							<button
								type="button"
								onClick={() => toggleRow(key)}
								className="inline-flex size-4 flex-none items-center justify-center border border-ink font-mono text-[10px] leading-none text-ink hover:bg-ink hover:text-paper"
								aria-label={isOpen ? 'Collapse' : 'Expand'}
							>
								{isOpen ? '-' : '+'}
							</button>
						) : (
							<span className="inline-block size-4 flex-none" />
						)}
						<i className="inline-block size-2 flex-none" style={{ background: colorForFrame(node.name, depth) }} />
						<span className={cn(depth === 0 && 'font-bold text-ink')}>{displayName(node.name)}</span>
					</div>
				</td>
				<td className="py-2 pr-3 text-right font-mono text-xs tabular-nums">
					<div className="inline-flex items-center gap-2">
						<span className="inline-block h-2 w-16 bg-paper rule">
							<i className="block h-full bg-ink" style={{ width: `${Math.min(100, pctTick)}%` }} />
						</span>
						<span className="w-12 text-ink">{pctTick.toFixed(1)}%</span>
					</div>
				</td>
				<td className="py-2 pr-3 text-right font-mono text-xs text-soft tabular-nums">{pctParent.toFixed(1)}%</td>
				<td className="py-2 pr-3 text-right font-mono text-xs font-medium text-ink tabular-nums">{msTick.toFixed(2)} ms</td>
				<td className="py-2 pr-3 text-right font-mono text-xs text-soft tabular-nums">
					{node.max_ns > 0 ? `${(node.max_ns / 1e6).toFixed(2)} ms` : '-'}
				</td>
				<td className="py-2 pr-2 text-right font-mono text-xs text-soft tabular-nums">
					{callsTick >= 10 ? Math.round(callsTick).toLocaleString() : callsTick.toFixed(1)}
				</td>
			</tr>,
			...childNodes,
		];
	};

	return (
		<div className="grid gap-5">
			<div className="flex flex-wrap items-center justify-between gap-3">
				<div className="flex flex-wrap items-center gap-1.5 font-mono text-xs">
					{crumbs.map((c, i) => (
						<span key={i} className="inline-flex items-center gap-1.5">
							{i > 0 && <span className="text-soft">/</span>}
							<button
								type="button"
								onClick={() => setZoomPath(c.path)}
								className={cn(
									'px-1.5 py-0.5',
									i === crumbs.length - 1 ? 'bg-ink text-paper' : 'rule text-ink hover:bg-ink hover:text-paper',
								)}
							>
								{displayName(c.name)}
							</button>
						</span>
					))}
					{zoomPath.length > 0 && (
						<Button size="sm" variant="secondary" onClick={() => setZoomPath([])} className="ml-2">
							Reset zoom
						</Button>
					)}
				</div>

				<div className="flex flex-wrap items-center gap-2">
					<input
						type="search"
						value={search}
						onChange={(e) => setSearch(e.target.value)}
						placeholder="Filter frame (villager, hopper...)"
						className="rule bg-paper px-2.5 py-1.5 font-mono text-xs text-deep placeholder:text-faint focus:border-solid focus:outline-none"
					/>
					{matchedShare && (
						<span className="rule px-2 py-1 font-mono text-xs text-ink tabular-nums">
							{matchedShare.msPerTick.toFixed(2)} ms/t ({matchedShare.pct.toFixed(1)}%)
						</span>
					)}
					<div className="inline-flex rule">
						{(['both', 'flame', 'tree'] as const).map((m) => (
							<button
								key={m}
								type="button"
								onClick={() => setMode(m)}
								className={cn(
									'px-2.5 py-1.5 font-mono text-xs capitalize',
									mode === m ? 'bg-ink text-paper' : 'text-ink hover:tint-12',
								)}
							>
								{m}
							</button>
						))}
					</div>
				</div>
			</div>

			{(mode === 'both' || mode === 'flame') && (
				<div className="relative rule bg-paper p-3">
					<div className="relative w-full overflow-hidden" style={{ height: `${svgH}px` }}>
						{rects.map((r, i) => {
							const isHit = needle.length > 0 && r.node.name.toLowerCase().includes(needle);
							const dimmed = needle.length > 0 && !isHit;
							const pct = (r.node.total_ns / rootTotal) * 100;
							const msTick = r.node.total_ns / 1e6 / tickDiv;
							const label = `${displayName(r.node.name)} (${msTick.toFixed(2)} ms · ${pct.toFixed(1)}%)`;
							return (
								<button
									key={i}
									type="button"
									onClick={() => setZoomPath(r.path)}
									onMouseMove={(e) => setHover({ rect: r, x: e.clientX, y: e.clientY })}
									onMouseLeave={() => setHover(null)}
									className={cn(
										'absolute flex items-center overflow-hidden border border-paper px-1.5 text-left font-mono text-[11px] leading-none whitespace-nowrap text-paper hover:brightness-110',
										dimmed && 'opacity-30',
										isHit && 'outline-2 outline-ink',
									)}
									style={{
										left: `${r.x * 100}%`,
										width: `${r.w * 100}%`,
										top: `${r.depth * (rowH + 2)}px`,
										height: `${rowH}px`,
										background: isHit ? '#9c2c2c' : r.color,
									}}
								>
									{r.w > 0.055 && <span className="truncate">{label}</span>}
								</button>
							);
						})}
					</div>

					{hover && (
						<div
							className="pointer-events-none fixed z-[60] -translate-x-1/2 -translate-y-[calc(100%+14px)] border border-ink bg-paper px-3 py-2 font-mono text-xs whitespace-nowrap"
							style={{ left: hover.x, top: hover.y }}
						>
							<div className="font-medium text-ink">{displayName(hover.rect.node.name)}</div>
							<div className="mt-1 grid gap-0.5 text-[11px] text-deep tabular-nums">
								<div>
									{(hover.rect.node.total_ns / 1e6 / tickDiv).toFixed(3)} ms/tick ({((hover.rect.node.total_ns / rootTotal) * 100).toFixed(2)}% of tick)
								</div>
								<div>
									Self: {(hover.rect.node.self_ns / 1e6 / tickDiv).toFixed(3)} ms/tick · Calls/tick: {(hover.rect.node.calls / tickDiv).toFixed(1)}
								</div>
								{hover.rect.node.max_ns > 0 && <div>Peak: {(hover.rect.node.max_ns / 1e6).toFixed(2)} ms</div>}
							</div>
						</div>
					)}
				</div>
			)}

			{(mode === 'both' || mode === 'tree') && (
				<div className="overflow-x-auto rule">
					<table className="w-full border-collapse">
						<thead>
							<tr className="border-b border-ink bg-paper">
								<th className="label py-2.5 pl-2 text-left font-normal">Scope</th>
								<th className="label py-2.5 pr-3 text-right font-normal">% Tick</th>
								<th className="label py-2.5 pr-3 text-right font-normal">% Parent</th>
								<th className="label py-2.5 pr-3 text-right font-normal">ms / tick</th>
								<th className="label py-2.5 pr-3 text-right font-normal">Max</th>
								<th className="label py-2.5 pr-2 text-right font-normal">Calls / tick</th>
							</tr>
						</thead>
						<tbody>{renderTreeRows(focused, 0, '0', focused.total_ns)}</tbody>
					</table>
				</div>
			)}
		</div>
	);
}
