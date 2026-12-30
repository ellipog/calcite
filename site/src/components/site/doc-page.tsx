// A docs page: its title and description, the Markdown, what's on the page beside it on a wide
// screen, the pages before and after it, and where its source is.

import Link from 'next/link';
import { Markdown } from '@/components/markdown';
import { ForumLink } from '@/components/store/forum-visibility';
import { Accordion, Table } from '@/components/ui/feedback';
import { docHref, routes } from '@/lib/docs';
import { getClientDict } from '@/lib/i18n/client';
import { DEFAULT_LOCALE, HTML_LANG, localePath, type Locale } from '@/lib/i18n/config';
import { getForumDict } from '@/lib/i18n/forum';
import { getServerDict } from '@/lib/i18n/server';
import { SETTING_ABOUT } from '@/lib/i18n/settings-docs';
import { headings, parse, plain } from '@/lib/markdown';
import { calciteSettings, differences, docs, type Doc } from '@/lib/repo';
import { SITE } from '@/lib/site';

function Settings({ locale }: { locale: Locale }) {
	const dp = getServerDict(locale).docPage;
	const overrides = locale === 'en' ? undefined : SETTING_ABOUT[locale];
	return (
		<div className="mb-6 overflow-x-auto">
			<Table
				stack
				// set shares, since a default can be a whole sentence and would take the text's room
				className="text-[15px] leading-[1.45] sm:min-w-[560px] sm:table-fixed [&_tbody>tr>*]:align-top sm:[&_thead_th:nth-child(1)]:w-[32%] sm:[&_thead_th:nth-child(2)]:w-[22%]"
				columns={[{ label: dp.colSetting }, { label: dp.colDefault }, { label: dp.colWhatItDoes }]}
				rows={calciteSettings().map((s) => [
					<code key="n" className="font-mono text-[0.9em] font-medium text-ink">
						{s.name}
					</code>,
					<code key="v" className="font-mono text-[0.9em] text-sky">
						{s.value === '' ? dp.emptyVal : s.value}
					</code>,
					overrides?.[s.name] ?? s.about,
				])}
			/>
		</div>
	);
}

function Differences({ locale }: { locale: Locale }) {
	const r = routes(locale);
	const dp = getServerDict(locale).docPage;
	return (
		<div className="mb-6 max-w-[76ch]">
			<Accordion
				items={differences().map((d) => ({
					q: (
						<span className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
							{d.title}
							<span className="font-mono text-xs font-normal">{dp.kindLabels[d.kind] ?? d.kind}</span>
						</span>
					),
					a: <Markdown source={d.body} path={`rig/differences/${d.slug}.md`} routes={r} sectionLinkAria={dp.sectionLinkAria} className="pt-1 [&_p]:text-base" />,
				}))}
			/>
		</div>
	);
}

export function DocPage({ doc, locale = DEFAULT_LOCALE }: { doc: Doc; locale?: Locale }) {
	const all = docs(locale), i = all.findIndex((d) => d.slug === doc.slug);
	const prev = doc.slug ? (i > 0 ? all[i - 1] : null) : null, next = doc.slug ? all[i + 1] : all[0];
	const toc = headings(parse(doc.body)).filter((h) => h.level === 2);
	const home = getServerDict(locale).home;
	const actions = doc.slug === 'pregen' ? [['/benchmarks#planner', getClientDict(locale).tools.plan]]
		: ['', 'start', 'configuration'].includes(doc.slug) ? [
			['/download', getServerDict(locale).download.title], ['/download#setup', home.setup],
		] : [];
	const dp = getServerDict(locale).docPage;
	return (
		<div className="grid grid-cols-1 gap-x-14 xl:grid-cols-[minmax(0,1fr)_200px]">
			<article lang={doc.sourcePath === doc.path ? 'en' : undefined} className="min-w-0 pt-8 [overflow-wrap:anywhere] lg:pt-0">
				<h1 className="font-display text-[clamp(40px,6vw,68px)] leading-[0.92] font-extrabold tracking-title text-balance">{doc.title}</h1>
				<p className="mt-5 mb-8 max-w-[60ch] text-lg leading-normal md:text-xl">{doc.description}</p>
				{actions.length > 0 && (
					<div className="mb-10 flex flex-wrap gap-x-6 gap-y-3">
						{actions.map(([path, text]) => <Link key={path} href={localePath(locale, path)} className="link">{text} →</Link>)}
					</div>
				)}
				<Markdown
					source={doc.body}
					path={doc.sourcePath}
					routes={routes(locale)}
					skipTitle
					sectionLinkAria={dp.sectionLinkAria}
					directives={{ 'calcite.properties': <Settings locale={locale} />, differences: <Differences locale={locale} /> }}
				/>
				<div className="peer empty:hidden">
					<ForumLink locale={locale} area="guide">{getForumDict(locale).guideLink} →</ForumLink>
				</div>
				<nav lang={HTML_LANG[locale]} aria-label={dp.morePagesAria} className="mt-6 grid grid-cols-1 gap-4 rule-t pt-6 peer-empty:mt-16 sm:grid-cols-2">
					{prev ? (
						<Link href={docHref(prev, locale)} className="group grid gap-1.5 rule p-4">
							<span className="font-mono text-xs">{dp.prev}</span>
							<span lang={prev.sourcePath === prev.path ? 'en' : undefined} className="font-display text-lg font-bold group-hover:underline group-hover:decoration-2 group-hover:underline-offset-4">{prev.title}</span>
						</Link>
					) : (
						<span />
					)}
					{next && (
						<Link href={docHref(next, locale)} className="group grid gap-1.5 rule p-4 text-right">
							<span className="font-mono text-xs">{dp.next}</span>
							<span lang={next.sourcePath === next.path ? 'en' : undefined} className="font-display text-lg font-bold group-hover:underline group-hover:decoration-2 group-hover:underline-offset-4">{next.title}</span>
						</Link>
					)}
				</nav>
				<p lang={HTML_LANG[locale]} className="mt-6 font-mono text-xs leading-normal">
					{dp.sourcePrefix}
					<a href={SITE.blob + doc.sourcePath} className="link">
						{doc.sourcePath}
					</a>
					{dp.sourceSuffix}
				</p>
			</article>
			{toc.length > 2 && (
				<aside className="max-xl:hidden">
					<nav aria-label={dp.onThisPage} className="sticky top-24 max-h-[calc(100svh-7rem)] overflow-y-auto [overflow-wrap:anywhere]">
						<p className="label mb-3">{dp.onThisPage}</p>
						<ul className="grid gap-2 text-sm leading-snug">
							{toc.map((h) => (
								<li key={h.id}>
									<a href={`#${h.id}`} className="hover:underline hover:decoration-2 hover:underline-offset-4">
										{plain(h.c)}
									</a>
								</li>
							))}
						</ul>
					</nav>
				</aside>
			)}
		</div>
	);
}
