'use client';

// Where the tick goes on the map. One cell is one chunk, north up; the denser its dots, the more
// it costs, and a chunk with nothing recorded is a registration dot. Arrow keys move the cursor,
// and the chunk under it can be copied as a /tp.

import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocale } from '@/components/locale-provider';
import { t as tpl } from '@/lib/i18n/client-en';
import { profileCharts } from '@/lib/i18n/profile-charts';
import { shortId, type ProfileChunkRow } from '@/lib/profile-types';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/overlay';
import { cn } from '@/lib/cn';
import { coord, DataTable, Empty, FloatTip, Meter, Seg, TipRow } from './parts';

type Metric = 'time' | 'entities' | 'be';

const AXIS_L = 34, AXIS_T = 18;
const LEVELS = ['tint-12', 'tint-25', 'tint-50', 'tint-75', 'bg-ink'] as const;
const STEPS = [0, 0.1, 0.25, 0.5, 0.75] as const;
const REACH = 18;

const valueOf = (c: ProfileChunkRow, m: Metric) => (m === 'time' ? c.total_ns : m === 'entities' ? c.entities : c.block_entities);
const levelOf = (r: number) => (r >= 0.75 ? 4 : r >= 0.5 ? 3 : r >= 0.25 ? 2 : r >= 0.1 ? 1 : 0);
const tpCommand = (c: { dim: string; x: number; z: number }) => `/execute in ${c.dim} run tp @s ${c.x * 16 + 8} 100 ${c.z * 16 + 8}`;

export function ChunkHeatmap({ chunks, ticks }: { chunks: ProfileChunkRow[]; ticks: number }) {
	const { locale } = useLocale();
	const { label, number, milli } = profileCharts(locale);
	const toast = useToast();
	const tickDiv = Math.max(1, ticks);
	const dims = useMemo(() => [...new Set(chunks.map((c) => c.dim))], [chunks]);

	const [dim, setDim] = useState<string>(dims[0] ?? 'minecraft:overworld');
	const [metric, setMetric] = useState<Metric>('time');
	const [cursor, setCursor] = useState<{ dim: string; x: number; z: number } | null>(null);
	const [hover, setHover] = useState<{ c: ProfileChunkRow; x: number; y: number; yb: number } | null>(null);
	const [width, setWidth] = useState(0);
	const mapRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		const el = mapRef.current;
		if (!el) return;
		const ro = new ResizeObserver(() => setWidth(el.getBoundingClientRect().width));
		ro.observe(el);
		return () => ro.disconnect();
	}, []);

	const activeDim = dims.includes(dim) ? dim : (dims[0] ?? 'minecraft:overworld');
	const dimChunks = useMemo(() => chunks.filter((c) => c.dim === activeDim).sort((a, b) => valueOf(b, metric) - valueOf(a, metric)), [chunks, activeDim, metric]);

	// Frame the busiest chunk and everything within REACH of it, a chunk of margin round that, and
	// at least 9 by 9.
	const bounds = useMemo(() => {
		const top = dimChunks[0];
		if (!top) return { minX: -4, maxX: 4, minZ: -4, maxZ: 4, maxVal: 1, outside: 0 };
		let minX = top.x, maxX = top.x, minZ = top.z, maxZ = top.z, maxVal = 0, outside = 0;
		for (const c of dimChunks) {
			maxVal = Math.max(maxVal, valueOf(c, metric));
			if (Math.abs(c.x - top.x) <= REACH && Math.abs(c.z - top.z) <= REACH) {
				minX = Math.min(minX, c.x);
				maxX = Math.max(maxX, c.x);
				minZ = Math.min(minZ, c.z);
				maxZ = Math.max(maxZ, c.z);
			} else outside++;
		}
		const padX = Math.max(1, Math.ceil((8 - (maxX - minX)) / 2));
		const padZ = Math.max(1, Math.ceil((8 - (maxZ - minZ)) / 2));
		return { minX: minX - padX, maxX: maxX + padX, minZ: minZ - padZ, maxZ: maxZ + padZ, maxVal: Math.max(1, maxVal), outside };
	}, [dimChunks, metric]);

	const byPos = useMemo(() => new Map(dimChunks.map((c) => [`${c.x},${c.z}`, c])), [dimChunks]);

	const top = dimChunks[0];
	const at = cursor && cursor.dim === activeDim ? cursor : top ? { dim: activeDim, x: top.x, z: top.z } : null;
	const active = at ? (byPos.get(`${at.x},${at.z}`) ?? null) : null;

	const copyTp = (c: { dim: string; x: number; z: number }) => {
		const cmd = tpCommand(c);
		void navigator.clipboard.writeText(cmd).then(() => toast(`${label.copied} ${cmd}`));
	};

	if (chunks.length === 0) return <Empty>{label.emptyMap}</Empty>;

	const cols = bounds.maxX - bounds.minX + 1;
	const rows = bounds.maxZ - bounds.minZ + 1;
	const cell = Math.max(7, Math.min(26, Math.floor(((width || 320) - AXIS_L - (cols - 1)) / cols)));
	const pitch = cell + 1;
	const every = Math.max(1, Math.ceil(30 / pitch));

	const fmtVal = (v: number) => (metric === 'time' ? number(v / 1e6 / tickDiv, v / 1e6 / tickDiv >= 10 ? 1 : 2) : number(v));
	const unit = metric === 'time' ? label.msColumn : metric === 'entities' ? label.entities.toLowerCase() : label.blockEntities.toLowerCase();

	const move = (dx: number, dz: number) => {
		if (!at) return;
		setCursor({ dim: activeDim, x: Math.min(bounds.maxX, Math.max(bounds.minX, at.x + dx)), z: Math.min(bounds.maxZ, Math.max(bounds.minZ, at.z + dz)) });
	};

	const msTick = (ns: number) => number(ns / 1e6 / tickDiv, 2);

	return (
		<div className="grid min-w-0 grid-cols-1 gap-6">
			<div className="flex flex-wrap items-center justify-between gap-3">
				{dims.length > 1 ? (
					<Seg
						label={label.dimension}
						value={activeDim}
						onChange={(d) => {
							setDim(d);
							setCursor(null);
						}}
						options={dims.map((d) => ({ value: d, label: shortId(d) }))}
					/>
				) : (
					<span className="font-mono text-[12px]">{shortId(activeDim)}</span>
				)}
				<Seg
					label={label.measure}
					value={metric}
					onChange={(m) => {
						setMetric(m);
						setCursor(null);
					}}
					options={[
						{ value: 'time', label: label.tickTime },
						{ value: 'entities', label: label.entities },
						{ value: 'be', label: label.blockEntities },
					]}
				/>
			</div>

			<div className="grid min-w-0 grid-cols-1 items-start gap-x-10 gap-y-8 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
				<div className="grid min-w-0 grid-cols-1 gap-5">
					<figure className="m-0 min-w-0">
						<div ref={mapRef} className="w-full">
							<div
								role="group"
								tabIndex={0}
								aria-label={tpl(label.map, { dim: shortId(activeDim), minX: coord(bounds.minX), maxX: coord(bounds.maxX), minZ: coord(bounds.minZ), maxZ: coord(bounds.maxZ) })}
								onKeyDown={(e) => {
									const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
									if (d) {
										e.preventDefault();
										move(d[0], d[1]);
									} else if (e.key === 'Enter' && at) copyTp(at);
								}}
								className="group/map relative outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink"
								style={{ width: AXIS_L + cols * pitch - 1, paddingLeft: AXIS_L, paddingTop: AXIS_T }}
								onPointerLeave={() => setHover(null)}
							>
								{Array.from({ length: cols }, (_, i) =>
									i % every === 0 || i === cols - 1 ? (
										<span
											key={`x${i}`}
											aria-hidden
											className={cn('absolute top-0 font-mono text-[10px] leading-none tabular-nums', i === cols - 1 && i % every !== 0 && 'max-sm:hidden')}
											style={{ left: AXIS_L + i * pitch + cell / 2, transform: 'translateX(-50%)' }}
										>
											{coord(bounds.minX + i)}
										</span>
									) : null,
								)}
								{Array.from({ length: rows }, (_, i) =>
									i % every === 0 || i === rows - 1 ? (
										<span key={`z${i}`} aria-hidden className="absolute left-0 w-[28px] text-right font-mono text-[10px] leading-none tabular-nums" style={{ top: AXIS_T + i * pitch + cell / 2, transform: 'translateY(-50%)' }}>
											{coord(bounds.minZ + i)}
										</span>
									) : null,
								)}
								<div className="grid gap-px" style={{ gridTemplateColumns: `repeat(${cols}, ${cell}px)`, gridAutoRows: `${cell}px` }}>
									{Array.from({ length: rows * cols }, (_, k) => {
										const cx = bounds.minX + (k % cols);
										const cz = bounds.minZ + Math.floor(k / cols);
										const c = byPos.get(`${cx},${cz}`);
										const v = c ? valueOf(c, metric) : 0;
										const here = at !== null && at.x === cx && at.z === cz;
										const ring = here && 'relative z-10 outline-2 outline-offset-1 outline-ink';
										if (!c || v <= 0)
											return (
												<span
													key={k}
													aria-hidden
													onClick={() => setCursor({ dim: activeDim, x: cx, z: cz })}
													className={cn('grid place-items-center', ring)}
												>
													<i className="block size-0.5 bg-ink" />
												</span>
											);
										const lv = levelOf(v / bounds.maxVal);
										return (
											<button
												key={k}
												type="button"
												tabIndex={-1}
												aria-label={`${label.chunk} ${coord(cx)}, ${coord(cz)}, ${fmtVal(v)} ${unit}`}
												onClick={() => setCursor({ dim: activeDim, x: cx, z: cz })}
												onPointerMove={(e) => {
													const b = e.currentTarget.getBoundingClientRect();
													setHover({ c, x: b.left + b.width / 2, y: b.top, yb: b.bottom });
												}}
												className={cn('block cursor-pointer', LEVELS[lv], !here && 'hover:relative hover:z-10 hover:outline hover:outline-offset-1 hover:outline-ink', ring, here && lv === 4 && 'shadow-[inset_0_0_0_2px_var(--color-paper)]')}
											/>
										);
									})}
								</div>
							</div>
						</div>
						<figcaption className="mt-4 grid gap-3 font-mono text-[11px] leading-none">
							<div className="flex flex-wrap items-end gap-x-5 gap-y-3">
								<span className="label pb-[3px]">{unit}</span>
								<span className="inline-flex items-end">
									{LEVELS.map((cls, i) => (
										<span key={cls} className="grid w-12 gap-1.5">
											<i className={cn('block h-3 border-y border-l border-ink', cls, i === LEVELS.length - 1 && 'border-r')} />
											<span className="tabular-nums">{i === 0 ? '>0' : fmtVal(bounds.maxVal * STEPS[i])}</span>
										</span>
									))}
									<span className="pl-1.5 tabular-nums">{fmtVal(bounds.maxVal)}</span>
								</span>
								<span className="inline-flex items-center gap-1.5 pb-[3px]">
									<i className="block size-0.5 bg-ink" /> {label.none}
								</span>
							</div>
							<span className="leading-[1.5]">
								{label.scale}
								{bounds.outside > 0 && <>, {tpl(label.outside, { n: number(bounds.outside) })}</>}
							</span>
						</figcaption>
					</figure>

					{at && (
						<section aria-label={label.selected} className="grid min-w-0 grid-cols-1 gap-4 border border-ink p-4 sm:p-5">
							<div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
								<div className="flex items-baseline gap-3">
									<span className="label">{label.chunk}</span>
									<b className="font-display text-[28px] leading-none font-extrabold tracking-[-0.03em] tabular-nums">
										{coord(at.x)}, {coord(at.z)}
									</b>
								</div>
								<span className="font-mono text-[12px] tabular-nums">
									{shortId(at.dim)} · {label.blocks} {coord(at.x * 16)}..{coord(at.x * 16 + 15)}, {coord(at.z * 16)}..{coord(at.z * 16 + 15)}
								</span>
							</div>
							{active ? (
								<div className="grid gap-1.5 font-mono text-[13px]">
									<TipRow strong k={label.total} v={`${msTick(active.total_ns)} ${label.msColumn}`} />
									{(
										[
											[label.entities, active.entities_ns, number(active.entities)],
											[label.blockEntities, active.be_ns, number(active.block_entities)],
											[label.chunk, active.chunk_ns, ''],
										] as const
									).map(([k, ns, n]) => (
										<div key={k} className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-4">
											<span>
												{k}
												{n && <span className="ml-2 tabular-nums">× {n}</span>}
											</span>
											<Meter value={ns} max={active.total_ns} />
											<span className="w-[9ch] text-right tabular-nums">{msTick(ns)} {milli}</span>
										</div>
									))}
								</div>
							) : (
								<p className="font-mono text-[13px]">{label.inactive}</p>
							)}
							<div className="flex flex-wrap items-stretch gap-2">
								<code className="min-w-0 flex-1 truncate rule px-3 py-2 font-mono text-[12px] leading-[1.5]">{tpCommand(at)}</code>
								<Button size="sm" variant="primary" onClick={() => copyTp(at)}>
									{label.copyTp}
								</Button>
							</div>
						</section>
					)}
				</div>

				<DataTable
					cols={[{ label: label.chunk }, { label: label.msColumn, num: true }, { label: label.entities, num: true }, { label: label.shortBlockEntities, num: true }, { label: '', num: true }]}
					picked={active ? `${active.x},${active.z}` : null}
					onRow={(key) => {
						const [x, z] = key.split(',').map(Number);
						setCursor({ dim: activeDim, x, z });
					}}
					rows={dimChunks.slice(0, 20).map((c) => ({
						key: `${c.x},${c.z}`,
						cells: [
							<span key="c" className="whitespace-nowrap tabular-nums">
								{coord(c.x)}, {coord(c.z)}
							</span>,
							<Meter key="m" value={c.total_ns} max={dimChunks.reduce((a, b) => Math.max(a, b.total_ns), 1)} label={msTick(c.total_ns)} />,
							number(c.entities),
							number(c.block_entities),
							<button
								key="tp"
								type="button"
								onClick={(e) => {
									e.stopPropagation();
									copyTp(c);
								}}
								className="font-mono text-[12px] underline decoration-dotted decoration-1 underline-offset-4 hover:decoration-solid hover:decoration-2"
							>
								/tp
							</button>,
						],
					}))}
				/>
			</div>

			{hover && (
				<FloatTip x={hover.x} y={hover.y} yBelow={hover.yb}>
					<b className="mb-1.5 block font-medium tabular-nums">
						{label.chunk} {coord(hover.c.x)}, {coord(hover.c.z)}
					</b>
					<div className="grid gap-1">
						<TipRow strong k={label.total} v={`${msTick(hover.c.total_ns)} ${milli}`} />
						<TipRow k={label.entities} v={`${number(hover.c.entities)} · ${msTick(hover.c.entities_ns)} ${milli}`} />
						<TipRow k={label.blockEntities} v={`${number(hover.c.block_entities)} · ${msTick(hover.c.be_ns)} ${milli}`} />
					</div>
				</FloatTip>
			)}
		</div>
	);
}
