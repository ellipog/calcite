import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Flyover } from '@/components/flyover';
import { Bitmap } from '@/components/mark';
import { ActiveServers } from '@/components/site/active-servers';
import { Compatibility } from '@/components/site/compatibility';
import { GenSteps } from '@/components/site/gen-steps';
import { Band, SectionHead, Stats, type Stat } from '@/components/site/parts';
import { PluginPreview } from '@/components/site/plugin-preview';
import { PregenRace } from '@/components/site/pregen-race';
import { RestartStrip } from '@/components/site/restart-strip';
import { ButtonLink } from '@/components/ui/button';
import { ICONS } from '@/lib/brand/icons';
import { DATA } from '@/lib/data';
import { getClientDict } from '@/lib/i18n/client';
import { t } from '@/lib/i18n/client-en';
import { INTL_LOCALE, isLocale, localePath, type Locale } from '@/lib/i18n/config';
import { getServerDict } from '@/lib/i18n/server';
import { JsonLd, softwareLd, STUDIO, websiteLd } from '@/lib/ld';
import { meta } from '@/lib/meta';
import { newestVersion } from '@/lib/releases';
import { compatibilityIndex, probeCases, uptime } from '@/lib/repo';
import { PLUGIN_DOCS } from '@/lib/site';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
	const { locale } = await params;
	if (!isLocale(locale)) return {};
	const d = getServerDict(locale);
	return meta({ description: d.site.description, path: '/', locale });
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
	if (C.noneLost) items.push({ label: d.statDupLabel, value: '0', note: t(d.statDupNote, C.offDuplicated) });
	return (
		<Band id="more">
			<SectionHead
				split
				title={d.title}
				lead={<p>{d.lead}</p>}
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
	const n0 = (v: number) => Math.round(v).toLocaleString(intl);
	const lp = (p: string) => localePath(locale, p);
	const index = compatibilityIndex(locale);
	const tools = getClientDict(locale).tools;
	const guides = [
		{ icon: ICONS.world, path: '/docs/vanilla', label: h.worlds },
		{ icon: ICONS.memory, path: '/benchmarks', label: h.cores },
		{ icon: ICONS.plugin, path: PLUGIN_DOCS, label: h.plugins },
	];

	return (
		<>
			<JsonLd things={[websiteLd(locale), STUDIO, softwareLd(locale, await newestVersion())]} />
			<section className="flex min-h-[calc(100svh-4rem-1px)] flex-col rule-b">
				<div className="grid items-center gap-5 px-(--gutter) pt-[clamp(24px,5svh,76px)] md:grid-cols-[1.15fr_1fr] md:gap-10">
					<h1 className="font-display text-[28vw] leading-[0.84] font-extrabold tracking-display md:text-[min(15.6vw,26svh)]">
						calcite<span className="sr-only">{h.srSubtitle}</span>
					</h1>
					<div className="max-w-[46rem]">
						<p className="max-w-[43ch] text-[clamp(18px,1.6vw,32px)] leading-tight tracking-tight text-pretty">{d.site.lead}</p>
						<div className="mt-5 grid max-w-md grid-cols-2 gap-3 text-center">
							<ButtonLink className="max-lg:px-2!" href={lp('/download')}>{h.download} <span aria-hidden>↓</span></ButtonLink>
							<ButtonLink className="max-lg:px-2!" variant="secondary" href={lp('/download#setup')}>{h.setup}</ButtonLink>
						</div>
						<p className="mt-3 text-sm text-pretty">{h.warning}</p>
					</div>
				</div>
				<Flyover className="mt-4 flex-1" cps={DATA.worldgen.runs.at(-1)!.cps} />
			</section>

			<nav aria-label={d.benchmarks.onThisPage} className="flex gap-6 overflow-x-auto rule-b px-(--gutter) py-4 text-sm whitespace-nowrap [scrollbar-width:thin]">
				{[['compatibility', h.whatWorksToday], ['worldgen', h.performance.title], ['planner', tools.plan], ['more', h.uptime.title], ['parity', h.parity.title], ['sdk', tools.sdk]].map(([id, label]) => (
					<a className="hover:underline" key={id} href={`#${id}`}>{label} <span aria-hidden>↓</span></a>
				))}
			</nav>
			<ActiveServers locale={locale} />
			<Compatibility index={index} title={h.whatWorksToday} notes={h.preRelease} differences={h.differences}>
				<div>
					{guides.map(({ icon, path, label }) => (
						<Link key={path} href={lp(path)} className="group grid grid-cols-[auto_1fr_auto] items-start gap-4 rule-b py-5 first:pt-0 md:gap-6">
							<Bitmap bits={icon} n={16} size={32} className="mt-1" />
							<div>
								<h3 className="text-2xl leading-tight font-bold tracking-tight group-hover:underline">{label.title}</h3>
								<p className="mt-1 max-w-[58ch] text-[17px]">{label.text}</p>
							</div>
							<span aria-hidden className="text-2xl group-hover:translate-x-1">→</span>
						</Link>
					))}
				</div>
			</Compatibility>

			<Band id="worldgen">
				<SectionHead split title={h.performance.title} more={<Link href={lp('/benchmarks')} className="link">{h.performance.moreLink}</Link>} />
				<PregenRace
					packsLabel={d.benchmarks.worldgen.switchLabel}
					copy={{
						...h.performance.race,
						caption: t(h.performance.race.caption, { total: n0(DATA.packs.chunks), cpu: DATA.machine.cpu, passes: DATA.worldgen.passes }),
						captionPacks: t(h.performance.race.captionPacks, { total: n0(DATA.packs.chunks), cpu: DATA.machine.cpu, passes: DATA.packs.passes }),
					}}
				/>
			</Band>
			<Uptime locale={locale} />
			<Band id="parity">
				<SectionHead
					split
					title={h.parity.title}
					lead={<p>{t(h.parity.summary, { sessions: n0(index.tests.length) })}</p>}
					more={<Link href={lp('/docs/vanilla#deliberate-differences')} className="link">{t(h.parity.moreLink, { diffs: n0(index.changes.length) })}</Link>}
				/>
				<GenSteps className="bleed" steps={GEN(h.parity.steps)} overview={h.parity.lead} />
			</Band>
			<PluginPreview />
		</>
	);
}
