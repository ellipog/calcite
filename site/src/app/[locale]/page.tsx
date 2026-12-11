import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { Flyover } from '@/components/flyover';
import { Bitmap } from '@/components/mark';
import { GenSteps } from '@/components/site/gen-steps';
import { Band, SectionHead, Stats, type Stat } from '@/components/site/parts';
import { PregenRace } from '@/components/site/pregen-race';
import { RestartStrip } from '@/components/site/restart-strip';
import { ScenarioWall } from '@/components/site/scenario-wall';
import { TickBand } from '@/components/site/tick-band';
import { buttonClass, ButtonLink } from '@/components/ui/button';
import { Disclosure, Tag } from '@/components/ui/feedback';
import { CodeBlock } from '@/components/ui/overlay';
import { Tabs } from '@/components/ui/tabs';
import { ICONS, type IconName } from '@/lib/brand/icons';
import { cn } from '@/lib/cn';
import { DATA } from '@/lib/data';
import { t } from '@/lib/i18n/client-en';
import { INTL_LOCALE, isLocale, localePath, type Locale } from '@/lib/i18n/config';
import { getServerDict } from '@/lib/i18n/server';
import { JsonLd, softwareLd, STUDIO, websiteLd } from '@/lib/ld';
import { meta } from '@/lib/meta';
import { differences, phases, probeCases, samples, scenarioNames, uptime, type Phase } from '@/lib/repo';
import { SITE } from '@/lib/site';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
	const { locale } = await params;
	if (!isLocale(locale)) return {};
	const d = getServerDict(locale);
	return meta({ description: d.site.description, path: '/', locale });
}

// The homes sample's saved data and its /sethome, the shortest look at what a plugin is.
function excerpt() {
	const s = samples().find((x) => x.id === 'homes');
	if (!s) return '';
	const lines = s.code.split('\n');
	const from = (re: RegExp) => lines.findIndex((l) => re.test(l));
	const block = (i: number) => {
		const out: string[] = [];
		let depth = 0;
		for (let j = i; j < lines.length; j++) {
			out.push(lines[j]);
			depth += (lines[j].match(/{/g) ?? []).length - (lines[j].match(/}/g) ?? []).length;
			if (depth === 0 && lines[j].includes('}')) break;
		}
		return out;
	};
	const save = from(/^@save\(per: Player\)/), cmd = from(/@command\("sethome"/);
	if (save < 0 || cmd < 0) return lines.slice(0, 30).join('\n');
	const code = (ls: string[]) => ls.filter((l) => !/^\s*\/\//.test(l));
	return [...code(block(save)), '', ...code(block(cmd)).map((l) => l.replace(/^ {4}/, ''))].join('\n');
}

const cell = (i: number) => cn('rule-b py-8', i % 2 === 1 ? 'md:max-xl:rule-l md:max-xl:pl-10' : 'md:max-xl:pr-10', i % 3 !== 0 && 'xl:rule-l xl:pl-10', i % 3 !== 2 && 'xl:pr-10');

// Each feature's icon, in the order the dictionaries list the features.
const FEATURE_ICONS: IconName[] = ['memory', 'player', 'file', 'world', 'lock', 'chunk', 'console', 'tick', 'update'];

function Pending({ phase, plan, inProgress, notBuiltYet, label }: { phase: number; plan: Phase[]; inProgress: string; notBuiltYet: string; label?: string }) {
	const p = plan.find((x) => x.n === phase);
	if (!p || p.state === 'done') return null;
	return <Tag status={p.state === 'now' ? 'running' : 'planned'}>{label ?? (p.state === 'now' ? inProgress : notBuiltYet)}</Tag>;
}

const GEN = (names: readonly [string, string, string, string, string, string, string]) => [
	{ name: names[0], cases: probeCases('structures') },
	{ name: names[1], cases: probeCases('biomes') },
	{ name: names[2], cases: probeCases('noise') + probeCases('density') },
	{ name: names[3], cases: probeCases('surface') },
	{ name: names[4], cases: probeCases('carvers') },
	{ name: names[5], cases: probeCases('features') },
	{ name: names[6], cases: probeCases('light') },
];

const Points = ({ items, className }: { items: ReactNode[]; className?: string }) => (
	<ul className={cn('grid gap-3 text-[17px] leading-normal', className)}>
		{items.map((item, i) => (
			<li key={i} className="relative pl-7">
				<span aria-hidden className="absolute top-[0.55em] left-0 size-[6px] bg-ink" />
				{item}
			</li>
		))}
	</ul>
);

const Code = ({ children }: { children: ReactNode }) => <code className="font-mono text-[0.9em]">{children}</code>;

function Uptime({ locale }: { locale: Locale }) {
	const U = uptime(), C = U.crash;
	const intl = INTL_LOCALE[locale];
	const d = getServerDict(locale).home.uptime;
	const sec = (v: number) => `${v.toLocaleString(intl, { maximumFractionDigits: 2 })} s`;
	const panic = C.ways.find((w) => /^Panic on the server thread/.test(w.name)) ?? C.ways[0];
	const items: Stat[] = [
		{ label: d.statRestartLabel, value: `${U.restart.freeze} ms`, note: d.statRestartNote },
		{ label: d.statCrashLabel, value: sec(panic.back[0]), note: t(d.statCrashNote, { runs: C.runs, worst: sec(panic.back[1]) }) },
		{ label: d.statLostLabel, value: sec(C.rolled), note: t(d.statLostNote, { offRolled: sec(C.offRolled) }) },
	];
	if (C.noneLost) items.push({ label: d.statDupLabel, value: '0', note: t(d.statDupNote, { offDuplicated: C.offDuplicated }) });
	return (
		<Band id="more">
			<SectionHead
				split
				title={d.title}
				lead={
					<p>
						{d.leadBefore}
						<Code>restart</Code>
						{d.leadAfter}
					</p>
				}
				more={
					<Link href={localePath(locale, '/docs/hosting#hot-restarts')} className="link">
						{d.howItWorks}
					</Link>
				}
			/>
			<RestartStrip copy={d.strip} numbers={{ restart: U.restart.freeze, back: panic.back[0], lost: C.rolled, vanillaLost: C.offRolled }} />
			<Stats bleed items={items} />
		</Band>
	);
}

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
	const { locale } = await params;
	if (!isLocale(locale)) notFound();
	const d = getServerDict(locale);
	const h = d.home;
	const intl = INTL_LOCALE[locale];
	const n1 = (v: number) => v.toLocaleString(intl, { maximumFractionDigits: 1 });
	const n0 = (v: number) => Math.round(v).toLocaleString(intl);
	const f3 = (v: number) => v.toLocaleString(intl, { minimumFractionDigits: 3, maximumFractionDigits: 3 });

	const W = DATA.worldgen.runs, F = DATA.flight.runs['25'], B = DATA.bots, M = DATA.machine;
	const top = W[W.length - 1];
	const { phases: plan } = phases();
	const diffs = differences().length;
	const names = scenarioNames(), played = Math.floor(names.length / 100) * 100;
	const light = Math.max(...DATA.light.runs.map((r) => r.x));
	const say = (pt: string) => t(pt, { played: played.toLocaleString(intl), diffs });
	const hostBuilt = plan.find((p) => p.n === 7)?.state === 'done';
	const lp = (p: string) => localePath(locale, p);

	return (
		<>
			<JsonLd things={[websiteLd(locale), STUDIO, softwareLd(locale)]} />
			{/* ---- hero ---- */}
			<section className="flex min-h-[calc(100svh-4rem-1px)] flex-col pt-8 md:pt-[min(3.5rem,5svh)]">
				<div className="wrap grid grid-cols-1 items-end gap-6 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] md:gap-10">
					<div>
						<h1 className="font-display text-[clamp(64px,min(13vw,20svh),240px)] leading-[0.8] font-extrabold tracking-display">
							calcite<span className="sr-only">{h.srSubtitle}</span>
						</h1>
					</div>
					<div className="pb-1">
						<p className="max-w-[44ch] text-lg leading-normal md:text-xl">{d.site.lead}</p>
						<div className="mt-6 flex flex-wrap gap-2.5">
							<ButtonLink href={lp('/download')}>{h.download}</ButtonLink>
							<ButtonLink href={lp('/benchmarks')} variant="secondary">
								{h.benchmarks}
							</ButtonLink>
						</div>
						<Link href={lp('/docs#what-works-today')} className="group mt-5 inline-flex items-center gap-3 text-[15px]">
							<Tag status="running">{h.preRelease}</Tag>
							<span className="group-hover:underline group-hover:decoration-2 group-hover:underline-offset-4">{h.whatWorksToday}</span>
						</Link>
					</div>
				</div>
				<Flyover className="mt-4 flex-1 md:mt-6" cue cps={top.cps} />
			</section>

			{/* ---- restarts and crashes ---- */}
			<Uptime locale={locale} />

			{/* ---- what it does ---- */}
			<Band>
				<SectionHead
					split
					title={h.whatItDoes.title}
					lead={<p>{h.whatItDoes.lead}</p>}
					more={
						<Link href={lp('/docs')} className="link">
							{h.whatItDoes.guideLink}
						</Link>
					}
				/>
				<ul className="grid grid-cols-1 rule-t md:grid-cols-2 xl:grid-cols-3">
					{h.whatItDoes.features.map((f, i) => (
						<li key={f.title} className={cn(cell(i), 'grid grid-cols-[auto_minmax(0,1fr)] gap-x-5')}>
							{FEATURE_ICONS[i] && <Bitmap bits={ICONS[FEATURE_ICONS[i]]} n={16} size={32} className="mt-0.5 text-ink" />}
							<div>
								<div className="flex flex-wrap items-center gap-x-3 gap-y-2">
									<h3 className="font-display text-[22px] leading-tight font-bold tracking-tight">{f.title}</h3>
									<Pending phase={f.phase} plan={plan} inProgress={h.whatItDoes.inProgress} notBuiltYet={h.whatItDoes.notBuiltYet} label={f.pending} />
								</div>
								<p className="mt-2 max-w-[56ch] leading-relaxed">{f.text}</p>
							</div>
						</li>
					))}
				</ul>
			</Band>

			{/* ---- performance ---- */}
			<Band>
				<SectionHead
					split
					title={h.performance.title}
					lead={<p>{t(h.performance.lead, { cpu: M.cpu, threads: M.threads, os: M.os })}</p>}
					more={
						<Link href={lp('/benchmarks')} className="link">
							{h.performance.moreLink}
						</Link>
					}
				/>
				<PregenRace
					className="mb-20"
					packsLabel={d.benchmarks.worldgen.switchLabel}
					copy={{ ...h.performance.race, caption: t(h.performance.race.caption, { total: n0(DATA.packs.chunks), cpu: M.cpu, passes: DATA.worldgen.passes }) }}
				/>
				<TickBand className="mb-14" mean={B.windows.mean} p99={B.windows.p99} max={B.windows.max} runs={B.runs} locale={locale} />
				<Stats
					bleed
					items={[
						{ label: h.performance.stat100Label, value: `${f3(B.windows.mean)} ms`, note: h.performance.stat100Note },
						{ label: h.performance.statJoinLabel, value: `${n1(F.join.all)} s`, note: t(h.performance.statJoinNote, { chunks: n0(F.join.chunks), view: DATA.flight.view }) },
						{ label: h.performance.statMemLabel, value: `${n0(F.memory.idle)} MiB`, note: t(h.performance.statMemNote, { still: n0(F.memory.still), view: DATA.flight.view }) },
						{ label: h.performance.statLightLabel, value: `${light.toLocaleString(intl, { maximumFractionDigits: 2 })}×`, note: h.performance.statLightNote },
					]}
				/>
			</Band>

			{/* ---- parity ---- */}
			<Band id="parity">
				<SectionHead
					split
					title={h.parity.title}
					lead={<p>{h.parity.lead}</p>}
					more={
						<Link href={lp('/docs/vanilla')} className="link">
							{h.parity.moreLink}
						</Link>
					}
				/>
				<GenSteps className="bleed" steps={GEN(h.parity.steps)} />
				<p className="mt-4 max-w-[96ch] font-mono text-xs leading-normal">{h.parity.stripCaption}</p>
				{/* the scenarios' point is said beside the scenarios themselves */}
				<div className="mt-14 grid gap-y-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:items-start lg:gap-x-10">
					<ScenarioWall names={names} label={say(h.parity.points[3])} />
					<p className="max-w-[62ch] text-[17px] leading-normal">{say(h.parity.points[3])}</p>
				</div>
				<Points className="mt-14 md:grid-cols-2 md:gap-x-10 xl:grid-cols-3" items={h.parity.points.filter((_, i) => i !== 3).map(say)} />
			</Band>

			{/* ---- plugins ---- */}
			<Band>
				<div className="grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] lg:gap-16">
					<div>
						<SectionHead className="mb-7" title={h.plugins.title} lead={<p>{h.plugins.lead}</p>} />
						<Points items={h.plugins.points} />
						<p className="mt-7">
							<Link href={lp('/plugins')} className="link">
								{h.plugins.moreLink}
							</Link>
						</p>
					</div>
					<div className="min-w-0 self-center">
						<CodeBlock code={excerpt()} comment="//" lang="calx" copy={false} />
						<p className="mt-3 font-mono text-xs leading-normal">{hostBuilt ? h.plugins.excerptDone : h.plugins.excerptDraft}</p>
					</div>
				</div>
			</Band>

			{/* ---- get started ---- */}
			<Band>
				<div className="grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] lg:gap-16">
					<SectionHead
						className="mb-0"
						title={h.getStarted.title}
						lead={<p>{h.getStarted.lead}</p>}
						more={
							<Link href={lp('/docs/start')} className="link">
								{h.getStarted.moreLink}
							</Link>
						}
					/>
					<div className="grid min-w-0 content-start gap-6">
						<div className="flex flex-wrap gap-2.5">
							<ButtonLink href={lp('/download')}>{h.getStarted.downloadNightly}</ButtonLink>
							<a href={SITE.nightlyRelease} className={buttonClass({ variant: 'secondary' })}>
								{h.getStarted.releaseOnGithub}
							</a>
						</div>
						<p className="text-[17px] leading-normal">
							<Link href={lp('/download#setup')} className="link">
								{h.getStarted.setupLink}
							</Link>
							{h.getStarted.setupAfter}
						</p>
						<p className="text-[17px] leading-normal">
							{h.getStarted.licenseBefore}
							<a href={`${SITE.blob}LICENSE`} className="link">
								{h.getStarted.licenseLink}
							</a>
							{h.getStarted.licenseAfter}
						</p>
						<Disclosure summary={h.getStarted.buildFromSource}>
							<p className="mb-4 max-w-[62ch] text-[15px] leading-normal">{h.getStarted.buildIntro}</p>
							<Tabs
								label={h.getStarted.yourSystem}
								tabs={[
									{
										title: 'Windows',
										content: (
											<CodeBlock
												lang="powershell"
												code={[h.getStarted.commentInstallCalx, 'irm https://calxlang.com/install.ps1 | iex', h.getStarted.commentBuildCalcite, 'git clone https://github.com/ellipog/calcite', 'cd calcite', 'calx build --release src/calcite.calx -o server/calcite.exe', h.getStarted.commentStart, 'cd server', '.\\calcite.exe'].join('\n')}
											/>
										),
									},
									{
										title: 'Linux',
										content: (
											<CodeBlock
												lang="sh"
												code={[h.getStarted.commentInstallCalx, 'curl -fsSL https://calxlang.com/install.sh | sh', h.getStarted.commentBuildCalcite, 'git clone https://github.com/ellipog/calcite', 'cd calcite', 'calx build --release src/calcite.calx -o server/calcite', h.getStarted.commentStart, 'cd server', './calcite'].join('\n')}
											/>
										),
									},
									{
										title: 'macOS',
										content: (
											<CodeBlock
												lang="sh"
												code={[h.getStarted.commentInstallCalx, 'curl -fsSL https://calxlang.com/install.sh | sh', h.getStarted.commentBuildCalcite, 'git clone https://github.com/ellipog/calcite', 'cd calcite', 'calx build --release src/calcite.calx -o server/calcite', h.getStarted.commentStart, 'cd server', './calcite'].join('\n')}
											/>
										),
									},
								]}
							/>
						</Disclosure>
					</div>
				</div>
			</Band>
		</>
	);
}
