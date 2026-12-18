import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Markdown } from '@/components/markdown';
import { Band, PageHead, SectionHead } from '@/components/site/parts';
import { PluginPreview } from '@/components/site/plugin-preview';
import { Callout } from '@/components/ui/feedback';
import { CodeBlock } from '@/components/ui/overlay';
import { Tabs } from '@/components/ui/tabs';
import { Panel } from '@/components/ui/text';
import { cn } from '@/lib/cn';
import { routes } from '@/lib/docs';
import { isLocale, localePath, type Locale } from '@/lib/i18n/config';
import { getServerDict } from '@/lib/i18n/server';
import { getStoreDict } from '@/lib/i18n/store';
import { JsonLd, trail } from '@/lib/ld';
import { inline, plain } from '@/lib/markdown';
import { meta } from '@/lib/meta';
import { localizedPath, phases, pluginGuides, readLocalized, samples, section } from '@/lib/repo';
import { PLUGIN_DOCS, SITE } from '@/lib/site';
import { STUDIO } from '@/lib/store/config';

const API = 'plugins/api/HOST_API.md', SAMPLES = 'plugins/samples/README.md';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
	const { locale } = await params;
	if (!isLocale(locale)) return {};
	const p = getServerDict(locale).pages.plugins;
	return meta({ title: p.title, description: p.description, path: PLUGIN_DOCS, locale });
}

const across = (n: number) => (n % 5 === 0 ? 'xl:grid-cols-5' : n % 4 === 0 ? 'xl:grid-cols-4' : 'xl:grid-cols-3');

function formatStresses(text: string, locale: Locale) {
	if (locale === 'zh' || locale === 'ja') return text;
	const lower = text.charAt(0).toLowerCase() + text.slice(1);
	return /[.。]$/.test(lower) ? lower : `${lower}.`;
}

export default async function Plugins({ params }: { params: Promise<{ locale: string }> }) {
	const { locale } = await params;
	if (!isLocale(locale)) notFound();
	const sd = getServerDict(locale);
	const pl = sd.plugins;
	const host = readLocalized(API, locale);
	const drafts = readLocalized(SAMPLES, locale);
	const r = routes(locale);
	const p7 = phases().phases.find((p) => p.n === 7);
	const guides = pluginGuides(locale);
	const draftsBody = section(drafts, '#what-the-drafts-found').replace(/^[^\n#\-*|>].*\n+/, '');

	return (
		<>
			<JsonLd things={[trail([[sd.pages.docs.docsLabel, '/docs'], [sd.pages.plugins.title, PLUGIN_DOCS]], locale)]} />
			<PageHead title={pl.title} lead={<p>{pl.lead}</p>} />
			<div className="wrap mt-4 mb-8">
				<Link className="link" href={localePath(locale, STUDIO)}>{getStoreDict(locale).studio.publishPlugin}</Link>
			</div>
			<PluginPreview full />

			<section className="wrap mt-8">
				<div className="grid grid-cols-1 gap-5 md:grid-cols-2">
					<Panel className="grid content-start gap-4">
						<h2 className="font-display text-3xl leading-tight font-bold tracking-tight">{pl.nativeTitle}</h2>
						<ul className="grid gap-2.5 leading-normal">
							{pl.nativePoints.map((t) => (
								<li key={t} className="relative pl-6">
									<span aria-hidden className="absolute top-[0.55em] left-0 size-[6px] bg-ink" />
									{t}
								</li>
							))}
						</ul>
					</Panel>
					<Panel className="grid content-start gap-4">
						<h2 className="font-display text-3xl leading-tight font-bold tracking-tight">{pl.wasmTitle}</h2>
						<ul className="grid gap-2.5 leading-normal">
							{pl.wasmPoints.map((t) => (
								<li key={t} className="relative pl-6">
									<span aria-hidden className="absolute top-[0.55em] left-0 size-[6px] bg-ink" />
									{t}
								</li>
							))}
						</ul>
					</Panel>
				</div>
			</section>

			<Band>
				<SectionHead split title={pl.coversTitle} lead={<p>{pl.coversLead}</p>} />
				<div className={cn('grid grid-cols-1 rule-r rule-b md:grid-cols-2', across(guides.length))}>
					{guides.map((g) => (
						<div key={g.slug} className="grid content-start gap-2 rule-t rule-l p-5">
							<h3 className="font-display text-lg leading-tight font-bold">
								<Link href={localePath(locale, `/docs/${g.slug}`)} className="link">
									{g.title}
								</Link>
							</h3>
							<p className="text-[15px] leading-normal">{plain(inline(g.description))}</p>
						</div>
					))}
				</div>
			</Band>

			<Band>
				<div className="grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] lg:gap-16">
					<SectionHead className="mb-0" title={pl.whereTitle} lead={<p>{pl.whereLead}</p>} />
					<div className="min-w-0">
						<Markdown source={section(host, '#contexts-and-scopes')} path={localizedPath(API, locale)} routes={r} sectionLinkAria={sd.docPage.sectionLinkAria} />
					</div>
				</div>
			</Band>

			<Band>
				<SectionHead split title={pl.samplesTitle} lead={<p>{pl.samplesLead}</p>} />
				{p7?.state !== 'done' && (
					<div className="mb-6 max-w-[72ch]">
						<Callout title={pl.notBuiltTitle} strong>{pl.notBuiltBody}</Callout>
					</div>
				)}
				<Tabs
					label={pl.samplesTabLabel}
					tabs={samples(locale).map((s) => ({
						title: s.name.replace(/ \(.+\)$/, '').replace(/（.+）$/, ''),
						content: (
							<div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,2.6fr)] xl:gap-x-10 xl:pt-4">
								<div className="grid content-start gap-3 text-[15px]">
									<p className="max-w-[48ch]">
										<b className="font-semibold">{pl.stressesLabel}</b> {formatStresses(s.stresses, locale)}
									</p>
									<a href={SITE.blob + s.path} className="link justify-self-start font-mono text-xs">
										{s.path}
									</a>
								</div>
								<CodeBlock code={s.code.trimEnd()} lang="calx" comment="//" copy={false} className="max-h-[560px] overflow-y-auto xl:max-h-[min(760px,80svh)]" />
							</div>
						),
					}))}
				/>
			</Band>

			<Band>
				<div className="grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] lg:gap-16">
					<SectionHead className="mb-0" title={pl.settledTitle} lead={<p>{pl.settledLead}</p>} />
					<div className="min-w-0">
						<Markdown source={draftsBody} path={SAMPLES} routes={r} sectionLinkAria={sd.docPage.sectionLinkAria} />
					</div>
				</div>
			</Band>

			<section className="mt-24 rule-t">
				<div className="wrap flex flex-wrap gap-x-8 gap-y-3 pt-8">
					<Link href={localePath(locale, '/docs/host-api')} className="link">
						{pl.hostApiLink}
					</Link>
					<a href={`${SITE.tree}plugins/samples`} className="link">
						{pl.samplesGithubLink}
					</a>
				</div>
			</section>
		</>
	);
}
