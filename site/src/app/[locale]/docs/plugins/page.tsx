import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { Markdown } from '@/components/markdown';
import { PluginPreview } from '@/components/site/plugin-preview';
import { Callout } from '@/components/ui/feedback';
import { CodeBlock } from '@/components/ui/overlay';
import { Tabs } from '@/components/ui/tabs';
import { cn } from '@/lib/cn';
import { routes } from '@/lib/docs';
import { getClientDict } from '@/lib/i18n/client';
import { HTML_LANG, isLocale, localePath, type Locale } from '@/lib/i18n/config';
import { getServerDict } from '@/lib/i18n/server';
import { getStoreDict } from '@/lib/i18n/store';
import { JsonLd, trail } from '@/lib/ld';
import { inline, plain } from '@/lib/markdown';
import { meta } from '@/lib/meta';
import { localizedPath, phases, pluginGuides, readLocalized, samples, section } from '@/lib/repo';
import { PLUGIN_DOCS, PLUGIN_STORE, SITE } from '@/lib/site';
import { STUDIO } from '@/lib/store/config';

const API = 'plugins/api/HOST_API.md', SAMPLES = 'plugins/samples/README.md';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
	const { locale } = await params;
	if (!isLocale(locale)) return {};
	const p = getServerDict(locale).pages.plugins;
	return meta({ title: p.title, description: p.description, path: PLUGIN_DOCS, locale });
}

function formatStresses(text: string, locale: Locale) {
	if (locale === 'zh' || locale === 'ja') return text;
	const lower = text.charAt(0).toLowerCase() + text.slice(1);
	return /[.。]$/.test(lower) ? lower : `${lower}.`;
}

// The page sits in the docs' reading column, so its headings, text and lists match a Markdown page's
// (components/markdown.tsx).
function Heading({ id, aria, small, top, children }: { id: string; aria: string; small?: boolean; top?: boolean; children: ReactNode }) {
	return (
		<h2
			id={id}
			className={cn(
				'group scroll-mt-24 font-display tracking-tight text-ink',
				small ? 'mb-3 text-[21px] leading-tight font-semibold' : 'mb-4 text-[28px] leading-[1.1] font-bold',
				!small && !top && 'mt-14',
			)}
		>
			{children}
			<a href={`#${id}`} aria-label={aria} className="ml-2 font-mono text-[0.7em] font-normal opacity-0 group-hover:opacity-100 focus-visible:opacity-100">
				#
			</a>
		</h2>
	);
}

const Lead = ({ children }: { children: ReactNode }) => <p className="mb-5 max-w-[68ch] text-[17px] leading-[1.65]">{children}</p>;

function Points({ items }: { items: string[] }) {
	return (
		<ul className="grid gap-2 text-base leading-[1.6]">
			{items.map((t) => (
				<li key={t} className="relative min-w-0 pl-7">
					<span aria-hidden className="absolute top-[0.62em] left-0 size-[6px] bg-ink" />
					{t}
				</li>
			))}
		</ul>
	);
}

export default async function Plugins({ params }: { params: Promise<{ locale: string }> }) {
	const { locale } = await params;
	if (!isLocale(locale)) notFound();
	const sd = getServerDict(locale);
	const pl = sd.plugins;
	const dp = sd.docPage;
	const tools = getClientDict(locale).tools;
	const host = readLocalized(API, locale);
	const drafts = readLocalized(SAMPLES, locale);
	const samplesPath = localizedPath(SAMPLES, locale);
	const r = routes(locale);
	const p7 = phases().phases.find((p) => p.n === 7);
	const guides = pluginGuides(locale);
	const first = guides.find((g) => g.slug === 'first-plugin');
	const draftsBody = section(drafts, '#what-the-drafts-found').replace(/^[^\n#\-*|>].*\n+/, '');
	const aria = dp.sectionLinkAria;
	const toc: [string, string][] = [
		['sdk', tools.sdk],
		['native', pl.nativeTitle],
		['wasm', pl.wasmTitle],
		['guides', pl.coversTitle],
		['where-code-runs', pl.whereTitle],
		['samples', pl.samplesTitle],
		['settled', pl.settledTitle],
	];

	return (
		<div className="grid grid-cols-1 gap-x-14 xl:grid-cols-[minmax(0,1fr)_200px]">
			<JsonLd things={[trail([[sd.pages.docs.docsLabel, '/docs'], [sd.pages.plugins.title, PLUGIN_DOCS]], locale)]} />
			<article className="min-w-0 pt-8 [overflow-wrap:anywhere] lg:pt-0">
				<h1 className="font-display text-[clamp(40px,6vw,68px)] leading-[0.92] font-extrabold tracking-title text-balance">{pl.title}</h1>
				<p className="mt-5 mb-8 max-w-[60ch] text-lg leading-normal md:text-xl">{pl.lead}</p>
				<div className="mb-10 flex flex-wrap gap-x-6 gap-y-3">
					{/* /plugins used to redirect here for good, and a browser that kept that still lands on this page. */}
					<Link href={localePath(locale, PLUGIN_STORE)} className="link">
						{getStoreDict(locale).meta.title} →
					</Link>
					{first && (
						<Link href={localePath(locale, `/docs/${first.slug}`)} lang={first.sourcePath === first.path ? 'en' : undefined} className="link">
							{first.title} →
						</Link>
					)}
					<Link href={localePath(locale, STUDIO)} className="link">
						{getStoreDict(locale).studio.publishPlugin} →
					</Link>
				</div>

				<Heading id="sdk" aria={aria} top>{tools.sdk}</Heading>
				<Lead>{tools.simulation}</Lead>
				<PluginPreview docs />

				<div className="mt-14 grid grid-cols-1 gap-5 sm:grid-cols-2">
					<div className="min-w-0 rule p-5 sm:p-6">
						<Heading id="native" aria={aria} small>{pl.nativeTitle}</Heading>
						<Points items={pl.nativePoints} />
					</div>
					<div className="min-w-0 rule p-5 sm:p-6">
						<Heading id="wasm" aria={aria} small>{pl.wasmTitle}</Heading>
						<Points items={pl.wasmPoints} />
					</div>
				</div>

				<Heading id="guides" aria={aria}>{pl.coversTitle}</Heading>
				<Lead>{pl.coversLead}</Lead>
				<ul className="mb-5 grid grid-cols-1 gap-x-8 sm:grid-cols-2">
					{guides.map((g) => (
						<li key={g.slug} lang={g.sourcePath === g.path ? 'en' : undefined} className="grid content-start gap-1.5 rule-t py-4">
							<Link href={localePath(locale, `/docs/${g.slug}`)} className="link justify-self-start font-display text-[17px] leading-tight font-semibold">
								{g.title}
							</Link>
							<p className="text-[15px] leading-normal">{plain(inline(g.description))}</p>
						</li>
					))}
				</ul>

				<Heading id="where-code-runs" aria={aria}>{pl.whereTitle}</Heading>
				<Lead>{pl.whereLead}</Lead>
				<Markdown source={section(host, '#contexts-and-scopes')} path={localizedPath(API, locale)} routes={r} sectionLinkAria={aria} />

				<Heading id="samples" aria={aria}>{pl.samplesTitle}</Heading>
				<Lead>{pl.samplesLead}</Lead>
				{p7?.state !== 'done' && (
					<div className="mb-6 max-w-[68ch]">
						<Callout title={pl.notBuiltTitle} strong>{pl.notBuiltBody}</Callout>
					</div>
				)}
				<Tabs
					label={pl.samplesTabLabel}
					className="mb-5"
					tabs={samples(locale).map((s) => ({
						title: s.name.replace(/ \(.+\)$/, '').replace(/（.+）$/, ''),
						content: (
							<div className="grid gap-4 pt-4">
								<div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 text-[15px]">
									<p className="max-w-[60ch]">
										<b className="font-semibold">{pl.stressesLabel}</b> {formatStresses(s.stresses, locale)}
									</p>
									<a href={SITE.blob + s.path} className="link font-mono text-xs">
										{s.path}
									</a>
								</div>
								<CodeBlock code={s.code.trimEnd()} lang="calx" comment="//" copy={false} className="max-h-[min(640px,75svh)] overflow-y-auto" />
							</div>
						),
					}))}
				/>

				<Markdown source={section(drafts, '#web-link', { includeHeading: true })} path={samplesPath} routes={r} sectionLinkAria={aria} />
				<Markdown source={section(drafts, '#servers', { includeHeading: true })} path={samplesPath} routes={r} sectionLinkAria={aria} />

				<Heading id="settled" aria={aria}>{pl.settledTitle}</Heading>
				<Lead>{pl.settledLead}</Lead>
				<Markdown source={draftsBody} path={samplesPath} routes={r} sectionLinkAria={aria} />

				<nav lang={HTML_LANG[locale]} aria-label={dp.morePagesAria} className="mt-16 flex flex-wrap gap-x-8 gap-y-3 rule-t pt-6">
					<Link href={localePath(locale, '/docs/host-api')} className="link">
						{pl.hostApiLink}
					</Link>
					<a href={`${SITE.tree}plugins/samples`} className="link">
						{pl.samplesGithubLink}
					</a>
				</nav>
			</article>
			<aside className="max-xl:hidden">
				<nav aria-label={dp.onThisPage} className="sticky top-24 max-h-[calc(100svh-7rem)] overflow-y-auto [overflow-wrap:anywhere]">
					<p className="label mb-3">{dp.onThisPage}</p>
					<ul className="grid gap-2 text-sm leading-snug">
						{toc.map(([id, title]) => (
							<li key={id}>
								<a href={`#${id}`} className="hover:underline hover:decoration-2 hover:underline-offset-4">
									{title}
								</a>
							</li>
						))}
					</ul>
				</nav>
			</aside>
		</div>
	);
}
