'use client';

import Link from 'next/link';
import { useState } from 'react';
import { CpuBars, ThreadsChart } from '@/components/site/bench-charts';
import { SectionHead } from '@/components/site/parts';
import { PregenPlan } from '@/components/site/pregen-plan';
import { WorldgenRace } from '@/components/site/worldgen-race';
import { Table } from '@/components/ui/feedback';
import { Switch } from '@/components/ui/form';
import { useLocale } from '@/components/locale-provider';
import { DATA } from '@/lib/data';
import { t as tpl } from '@/lib/i18n/client-en';
import type { ServerDict } from '@/lib/i18n/server-en';
import { SITE } from '@/lib/site';

type WorldgenCopy = ServerDict['benchmarks']['worldgen'];

const NUMS = 'max-sm:text-[13px]';

function Fig({ title, note, children }: { title: string; note: string; children: React.ReactNode }) {
	return (
		<figure className="m-0 min-w-0">
			<figcaption className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 rule-b pb-2.5">
				<b className="font-display text-lg leading-tight font-bold">{title}</b>
				<span className="font-mono text-[11px] leading-[1.4]">{note}</span>
			</figcaption>
			{children}
		</figure>
	);
}

function Points({ items }: { items: string[] }) {
	return (
		<ul className="grid content-start gap-3 text-[15px] leading-normal">
			{items.map((item) => (
				<li key={item} className="relative pl-6">
					<span aria-hidden className="absolute top-[0.55em] left-0 size-[6px] bg-ink" />
					{item}
				</li>
			))}
		</ul>
	);
}

export function WorldgenBench({
	copy,
	pregenHref,
	recordedIn,
	atCommit,
	showMemory = false,
}: {
	copy: WorldgenCopy;
	pregenHref: string;
	recordedIn: string;
	atCommit: string;
	showMemory?: boolean;
}) {
	const [withPacks, setWithPacks] = useState(false);
	const [threads, setThreads] = useState(32);
	const { intl, dict } = useLocale();
	const threadLabel = (n: number) => tpl(n === 1 ? dict.benchCharts.threadsOne : dict.benchCharts.threadsMany, { n });

	const f1 = (v: number) => v.toLocaleString(intl, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
	const f2 = (v: number) => v.toLocaleString(intl, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
	const n0 = (v: number) => Math.round(v).toLocaleString(intl);

	const P = DATA.packs;
	const W = DATA.worldgen;
	const which = withPacks ? 'packs' : 'worldgen';
	const calcite = withPacks ? P.calcite : W.runs;
	const pumpkin = withPacks ? null : W.pumpkin;
	const c2me = withPacks ? P.c2me : W.c2me;
	const paper = withPacks ? P.paper : W.paper;
	const vanilla = withPacks ? P.vanilla : W.vanilla;
	const commit = withPacks ? P.commit : W.commit;
	const othersCommit = withPacks ? P.othersCommit : W.othersCommit;
	const passes = withPacks ? P.passes : W.passes;

	const atCps = (runs: readonly { threads: number; cps: number }[], th: number) => runs.find((r) => r.threads === th)!.cps;
	const ratioC2me = (th: number) => atCps(calcite, th) / atCps(c2me, th);
	const ratioPumpkin = (th: number) => (pumpkin ? atCps(calcite, th) / atCps(pumpkin, th) : 0);
	const leftPoints = (withPacks ? copy.pointsLeftPacks : copy.pointsLeftVanilla).map((pt) =>
		tpl(pt, { packs: P.packs.join(' & '), seed: P.seed, warmup: P.warmup, radius: n0(P.radius), chunks: n0(P.chunks), passes }),
	);
	const rightPoints = (withPacks ? copy.pointsRightPacks : copy.pointsRightVanilla).map((pt) =>
		tpl(pt, {
			commit,
			pumpkin: W.pumpkinMeta.version,
			chunkloader: W.pumpkinMeta.chunkloader,
			fabric: P.versions.fabric,
			paper: P.versions.paper,
			c2me: P.versions.c2me,
			chunky: P.versions.chunky,
			othersCommit,
		}),
	);

	const columns = [
		{ label: copy.cols[0] },
		{ label: copy.cols[1], num: true },
		...(pumpkin ? [{ label: 'Pumpkin', num: true }] : []),
		{ label: copy.cols[2], num: true },
		{ label: copy.cols[3], num: true },
		{ label: copy.cols[4], num: true },
		{ label: copy.cols[5], num: true },
		...(showMemory ? [{ label: copy.memCol, num: true }] : []),
	];
	const rows = calcite.map((r) => [
		<button key="threads" type="button" aria-label={threadLabel(r.threads)} aria-pressed={threads === r.threads}
			className="min-w-9 rule py-1 hover:underline aria-pressed:bg-ink aria-pressed:text-paper" onClick={() => setThreads(r.threads)}>
			{r.threads}
		</button>,
		<b key="c">{f1(r.cps)}</b>,
		...(pumpkin ? [f1(atCps(pumpkin, r.threads))] : []),
		f1(atCps(c2me, r.threads)),
		f1(atCps(paper, r.threads)),
		f1(atCps(vanilla, r.threads)),
		r.cpu,
		...(showMemory ? [n0(r.mem)] : []),
	]);

	const calciteFile = withPacks ? 'terralith-linux.json' : 'worldgen-linux.json';
	const othersFile = withPacks ? 'others-linux.json' : 'others-worldgen-linux.json';

	return (
		<>
			<span id="packs" className="scroll-mt-24" />
			<SectionHead
				split
				id="worldgen"
				title={copy.title}
				lead={
					<p>
						{withPacks ? copy.leadPacksBefore : copy.leadVanillaBefore}
						<Link href={pregenHref} className="link">
							<code className="font-mono text-[0.9em]">pregen</code>
						</Link>
						{tpl(
							withPacks ? copy.leadPacksAfter : copy.leadVanillaAfter,
							withPacks
								? { r1: f2(ratioC2me(1)), r32: f2(ratioC2me(32)) }
								: { r1: f2(ratioC2me(1)), r32: f2(ratioC2me(32)), rp1: f2(ratioPumpkin(1)), rp32: f2(ratioPumpkin(32)) },
						)}
					</p>
				}
			/>

			<div className="mb-8 flex flex-wrap items-center gap-x-3 gap-y-1.5">
				<Switch checked={withPacks} onChange={(e) => setWithPacks(e.currentTarget.checked)}>
					<span className="font-medium">{copy.switchLabel}</span>
				</Switch>
				<span className="font-mono text-xs">{P.packs.join(' & ')}</span>
			</div>

			<div className="grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:gap-x-10">
				<Fig title={copy.figCpsTitle} note={copy.figCpsNote}>
					<WorldgenRace which={which} threads={threads} onThreadsChange={setThreads} />
				</Fig>
				<Fig title={copy.figCpuTitle} note={copy.figCpuNote}>
					<p className="mb-2 font-mono text-xs">{threadLabel(threads)}</p>
					<CpuBars t={threads} which={which} />
				</Fig>
			</div>
			<PregenPlan threads={threads} packs={withPacks} />

			<div className="mt-10 overflow-x-auto">
				<Table className={NUMS} columns={columns} rows={rows} strong={calcite.findIndex((r) => r.threads === threads)} />
			</div>

			<div className="mt-12">
				<Fig title={copy.figScaleTitle} note={copy.figScaleNote}>
					<div className="mb-3 flex flex-wrap gap-[18px] font-mono text-xs leading-none">
						<span>
							<i className="mr-[7px] inline-block h-0.5 w-4 bg-ink align-[3px]" />
							{tpl(copy.legendCalcite, { commit })}
						</span>
						{!withPacks && (
							<span>
								<i className="mr-[7px] inline-block w-4 border-t-2 border-dashed border-ink align-[3px]" />
								Pumpkin
							</span>
						)}
						<span>
							<i className="mr-[7px] inline-block h-0.5 w-4 bg-(image:--u50) bg-size-[8px_2px] align-[3px]" />
							{copy.legendC2me}
						</span>
					</div>
					<ThreadsChart which={which} />
				</Fig>
			</div>

			<div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] md:gap-x-10">
				<Points items={leftPoints} />
				<Points items={rightPoints} />
			</div>

			<p className="mt-5 font-mono text-xs leading-normal">
				{recordedIn}
				<a href={`${SITE.blob}bench/results/${calciteFile}`} className="link">
					bench/results/{calciteFile}
				</a>
				{!withPacks && (
					<>
						{copy.listSep}
						<a href={`${SITE.blob}bench/results/pumpkin-worldgen-linux.json`} className="link">
							bench/results/pumpkin-worldgen-linux.json
						</a>
					</>
				)}
				{copy.andOthers}
				<a href={`${SITE.blob}bench/results/${othersFile}`} className="link">
					bench/results/{othersFile}
				</a>
				{tpl(atCommit, { commit })}
			</p>
		</>
	);
}
