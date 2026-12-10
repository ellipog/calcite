import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CpuBars, FlightChart, LightBars, ThreadsChart } from '@/components/site/bench-charts';
import { PageNav } from '@/components/site/page-nav';
import { PageHead, SectionHead, SPLIT_XL, Stats } from '@/components/site/parts';
import { WorldgenRace } from '@/components/site/worldgen-race';
import { Disclosure, Table } from '@/components/ui/feedback';
import { CodeBlock } from '@/components/ui/overlay';
import { cn } from '@/lib/cn';
import { DATA } from '@/lib/data';
import { t as tpl } from '@/lib/i18n/client-en';
import { INTL_LOCALE, isLocale, localePath } from '@/lib/i18n/config';
import { getServerDict } from '@/lib/i18n/server';
import { JsonLd, trail } from '@/lib/ld';
import { meta } from '@/lib/meta';
import { phases } from '@/lib/repo';
import { SITE } from '@/lib/site';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
	const { locale } = await params;
	if (!isLocale(locale)) return {};
	const p = getServerDict(locale).pages.benchmarks;
	return meta({ title: p.title, description: p.description, path: '/benchmarks', locale });
}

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

function Src({ file, commit, recordedIn, atCommit }: { file: string; commit: string; recordedIn: string; atCommit: string }) {
	return (
		<p className="mt-5 font-mono text-xs leading-normal">
			{recordedIn}
			<a href={`${SITE.blob}bench/results/${file}`} className="link">
				bench/results/{file}
			</a>
			{tpl(atCommit, { commit })}
		</p>
	);
}

const Section = ({ children }: { children: React.ReactNode }) => (
	<section className="mt-24">
		<div className="rule-t pt-16">{children}</div>
	</section>
);

const Points = ({ items }: { items: string[] }) => (
	<ul className="grid content-start gap-3 text-[15px] leading-normal">
		{items.map((item) => (
			<li key={item} className="relative pl-6">
				<span aria-hidden className="absolute top-[0.55em] left-0 size-[6px] bg-ink" />
				{item}
			</li>
		))}
	</ul>
);

const NUMS = 'max-sm:text-[13px]';

export default async function Benchmarks({ params }: { params: Promise<{ locale: string }> }) {
	const { locale } = await params;
	if (!isLocale(locale)) notFound();
	const sd = getServerDict(locale);
	const bm = sd.benchmarks;
	const intl = INTL_LOCALE[locale];
	const f1 = (v: number) => v.toLocaleString(intl, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
	const f2 = (v: number) => v.toLocaleString(intl, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
	const f3 = (v: number) => v.toLocaleString(intl, { minimumFractionDigits: 3, maximumFractionDigits: 3 });
	const n0 = (v: number) => Math.round(v).toLocaleString(intl);
	const lp = (p: string) => localePath(locale, p);

	const CONTENTS = [
		['bots', bm.contents.bots],
		['client', bm.contents.client],
		['packs', bm.contents.packs],
		['worldgen', bm.contents.worldgen],
		['light', bm.contents.light],
		['run', bm.contents.run],
	] as const;

	const M = DATA.machine, P = DATA.packs, W = DATA.worldgen, C = DATA.flight, B = DATA.bots;
	const f25 = C.runs['25'], f100 = C.runs['100'];
	const ratio = (th: number) => P.calcite.find((r) => r.threads === th)!.cps / P.c2me.find((r) => r.threads === th)!.cps;
	const wgRatio = (th: number) => W.runs.find((r) => r.threads === th)!.cps / W.c2me.find((r) => r.threads === th)!.cps;
	const others = phases().phases.find((p) => p.n === 8)?.state !== 'done';

	return (
		<>
			<JsonLd things={[trail([[sd.pages.benchmarks.title, '/benchmarks']], locale)]} />
			<div className="wrap xl:grid xl:grid-cols-[200px_minmax(0,1fr)] xl:gap-x-16">
				<aside className="max-xl:hidden">
					<PageNav items={CONTENTS} className="mt-24" />
				</aside>
				<div className="min-w-0">
					<PageHead
						bare
						title={bm.title}
						lead={<p>{tpl(bm.lead, { cpu: M.cpu, cores: M.cores, threads: M.threads, memory: M.memory, os: M.os })}</p>}
					>
						<nav aria-label={bm.onThisPage} className="mt-10 flex flex-wrap gap-2 xl:hidden">
							{CONTENTS.map(([id, title]) => (
								<a key={id} href={`#${id}`} className="rule px-3 py-2 font-mono text-[13px] leading-none hover:bg-ink hover:text-paper hover:[border-style:solid]">
									{title}
								</a>
							))}
						</nav>
					</PageHead>

					{/* ---- 100 players ---- */}
					<Section>
						<SectionHead
							split
							id="bots"
							title={bm.bots.title}
							lead={<p>{tpl(bm.bots.lead, { rate: B.scenario.rate, seconds: B.scenario.seconds, view: B.scenario.view, runs: B.runs })}</p>}
						/>
						<Stats
							items={[
								{ label: bm.bots.statMeanLabel, value: `${f3(B.windows.mean)} ms`, note: bm.bots.statMeanNote },
								{ label: bm.bots.statP99Label, value: `${f3(B.windows.p99)} ms`, note: tpl(bm.bots.statP99Note, { max: f3(B.windows.max) }) },
								{ label: bm.bots.statJoinLabel, value: `${n0(B.windows.joinMs)} ms`, note: bm.bots.statJoinNote },
								{ label: bm.bots.statMemLabel, value: `${n0(B.windows.mem)} MiB`, note: bm.bots.statMemNote },
							]}
						/>
						<div className={cn('mt-10', SPLIT_XL)}>
							<div className="overflow-x-auto">
								<Table
									className={NUMS}
									columns={[{ label: '' }, { label: bm.bots.colWin, num: true }, { label: bm.bots.colLinux, num: true }]}
									rows={[
										[bm.bots.rows[0], `${f3(B.windows.mean)} ms`, `${f3(B.linux.mean)} ms`],
										[bm.bots.rows[1], `${f3(B.windows.p99)} ms`, `${f3(B.linux.p99)} ms`],
										[bm.bots.rows[2], `${f3(B.windows.max)} ms`, `${f3(B.linux.max)} ms`],
										[bm.bots.rows[3], f2(B.windows.tps), f2(B.linux.tps)],
										[bm.bots.rows[4], `${f3(B.windows.joinMean)} ms`, `${f3(B.linux.joinMean)} ms`],
										[bm.bots.rows[5], `${n0(B.windows.joinMs)} ms`, `${n0(B.linux.joinMs)} ms`],
										[bm.bots.rows[6], `${f2(B.windows.cpu)} s`, `${f2(B.linux.cpu)} s`],
										[bm.bots.rows[7], `${f1(B.windows.mem)} MiB`, `${f1(B.linux.mem)} MiB`],
										[bm.bots.rows[8], n0(B.windows.chunks), n0(B.linux.chunks)],
									]}
								/>
							</div>
							<div>
								<p className="max-w-[72ch] leading-relaxed">
									{bm.bots.prose}
									{others && bm.bots.proseOthers}
								</p>
								<Src file="bots-windows.json" commit={B.commit} recordedIn={bm.recordedIn} atCommit={bm.atCommit} />
							</div>
						</div>
					</Section>

					{/* ---- a real client ---- */}
					<Section>
						<SectionHead split id="client" title={bm.client.title} lead={<p>{tpl(bm.client.lead, { view: C.view, seconds: C.seconds })}</p>} />
						<Stats
							items={[
								{ label: bm.client.stat95Label, value: `${f2(f25.join.p95)} s`, note: tpl(bm.client.stat95Note, { chunks: n0(f25.join.chunks) }) },
								{ label: bm.client.statAllLabel, value: `${f2(f25.join.all)} s`, note: tpl(bm.client.statAllNote, { chunks: n0(f25.join.chunks) }) },
								{ label: bm.client.statFlyLabel, value: `${f1(f25.had[0])}%`, note: tpl(bm.client.statFlyNote, { blocks: f1(f25.blocks), least: f1(f25.had[1]) }) },
								{ label: bm.client.statMemLabel, value: `${n0(f25.memory.still)} MiB`, note: tpl(bm.client.statMemNote, { view: C.view, idle: n0(f25.memory.idle), peak: n0(f25.memory.peak) }) },
							]}
						/>
						<div className="mt-12 grid grid-cols-1 gap-10 md:grid-cols-2">
							<Fig title={tpl(bm.client.fig25Title, { blocks: n0(f25.blocks) })} note={bm.client.figNote}>
								<FlightChart speed="25" />
							</Fig>
							<Fig title={tpl(bm.client.fig100Title, { blocks: n0(f100.blocks) })} note={bm.client.figNote}>
								<FlightChart speed="100" />
							</Fig>
						</div>
						<div className={cn('mt-6', SPLIT_XL)}>
							<p className="max-w-[72ch] leading-relaxed">
								{tpl(bm.client.prose, { nearest: f25.nearest[0], chunksPerSec: n0(f100.blocks / 16), threads: M.threads, sent: n0(f100.sent) })}
							</p>
							<Disclosure summary={bm.client.wholeTable} className="self-start">
								<div className="overflow-x-auto">
									<Table
										className={`mt-2 ${NUMS}`}
										columns={[{ label: '' }, { label: '25×', num: true }, { label: '100×', num: true }]}
										rows={[
											[bm.client.rows[0], `${f2(f25.join.p95)} s`, `${f2(f100.join.p95)} s`],
											[bm.client.rows[1], `${f2(f25.join.all)} s`, `${f2(f100.join.all)} s`],
											[bm.client.rows[2], f1(f25.blocks), f1(f100.blocks)],
											[bm.client.rows[3], f1(f25.sent), f1(f100.sent)],
											[bm.client.rows[4], `${f1(f25.had[0])}%`, `${f1(f100.had[0])}%`],
											[bm.client.rows[5], `${f1(f25.had[1])}%`, `${f1(f100.had[1])}%`],
											[bm.client.rows[6], `${f2(f25.mspt.mean)} ms`, `${f2(f100.mspt.mean)} ms`],
											[bm.client.rows[7], `${f2(f25.mspt.p99)} ms`, `${f2(f100.mspt.p99)} ms`],
											[bm.client.rows[8], `${f1(f25.memory.idle)} MiB`, `${f1(f100.memory.idle)} MiB`],
											[bm.client.rows[9], `${f1(f25.memory.still)} MiB`, `${f1(f100.memory.still)} MiB`],
											[bm.client.rows[10], `${n0(f25.memory.peak)} MiB`, `${n0(f100.memory.peak)} MiB`],
										]}
									/>
								</div>
							</Disclosure>
						</div>
						<Src file="client-windows.json" commit={C.commit} recordedIn={bm.recordedIn} atCommit={bm.atCommit} />
					</Section>

					{/* ---- packs ---- */}
					<Section>
						<SectionHead
							split
							id="packs"
							title={bm.packs.title}
							lead={
								<p>
									{bm.packs.leadBefore}
									<Link href={lp('/docs/pregen')} className="link">
										<code className="font-mono text-[0.9em]">pregen</code>
									</Link>
									{tpl(bm.packs.leadAfter, { r1: f2(ratio(1)), r32: f2(ratio(32)) })}
								</p>
							}
						/>
						<div className="grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:gap-x-10">
							<Fig title={bm.packs.figCpsTitle} note={bm.packs.figCpsNote}>
								<WorldgenRace />
							</Fig>
							<Fig title={bm.packs.figCpuTitle} note={bm.packs.figCpuNote}>
								<p className="mb-2 font-mono text-xs">{bm.packs.oneThread}</p>
								<CpuBars t={1} />
								<p className="mt-5 mb-2 font-mono text-xs">{bm.packs.eightThreads}</p>
								<CpuBars t={8} />
							</Fig>
						</div>
						<div className="mt-10 overflow-x-auto">
							<Table
								className={NUMS}
								columns={[
									{ label: bm.packs.cols[0] },
									{ label: bm.packs.cols[1], num: true },
									{ label: bm.packs.cols[2], num: true },
									{ label: bm.packs.cols[3], num: true },
									{ label: bm.packs.cols[4], num: true },
									{ label: bm.packs.cols[5], num: true },
								]}
								rows={P.calcite.map((r, i) => [r.threads, <b key="c">{f1(r.cps)}</b>, f1(P.c2me[i].cps), f1(P.paper[i].cps), f1(P.vanilla[i].cps), r.cpu])}
							/>
						</div>
						<div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] md:gap-x-10">
							<Points
								items={bm.packs.pointsLeft.map((pt) =>
									tpl(pt, { packs: P.packs.join(' & '), seed: P.seed, warmup: P.warmup, radius: n0(P.radius), chunks: n0(P.chunks), passes: P.passes }),
								)}
							/>
							<Points
								items={bm.packs.pointsRight.map((pt) =>
									tpl(pt, {
										commit: P.commit,
										fabric: P.versions.fabric,
										paper: P.versions.paper,
										c2me: P.versions.c2me,
										chunky: P.versions.chunky,
										othersCommit: P.othersCommit,
									}),
								)}
							/>
						</div>
						<Src file="terralith-linux.json" commit={P.commit} recordedIn={bm.recordedIn} atCommit={bm.atCommit} />
					</Section>

					{/* ---- vanilla's own worldgen ---- */}
					<Section>
						<SectionHead split id="worldgen" title={bm.worldgen.title} lead={<p>{tpl(bm.worldgen.lead, { r1: f2(wgRatio(1)), r32: f2(wgRatio(32)) })}</p>} />
						<div className="grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:gap-x-10">
							<Fig title={bm.worldgen.figCpsTitle} note={bm.worldgen.figCpsNote}>
								<div className="mb-3 flex flex-wrap gap-[18px] font-mono text-xs leading-none">
									<span>
										<i className="mr-[7px] inline-block h-0.5 w-4 bg-ink align-[3px]" />
										{tpl(bm.worldgen.legendCalcite, { commit: W.commit })}
									</span>
									<span>
										<i className="mr-[7px] inline-block h-0.5 w-4 bg-(image:--u50) bg-size-[8px_2px] align-[3px]" />
										{bm.worldgen.legendC2me}
									</span>
								</div>
								<ThreadsChart />
							</Fig>
							<Fig title={bm.packs.figCpuTitle} note={bm.packs.figCpuNote}>
								<p className="mb-2 font-mono text-xs">{bm.packs.oneThread}</p>
								<CpuBars t={1} which="worldgen" />
								<p className="mt-5 mb-2 font-mono text-xs">{bm.packs.eightThreads}</p>
								<CpuBars t={8} which="worldgen" />
							</Fig>
						</div>
						<div className="mt-10 overflow-x-auto">
							<Table
								className={NUMS}
								columns={[
									{ label: bm.worldgen.cols[0] },
									{ label: bm.worldgen.cols[1], num: true },
									{ label: bm.worldgen.cols[2], num: true },
									{ label: bm.worldgen.cols[3], num: true },
									{ label: bm.worldgen.cols[4], num: true },
									{ label: bm.worldgen.cols[5], num: true },
								]}
								rows={W.runs.map((r, i) => [r.threads, <b key="c">{f1(r.cps)}</b>, f1(W.c2me[i].cps), f1(W.paper[i].cps), f1(W.vanilla[i].cps), r.cpu])}
							/>
						</div>
						<p className="mt-4 max-w-[80ch] font-mono text-xs leading-normal">{tpl(bm.worldgen.note, { passes: W.passes })}</p>
						<Src file="worldgen-linux.json" commit={W.commit} recordedIn={bm.recordedIn} atCommit={bm.atCommit} />
					</Section>

					{/* ---- light ---- */}
					<Section>
						<div className="grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:gap-x-10">
							<SectionHead
								id="light"
								className="mb-0"
								title={bm.light.title}
								lead={
									<>
										<p>{bm.light.p1}</p>
										<p className="mt-4">
											{bm.light.p2Before}
											<Link href={lp('/docs/vanilla')} className="link">
												{bm.light.p2Link}
											</Link>
											{bm.light.p2After}
										</p>
										<p className="mt-4">{bm.light.p3}</p>
									</>
								}
							/>
							<Fig title={bm.light.figTitle} note={bm.light.figNote}>
								<LightBars />
							</Fig>
						</div>
						<p className="mt-5 font-mono text-xs leading-normal">
							{bm.light.runBy}
							<a href={`${SITE.blob}rig/runner/light_timing.calx`} className="link">
								rig/runner/light_timing.calx
							</a>
							{tpl(bm.light.atCommitPrefix, { commit: DATA.light.commit })}
							<a href={`${SITE.blob}bench/README.md#light`} className="link">
								bench/README.md
							</a>
							{bm.light.resultsIn}
						</p>
					</Section>

					{/* ---- run them ---- */}
					<Section>
						<SectionHead split id="run" title={bm.run.title} lead={<p>{bm.run.lead}</p>} />
						<div className={SPLIT_XL}>
							<CodeBlock
								lang="sh"
								code={[
									bm.run.comments[0],
									'calx bench/run.calx --record',
									bm.run.comments[1],
									'calx bench/client.calx --record',
									bm.run.comments[2],
									'calx bench/worldgen.calx --passes 3 --threads 1,2,4,8,16,32 --record',
									bm.run.comments[3],
									'calx bench/terralith.calx --no-packs --record',
									bm.run.comments[4],
									'calx rig/runner/light_timing.calx',
								].join('\n')}
							/>
							<p className="max-w-[72ch] leading-relaxed">
								<a href={`${SITE.blob}bench/README.md`} className="link">
									bench/README.md
								</a>
								{bm.run.proseAfter}
							</p>
						</div>
					</Section>
				</div>
			</div>
		</>
	);
}
