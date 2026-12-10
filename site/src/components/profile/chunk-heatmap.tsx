'use client';

import { useMemo, useState } from 'react';
import { shortId, type ProfileChunkRow } from '@/lib/profile-types';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/overlay';
import { cn } from '@/lib/cn';

type Metric = 'time' | 'entities' | 'be';

function heatColor(ratio: number): string {
	if (ratio >= 0.85) return '#9c2c2c';
	if (ratio >= 0.6) return '#1838d0';
	if (ratio >= 0.35) return '#3d63e0';
	if (ratio >= 0.15) return '#7c94e8';
	return '#c8d1f2';
}

export function ChunkHeatmap({ chunks, ticks }: { chunks: ProfileChunkRow[]; ticks: number }) {
	const toast = useToast();
	const tickDiv = Math.max(1, ticks);
	const dims = useMemo(() => {
		const set = new Set<string>();
		for (const c of chunks) set.add(c.dim);
		return [...set];
	}, [chunks]);

	const [dim, setDim] = useState<string>(dims[0] ?? 'minecraft:overworld');
	const [metric, setMetric] = useState<Metric>('time');
	const [selected, setSelected] = useState<ProfileChunkRow | null>(null);

	const activeDim = dims.includes(dim) ? dim : dims[0] ?? 'minecraft:overworld';
	const dimChunks = useMemo(() => {
		const list = chunks.filter((c) => c.dim === activeDim);
		const valOf = (c: ProfileChunkRow) => (metric === 'time' ? c.total_ns : metric === 'entities' ? c.entities : c.block_entities);
		return [...list].sort((a, b) => valOf(b) - valOf(a));
	}, [chunks, activeDim, metric]);

	const bounds = useMemo(() => {
		if (dimChunks.length === 0) return { minX: -4, maxX: 4, minZ: -4, maxZ: 4, maxVal: 1 };
		// Focus around the densest cluster while showing all active chunks up to a 32x32 bounding box.
		const top = dimChunks[0];
		let minX = top.x;
		let maxX = top.x;
		let minZ = top.z;
		let maxZ = top.z;
		let maxVal = 0;
		for (const c of dimChunks) {
			const v = metric === 'time' ? c.total_ns : metric === 'entities' ? c.entities : c.block_entities;
			if (v > maxVal) maxVal = v;
			if (Math.abs(c.x - top.x) <= 18 && Math.abs(c.z - top.z) <= 18) {
				if (c.x < minX) minX = c.x;
				if (c.x > maxX) maxX = c.x;
				if (c.z < minZ) minZ = c.z;
				if (c.z > maxZ) maxZ = c.z;
			}
		}
		// Pad by 1 chunk on each side and keep a minimum 9x9 grid for clean proportions.
		minX -= 1;
		maxX += 1;
		minZ -= 1;
		maxZ += 1;
		while (maxX - minX < 8) {
			minX -= 1;
			maxX += 1;
		}
		while (maxZ - minZ < 8) {
			minZ -= 1;
			maxZ += 1;
		}
		return { minX, maxX, minZ, maxZ, maxVal: Math.max(1, maxVal) };
	}, [dimChunks, metric]);

	const chunkMap = useMemo(() => {
		const m = new Map<string, ProfileChunkRow>();
		for (const c of dimChunks) m.set(`${c.x},${c.z}`, c);
		return m;
	}, [dimChunks]);

	const active = selected && selected.dim === activeDim ? selected : dimChunks[0] ?? null;

	const copyTp = (c: ProfileChunkRow) => {
		const bx = c.x * 16 + 8;
		const bz = c.z * 16 + 8;
		const cmd = `/execute in ${c.dim} run tp @s ${bx} 100 ${bz}`;
		void navigator.clipboard.writeText(cmd).then(() => toast(`Copied ${cmd}`));
	};

	if (chunks.length === 0) {
		return <div className="rule p-5 font-mono text-xs text-soft">No chunk hotspot data in this profile.</div>;
	}

	const cols = bounds.maxX - bounds.minX + 1;
	const rows = bounds.maxZ - bounds.minZ + 1;
	const cell = Math.max(14, Math.min(34, Math.floor(420 / Math.max(cols, rows))));
	const svgW = cols * cell + 56;
	const svgH = rows * cell + 46;

	return (
		<div className="grid gap-5">
			<div className="flex flex-wrap items-center justify-between gap-3">
				<div className="flex flex-wrap items-center gap-1.5">
					{dims.map((d) => (
						<button
							key={d}
							type="button"
							onClick={() => {
								setDim(d);
								setSelected(null);
							}}
							className={cn(
								'px-2.5 py-1.5 font-mono text-xs',
								activeDim === d ? 'bg-ink text-paper' : 'rule text-ink hover:tint-12',
							)}
						>
							{shortId(d)}
						</button>
					))}
				</div>

				<div className="inline-flex rule">
					{(
						[
							['time', 'Tick Time'],
							['entities', 'Entities'],
							['be', 'Block Entities'],
						] as const
					).map(([m, label]) => (
						<button
							key={m}
							type="button"
							onClick={() => setMetric(m)}
							className={cn('px-2.5 py-1.5 font-mono text-xs', metric === m ? 'bg-ink text-paper' : 'text-ink hover:tint-12')}
						>
							{label}
						</button>
					))}
				</div>
			</div>

			<div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
				{/* 2D Spatial Grid */}
				<div className="grid content-start gap-3">
					<div className="overflow-x-auto rule bg-paper p-3">
						<svg width={svgW} height={svgH} viewBox={`0 0 ${svgW} ${svgH}`} className="mx-auto block" role="img" aria-label="2D chunk hotspot heatmap">
							{/* Axis labels */}
							<text x={36} y={14} fontSize="10" fill="#4a5689" fontFamily="var(--font-dm-mono), monospace">
								X: {bounds.minX}..{bounds.maxX} · Z: {bounds.minZ}..{bounds.maxZ}
							</text>
							{Array.from({ length: rows }, (_, rz) => {
								const cz = bounds.minZ + rz;
								return Array.from({ length: cols }, (_, rx) => {
									const cx = bounds.minX + rx;
									const c = chunkMap.get(`${cx},${cz}`);
									const x = 36 + rx * cell;
									const y = 24 + rz * cell;
									const val = c ? (metric === 'time' ? c.total_ns : metric === 'entities' ? c.entities : c.block_entities) : 0;
									const ratio = val / bounds.maxVal;
									const isSel = active !== null && active.x === cx && active.z === cz;
									return (
										<g key={`${cx},${cz}`}>
											<rect
												x={x}
												y={y}
												width={cell - 1}
												height={cell - 1}
												fill={c && val > 0 ? heatColor(ratio) : '#f8f8f5'}
												stroke={isSel ? '#1a2766' : '#1838d0'}
												strokeWidth={isSel ? 2 : 0.4}
												strokeOpacity={isSel ? 1 : 0.25}
												className={c ? 'cursor-pointer' : undefined}
												onClick={() => c && setSelected(c)}
											>
												<title>
													{c
														? `Chunk (${cx}, ${cz}) · ${(c.total_ns / 1e6 / tickDiv).toFixed(2)} ms/t · ${c.entities} entities · ${c.block_entities} BEs`
														: `Chunk (${cx}, ${cz})`}
												</title>
											</rect>
										</g>
									);
								});
							})}
						</svg>
					</div>

					{active && (
						<div className="flex flex-wrap items-center justify-between gap-3 rule p-4 font-mono text-xs">
							<div className="grid gap-1">
								<div className="font-medium text-ink">
									Chunk ({active.x}, {active.z}) in {shortId(active.dim)}
									<span className="ml-2 text-soft">
										blocks ({active.x * 16}, {active.z * 16})
									</span>
								</div>
								<div className="text-deep tabular-nums">
									Total {(active.total_ns / 1e6 / tickDiv).toFixed(2)} ms/t · Entities {(active.entities_ns / 1e6 / tickDiv).toFixed(2)} ms · Block Ent.{' '}
									{(active.be_ns / 1e6 / tickDiv).toFixed(2)} ms · Chunk {(active.chunk_ns / 1e6 / tickDiv).toFixed(2)} ms
								</div>
								<div className="text-soft tabular-nums">
									{active.entities} entities · {active.block_entities} active block entities
								</div>
							</div>
							<Button size="sm" variant="primary" onClick={() => copyTp(active)}>
								Copy /tp
							</Button>
						</div>
					)}
				</div>

				{/* Ranked Hotspot List */}
				<div className="overflow-x-auto rule">
					<table className="w-full border-collapse">
						<thead>
							<tr className="border-b border-ink bg-paper">
								<th className="label py-2.5 pl-3 text-left font-normal">Chunk (X, Z)</th>
								<th className="label py-2.5 pr-3 text-right font-normal">ms / tick</th>
								<th className="label py-2.5 pr-3 text-right font-normal">Entities</th>
								<th className="label py-2.5 pr-3 text-right font-normal">Block Ent.</th>
								<th className="label py-2.5 pr-3 text-right font-normal">Action</th>
							</tr>
						</thead>
						<tbody>
							{dimChunks.slice(0, 20).map((c) => {
								const isSel = active !== null && active.x === c.x && active.z === c.z;
								return (
									<tr
										key={`${c.x},${c.z}`}
										onClick={() => setSelected(c)}
										className={cn('cursor-pointer rule-b', isSel ? 'bg-ink text-paper' : 'hover:bg-ink/5')}
									>
										<td className={cn('py-2 pl-3 font-mono text-xs tabular-nums', isSel ? 'font-semibold text-paper' : 'text-ink')}>
											({c.x}, {c.z})
										</td>
										<td className={cn('py-2 pr-3 text-right font-mono text-xs tabular-nums', isSel ? 'font-semibold text-paper' : 'text-ink')}>
											{(c.total_ns / 1e6 / tickDiv).toFixed(2)} ms
										</td>
										<td className={cn('py-2 pr-3 text-right font-mono text-xs tabular-nums', isSel ? 'text-paper' : 'text-deep')}>{c.entities}</td>
										<td className={cn('py-2 pr-3 text-right font-mono text-xs tabular-nums', isSel ? 'text-paper' : 'text-deep')}>{c.block_entities}</td>
										<td className="py-2 pr-3 text-right">
											<button
												type="button"
												onClick={(e) => {
													e.stopPropagation();
													copyTp(c);
												}}
												className={cn('font-mono text-[11px] underline', isSel ? 'text-paper' : 'link no-underline')}
											>
												/tp
											</button>
										</td>
									</tr>
								);
							})}
						</tbody>
					</table>
				</div>
			</div>
		</div>
	);
}
