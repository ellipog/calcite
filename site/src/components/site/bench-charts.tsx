'use client';

// The benchmark page's charts, which take functions in their configs and so draw on the client.

import { useMemo } from 'react';
import { BarChart, LineChart, type LineCfg } from '@/components/charts';
import { useLocale } from '@/components/locale-provider';
import { DATA } from '@/lib/data';
import { t } from '@/lib/i18n/client-en';

const fmt = (v: number, intl: string, d = 1) => v.toLocaleString(intl, { minimumFractionDigits: d, maximumFractionDigits: d });

/** How much of its view Mojang's client had, flying at one speed. */
export function FlightChart({ speed }: { speed: '25' | '100' }) {
	const f = DATA.flight.runs[speed];
	const { dict, intl } = useLocale();
	const bc = dict.benchCharts;
	const cfg = useMemo<LineCfg>(
		() => ({
			x: [0, DATA.flight.seconds],
			y: [0, 100],
			xTicks: [0, 10, 20, 30],
			yTicks: [0, 25, 50, 75, 100],
			xFmt: (x) => (x === 30 ? '30 s' : `${x}`),
			yFmt: (p) => (p === 100 ? '100%' : `${p}`),
			series: [{ pts: f.samples, area: 0.62, end: `<b>${fmt(f.had[0], intl)}%</b><br>${bc.onAverage}` }],
			endW: 96,
			tip: (x, s) => `<b>${t(bc.intoFlight, { t: fmt(x, intl, 1), speed })}</b><br>${t(bc.ofView, { p: fmt(s[0][1], intl) })}`,
		}),
		[f, speed, intl, bc],
	);
	return <LineChart cfg={cfg} label={t(bc.flightLabel, { speed })} />;
}

const B = DATA.worldgen.before;
const BEFORE: Record<number, number> = Object.fromEntries(DATA.worldgen.runs.map((r, i) => [r.threads, B.cps[i]]));

/** Vanilla's own worldgen through the whole server, by threads, now and at the end of Phase 5. */
export function ThreadsChart() {
	const W = DATA.worldgen.runs;
	const { dict, intl } = useLocale();
	const bc = dict.benchCharts;
	const threads = (n: number) => t(n === 1 ? bc.threadsOne : bc.threadsMany, { n });
	const cfg = useMemo<LineCfg>(
		() => ({
			x: [0, 32],
			y: [0, 2100],
			xTicks: [1, 8, 16, 32],
			yTicks: [0, 500, 1000, 1500, 2000],
			xFmt: (v) => (v === 32 ? bc.threadsAxis : `${v}`),
			yFmt: (v) => v.toLocaleString(intl),
			series: [
				{ pts: W.map((r) => [r.threads, r.cps] as const), area: 0.62, markers: true, end: `<b>${bc.now}</b> · ${fmt(W[W.length - 1].cps, intl, 0)}` },
				{ pts: W.map((r) => [r.threads, BEFORE[r.threads]] as const), dotted: true, markers: true, end: `${B.commit} · ${fmt(BEFORE[32], intl, 0)}` },
			],
			endW: 128,
			tip: (x, v) =>
				`<b>${t(x === 1 ? bc.threadsOne : bc.threadsMany, { n: x })}</b><br>${bc.now} ${t(bc.chunksPerSec, { v: fmt(v[0][1], intl) })}<br>${t(bc.atCommit, { commit: B.commit })} ${fmt(v[1][1], intl)}<br>${t(bc.asFast, { x: fmt(v[0][1] / v[1][1], intl, 2) })}`,
		}),
		[W, intl, bc],
	);
	void threads;
	return <LineChart cfg={cfg} className="h-[300px]" label={t(bc.threadsChartLabel, { commit: B.commit })} />;
}

/** Peak memory while generating, by threads. */
export function MemoryBars({ which }: { which: 'worldgen' | 'packs' }) {
	const runs = which === 'worldgen' ? DATA.worldgen.runs : DATA.packs.calcite;
	const { dict, intl } = useLocale();
	const bc = dict.benchCharts;
	const threads = (n: number) => t(n === 1 ? bc.threadsOne : bc.threadsMany, { n });
	return (
		<BarChart
			nameW={86}
			rows={runs.map((r) => ({
				name: threads(r.threads),
				v: r.mem,
				strong: true,
				label: `${r.mem.toLocaleString(intl)} MiB`,
				aria: `${threads(r.threads)}: ${t(bc.atMost, { v: r.mem.toLocaleString(intl) })}`,
				tip: `<b>${threads(r.threads)}</b><br>${t(bc.atMost, { v: r.mem.toLocaleString(intl) })}`,
			}))}
		/>
	);
}

/** CPU time over a whole launch, warm-up included, at one thread count. */
export function CpuBars({ t: threadCount }: { t: number }) {
	const P = DATA.packs;
	const { dict } = useLocale();
	const bc = dict.benchCharts;
	const th = t(threadCount === 1 ? bc.threadsOne : bc.threadsMany, { n: threadCount });
	const rows = (
		[
			['Calcite', P.calcite, true],
			['C2ME', P.c2me, false],
			['Paper', P.paper, false],
			[bc.vanilla, P.vanilla, false],
		] as const
	).map(([name, runs, strong]) => ({ name, v: runs.find((r) => r.threads === threadCount)!.cpu, strong }));
	return (
		<BarChart
			nameW={72}
			rows={rows.map((r) => ({
				...r,
				label: `${r.v} s`,
				aria: `${r.name}, ${th}: ${t(bc.secondsOfCpu, { v: r.v })}`,
				tip: `<b>${r.name}</b> · ${th}<br>${t(bc.ofCpu, { v: r.v })}`,
			}))}
		/>
	);
}

/** Light: vanilla's engine and Calcite's, workload by workload. */
export function LightBars() {
	const L = DATA.light.runs;
	const { dict, intl } = useLocale();
	const bc = dict.benchCharts;
	return (
		<div className="grid gap-6">
			{L.map((l) => {
				const name = bc.lightRuns[l.name] ?? l.name;
				return (
					<div key={l.name}>
						<p className="mb-1 text-[15px] font-semibold">
							{name} <span className="font-mono text-xs font-normal">· {t(bc.calciteAsFast, { x: l.x })}</span>
						</p>
						<BarChart
							nameW={72}
							rows={[
								{ name: 'Calcite', v: l.calcite, strong: true, label: `${fmt(l.calcite, intl, 2)} ms`, aria: `${name}: Calcite ${l.calcite} ms`, tip: `<b>Calcite</b><br>${fmt(l.calcite, intl, 2)} ms` },
								{ name: bc.vanilla, v: l.vanilla, label: `${fmt(l.vanilla, intl, 2)} ms`, aria: `${name}: ${bc.vanilla} ${l.vanilla} ms`, tip: `<b>${bc.vanilla}</b><br>${fmt(l.vanilla, intl, 2)} ms` },
							]}
						/>
					</div>
				);
			})}
		</div>
	);
}
