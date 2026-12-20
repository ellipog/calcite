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

/** Worldgen through the whole server, by threads: Calcite beside Pumpkin and C2ME. */
export function ThreadsChart({ which = 'worldgen' }: { which?: 'worldgen' | 'packs' }) {
	const W = which === 'packs' ? DATA.packs.calcite : DATA.worldgen.runs;
	const PK = which === 'packs' ? null : DATA.worldgen.pumpkin;
	const C2 = which === 'packs' ? DATA.packs.c2me : DATA.worldgen.c2me;
	const { dict, intl } = useLocale();
	const bc = dict.benchCharts;
	const cfg = useMemo<LineCfg>(
		() => ({
			x: [0, 32],
			y: which === 'packs' ? [0, 2000] : [0, 6000],
			xTicks: [1, 4, 8, 16, 32],
			yTicks: which === 'packs' ? [0, 500, 1000, 1500, 2000] : [0, 1500, 3000, 4500, 6000],
			xFmt: (v) => (v === 32 ? bc.threadsAxis : `${v}`),
			yFmt: (v) => v.toLocaleString(intl),
			series: PK
				? [
						{ pts: W.map((r) => [r.threads, r.cps] as const), area: 0.62, markers: true, end: `<b>Calcite</b> · ${fmt(W[W.length - 1].cps, intl, 0)}` },
						{ pts: PK.map((r) => [r.threads, r.cps] as const), dashed: true, markers: true, end: `Pumpkin · ${fmt(PK[PK.length - 1].cps, intl, 0)}` },
						{ pts: C2.map((r) => [r.threads, r.cps] as const), dotted: true, markers: true, end: `C2ME · ${fmt(C2[C2.length - 1].cps, intl, 0)}` },
					]
				: [
						{ pts: W.map((r) => [r.threads, r.cps] as const), area: 0.62, markers: true, end: `<b>Calcite</b> · ${fmt(W[W.length - 1].cps, intl, 0)}` },
						{ pts: C2.map((r) => [r.threads, r.cps] as const), dotted: true, markers: true, end: `C2ME · ${fmt(C2[C2.length - 1].cps, intl, 0)}` },
					],
			endW: 138,
			tip: (x, v) =>
				PK
					? `<b>${t(x === 1 ? bc.threadsOne : bc.threadsMany, { n: x })}</b><br>Calcite ${t(bc.chunksPerSec, { v: fmt(v[0][1], intl) })}<br>Pumpkin ${fmt(v[1][1], intl)} (${t(bc.asFast, { x: fmt(v[0][1] / v[1][1], intl, 2) })})<br>C2ME ${fmt(v[2][1], intl)} (${t(bc.asFast, { x: fmt(v[0][1] / v[2][1], intl, 2) })})`
					: `<b>${t(x === 1 ? bc.threadsOne : bc.threadsMany, { n: x })}</b><br>Calcite ${t(bc.chunksPerSec, { v: fmt(v[0][1], intl) })}<br>C2ME ${fmt(v[1][1], intl)}<br>${t(bc.asFast, { x: fmt(v[0][1] / v[1][1], intl, 2) })}`,
		}),
		[W, PK, C2, which, intl, bc],
	);
	return <LineChart cfg={cfg} className="h-[260px]" label={bc.threadsChartLabel} />;
}

/** CPU time over a whole launch, warm-up included, at one thread count. */
export function CpuBars({ t: threadCount, which = 'packs' }: { t: number; which?: 'packs' | 'worldgen' }) {
	const { dict } = useLocale();
	const bc = dict.benchCharts;
	const th = t(threadCount === 1 ? bc.threadsOne : bc.threadsMany, { n: threadCount });
	const raw =
		which === 'worldgen'
			? ([
					['Calcite', DATA.worldgen.runs, true],
					['Pumpkin', DATA.worldgen.pumpkin, false],
					['C2ME', DATA.worldgen.c2me, false],
					['Paper', DATA.worldgen.paper, false],
					[bc.vanilla, DATA.worldgen.vanilla, false],
				] as const)
			: ([
					['Calcite', DATA.packs.calcite, true],
					['C2ME', DATA.packs.c2me, false],
					['Paper', DATA.packs.paper, false],
					[bc.vanilla, DATA.packs.vanilla, false],
				] as const);
	const rows = raw.map(([name, runs, strong]) => ({ name, v: runs.find((r) => r.threads === threadCount)!.cpu, strong }));
	return (
		<BarChart
			nameW={76}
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
