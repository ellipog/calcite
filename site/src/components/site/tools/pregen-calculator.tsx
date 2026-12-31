'use client';

import { useState } from 'react';
import { useLocale } from '@/components/locale-provider';
import { PregenBars } from '@/components/site/pregen-bars';
import { Field, Segmented } from '@/components/ui/form';
import { CodeBlock } from '@/components/ui/overlay';
import { Tabs } from '@/components/ui/tabs';
import type { ToolsDict } from '@/lib/i18n/tools';
import { diskBytes, diskSize, MAX_RADIUS, squareChunks } from '@/lib/pregen';

type Runs = readonly { threads: number; cps: number }[];
type Space = { chunk: number; edge: number };

const THREADS = [1, 2, 4, 8, 16, 32];
const MIN_RADIUS = 16;

/** `timeNote` and `diskNote` have their machine and version filled in already. */
export function PregenCalculator({ d, speeds, disk }: { d: ToolsDict['pregen']; speeds: { name: string; runs: Runs }[]; disk: { overworld: Space; nether: Space; end: Space } }) {
	const { intl } = useLocale();
	const [area, setArea] = useState<'radius' | 'border'>('radius');
	const [blocks, setBlocks] = useState('5000');
	const [threads, setThreads] = useState(8);
	const [own, setOwn] = useState('');

	const sides = area === 'border' ? 2 : 1;
	const half = Math.min(MAX_RADIUS, Math.max(MIN_RADIUS, Math.ceil((Number(blocks) || 0) / sides)));
	// Players reach every chunk the border cuts through, so it's counted out to whole chunks.
	const radius = area === 'border' ? Math.ceil(half / 16) * 16 : half;
	const chunks = squareChunks(radius);
	const mine = Number(own);
	const rows = [
		...(mine > 0 ? [{ name: d.yours, seconds: chunks / mine }] : []),
		...speeds.map(({ name, runs }) => ({ name, seconds: chunks / runs.find((r) => r.threads === threads)!.cps })),
	];
	// Changing how the area is given keeps the area.
	const pick = (to: string) => {
		if (to === area) return;
		setArea(to as typeof area);
		setBlocks(String(to === 'border' ? half * 2 : half));
	};
	const commands = (name: string) => `${name} center 0 0\n${name} shape square\n${name} radius ${radius}\n${name} start`;

	return (
		<div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-16">
			<div className="grid min-w-0 content-start gap-6">
				<Segmented label={d.area} name="area" options={[{ value: 'radius', label: d.radius }, { value: 'border', label: d.border }]} value={area} onChange={pick} />
				<Field
					label={area === 'radius' ? d.radiusBlocks : d.borderBlocks}
					type="number"
					inputMode="numeric"
					min={MIN_RADIUS * sides}
					max={MAX_RADIUS * sides}
					value={blocks}
					onChange={(e) => setBlocks(e.target.value)}
					onBlur={() => setBlocks(String(Math.min(MAX_RADIUS * sides, Math.max(MIN_RADIUS * sides, Math.round(Number(blocks) || 0)))))}
				/>
				<Segmented label={d.threads} name="threads" options={THREADS.map(String)} value={String(threads)} onChange={(v) => setThreads(Number(v))} />
				<Field label={d.own} type="number" inputMode="decimal" min={0} placeholder="500" value={own} onChange={(e) => setOwn(e.target.value)} />
			</div>
			<div className="grid min-w-0 content-start gap-8">
				<div aria-live="polite">
					<h2 className="label">{d.chunks}</h2>
					<b className="mt-2 block font-display text-[clamp(36px,5vw,72px)] leading-none font-extrabold tracking-title tabular-nums [overflow-wrap:anywhere]">{chunks.toLocaleString(intl)}</b>
				</div>
				<div className="grid gap-4">
					<h2 className="label">{d.time}</h2>
					<PregenBars rows={rows} />
					<p className="text-sm text-soft">{d.timeNote}</p>
				</div>
				<div className="grid gap-4">
					<h2 className="label">{d.disk}</h2>
					<dl className="grid gap-2">
						{(['overworld', 'nether', 'end'] as const).map((id) => (
							<div key={id} className="flex justify-between gap-4 rule-b pb-2">
								<dt>{d[id]}</dt>
								<dd className="font-mono tabular-nums">{diskSize(diskBytes(chunks, disk[id]), intl)}</dd>
							</div>
						))}
					</dl>
					<p className="text-sm text-soft">{d.diskNote}</p>
				</div>
				<div className="grid min-w-0 gap-3">
					<h2 className="label">{d.commands}</h2>
					<Tabs
						label={d.commands}
						tabs={[
							{ title: 'Chunky', content: <CodeBlock code={commands('chunky')} /> },
							{ title: 'Calcite', content: <CodeBlock code={commands('pregen')} /> },
						]}
					/>
				</div>
			</div>
		</div>
	);
}
