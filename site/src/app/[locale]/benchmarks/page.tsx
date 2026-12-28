import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { BarChart } from '@/components/charts';
import { FlightChart, LightBars } from '@/components/site/bench-charts';
import { PageNav } from '@/components/site/page-nav';
import { PageHead, SectionHead, SPLIT_XL, Stats } from '@/components/site/parts';
import { WorldgenBench } from '@/components/site/worldgen-bench';
import { Disclosure, Table } from '@/components/ui/feedback';
import { CodeBlock } from '@/components/ui/overlay';
import { cn } from '@/lib/cn';
import { DATA } from '@/lib/data';
import { getClientDict } from '@/lib/i18n/client';
import { t as tpl } from '@/lib/i18n/client-en';
import { INTL_LOCALE, isLocale, localePath } from '@/lib/i18n/config';
import { getServerDict } from '@/lib/i18n/server';
import { JsonLd, trail } from '@/lib/ld';
import { meta } from '@/lib/meta';
import { SITE } from '@/lib/site';
import { steelBenchmarks } from '@/lib/steelmc';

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
	<section className="mt-16 nth-[2]:mt-0">
		<div className="rule-t pt-10">{children}</div>
	</section>
);

const NUMS = 'max-sm:text-[13px]';

export default async function Benchmarks({ params }: { params: Promise<{ locale: string }> }) {
	const { locale } = await params;
	if (!isLocale(locale)) notFound();
	const sd = getServerDict(locale);
	const bm = sd.benchmarks;
	const intl = INTL_LOCALE[locale];
	const f1 = (v: number) => v.toLocaleString(intl, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
	const percent = (v: number) => (v / 100).toLocaleString(intl, { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 });
	const f2 = (v: number) => v.toLocaleString(intl, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
	const n0 = (v: number) => Math.round(v).toLocaleString(intl);
	const lp = (p: string) => localePath(locale, p);

	const CONTENTS = [
		['client', bm.contents.client],
		['worldgen', bm.contents.worldgen],
		['planner', getClientDict(locale).tools.plan],
		['steelmc', 'SteelMC'],
		['light', bm.contents.light],
		['run', bm.contents.run],
	] as const;

	const M = DATA.machine, C = DATA.flight;
	const { release: S, port } = steelBenchmarks();
	const comparison = (data: typeof S) => {
		const square = data.rows.map(r => ({ ...r, name: r.server === 'calcite' ? 'Calcite' : 'SteelMC' }));
		return (
			<>
				<div className={cn('grid gap-10', SPLIT_XL)}>
					<Fig title={bm.worldgen.figCpsTitle} note={bm.worldgen.figScaleNote}>
						<BarChart
							nameW={106}
							rows={square.map(r => {
								const name = `${r.name} ×${r.workers}`;
								const label = n0(r.rate);
								return {
									name, label, v: r.rate, strong: r.server === 'calcite',
									aria: `${r.name}, ${r.workers} ${bm.steel.workers}, ${label} ${bm.worldgen.figCpsTitle}`,
									tip: `${name} · ${label}`,
								};
							})}
						/>
					</Fig>
					<div className="min-w-0 overflow-x-auto">
						<Table
							className={NUMS}
							columns={[
								{ label: bm.steel.server }, { label: bm.steel.workers, num: true },
								{ label: 'Minecraft', num: true }, { label: bm.steel.task, num: true }, { label: bm.steel.total, num: true },
							]}
							rows={square.map(r => [r.name, n0(r.workers), r.minecraft, f2(r.seconds) + ' s', f2(r.total) + ' s'])}
						/>
					</div>
				</div>
				<p className="mt-5 font-mono text-xs leading-relaxed break-words">
					{bm.recordedIn}<a href={`${SITE.blob}bench/results/${data.file}`} className="link">{data.file}</a>
					{' · Calcite '}<a href={`https://github.com/ellipog/calcite/tree/${square[0].commit}`} className="link">{square[0].commit.slice(0, 10)}</a>{' · SteelMC '}
					<a href={`https://github.com/Steel-Foundation/SteelMC/tree/${square[1].commit}`} className="link">{square[1].commit.slice(0, 10)}</a>
				</p>
			</>
		);
	};
	const f25 = C.runs['25'], f100 = C.runs['100'];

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

					{/* ---- a real client ---- */}
					<Section>
						<SectionHead split id="client" title={bm.client.title} lead={<p>{tpl(bm.client.lead, { view: C.view, seconds: C.seconds })}</p>} />
						<Stats
							items={[
								{ label: bm.client.stat95Label, value: `${f2(f25.join.p95)} s`, note: tpl(bm.client.stat95Note, { chunks: n0(f25.join.chunks) }) },
								{ label: bm.client.statAllLabel, value: `${f2(f25.join.all)} s`, note: tpl(bm.client.statAllNote, { chunks: n0(f25.join.chunks) }) },
								{ label: bm.client.statFlyLabel, value: percent(f25.had[0]), note: tpl(bm.client.statFlyNote, { blocks: f1(f25.blocks), least: f1(f25.had[1]) }) },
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
											[bm.client.rows[4], percent(f25.had[0]), percent(f100.had[0])],
											[bm.client.rows[5], percent(f25.had[1]), percent(f100.had[1])],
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
						<Src file={C.file} commit={C.commit} recordedIn={bm.recordedIn} atCommit={bm.atCommit} />
					</Section>

					{/* ---- worldgen (vanilla & data packs) ---- */}
					<Section>
						<WorldgenBench copy={bm.worldgen} pregenHref={lp('/docs/pregen')} recordedIn={bm.recordedIn} atCommit={bm.atCommit} />
					</Section>

					<Section>
						<SectionHead
							split
							id="steelmc"
							title={bm.steel.title}
							lead={<p>{tpl(bm.steel.lead, { chunks: n0(S.chunks), passes: S.passes, cpu: S.machine.cpu, os: S.machine.os })}</p>}
						/>
						{comparison(S)}
						<p className="mt-6 max-w-[78ch] leading-relaxed">
							{bm.steel.note}{' '}
							<a href={`${SITE.blob}bench/README.md#steelmc`} className="link">{bm.steel.method}</a>
						</p>
						<Disclosure className="mt-6" summary={bm.steel.port} big>
							{comparison(port)}
						</Disclosure>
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
									'calx bench/client.calx --record',
									bm.run.comments[1],
									'calx bench/worldgen.calx --passes 3 --threads 1,2,4,8,16,32 --servers calcite,pumpkin --workloads vanilla --record',
									bm.run.comments[2],
									'calx bench/worldgen.calx --passes 3 --threads 1,2,4,8,16,32 --record',
									bm.run.comments[3],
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
