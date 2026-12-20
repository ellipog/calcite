'use client';

// Calcite beside vanilla, Paper and C2ME generating the same world with Terralith and Terratonic,
// at the thread count you pick. The fastest at that count fills the width, and the bars step to
// their new lengths.

import { useState } from 'react';
import { BarChart } from '@/components/charts';
import { useLocale } from '@/components/locale-provider';
import { Segmented } from '@/components/ui/form';
import { DATA } from '@/lib/data';
import { t as tpl } from '@/lib/i18n/client-en';
import { cn } from '@/lib/cn';

const P = DATA.packs;
const W = DATA.worldgen;
const THREADS = P.calcite.map((r) => r.threads);
const at = (runs: readonly { threads: number; cps: number }[], n: number) => runs.find((r) => r.threads === n)!.cps;

export function WorldgenRace({
	className,
	defaultThreads = 32,
	threads,
	onThreadsChange,
	which = 'packs',
}: {
	className?: string;
	defaultThreads?: number;
	threads?: number;
	onThreadsChange?: (n: number) => void;
	which?: 'packs' | 'worldgen';
}) {
	const [local, setLocal] = useState(defaultThreads);
	const n = threads ?? local;
	const setN = onThreadsChange ?? setLocal;
	const { dict, intl } = useLocale();
	const bc = dict.benchCharts;
	const fmt = (v: number) => v.toLocaleString(intl, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
	const rows =
		which === 'worldgen'
			? [
					{ name: 'Calcite', v: at(W.runs, n), strong: true },
					{ name: 'Pumpkin', v: at(W.pumpkin, n) },
					{ name: 'C2ME', v: at(W.c2me, n) },
					{ name: 'Paper', v: at(W.paper, n) },
					{ name: bc.vanilla, v: at(W.vanilla, n) },
				]
			: [
					{ name: 'Calcite', v: at(P.calcite, n), strong: true },
					{ name: 'C2ME', v: at(P.c2me, n) },
					{ name: 'Paper', v: at(P.paper, n) },
					{ name: bc.vanilla, v: at(P.vanilla, n) },
				];
	const lead = rows[0].v / Math.max(...rows.slice(1).map((r) => r.v));
	const th = tpl(n === 1 ? bc.threadsOne : bc.threadsMany, { n });
	return (
		<div className={cn('grid gap-5', className)}>
			<div className="flex flex-wrap items-end justify-between gap-4">
				<Segmented label={bc.threadsLabel} name="race-threads" options={THREADS.map(String)} value={String(n)} onChange={(v) => setN(+v)} />
				<p className="font-mono text-xs leading-normal" aria-live="polite">
					{th} · {tpl(bc.nextFastest, { x: lead.toLocaleString(intl, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) })}
				</p>
			</div>
			<BarChart
				nameW={76}
				rows={rows.map((r) => ({
					name: r.name,
					v: r.v,
					strong: r.strong,
					label: fmt(r.v),
					aria: `${r.name}, ${th}: ${tpl(bc.chunksPerSec, { v: fmt(r.v) })}`,
					tip: `<b>${r.name}</b> · ${th}<br>${tpl(bc.chunksPerSec, { v: fmt(r.v) })}`,
				}))}
			/>
			<p className="font-mono text-[11px] leading-normal">{bc.higherIsBetter}</p>
		</div>
	);
}
