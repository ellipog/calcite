import { notFound } from 'next/navigation';
import { DocsNav } from '@/components/site/docs-nav';
import { docHref, groups } from '@/lib/docs';
import { isLocale, localePath, type Locale } from '@/lib/i18n/config';
import { getServerDict } from '@/lib/i18n/server';
import { headings, parse, plain } from '@/lib/markdown';
import type { Doc } from '@/lib/repo';
import { PLUGIN_DOCS } from '@/lib/site';

// The same docs appear in every page's search menu during static generation.
const sections = new WeakMap<Doc, { id: string; title: string }[]>();

function navPage(page: Doc, locale: Locale) {
	let entries = sections.get(page);
	if (!entries) {
		entries = headings(parse(page.body)).map((h) => ({ id: h.id, title: plain(h.c) }));
		sections.set(page, entries);
	}
	const prefix = /^plugin-api-(event|provider)$/.exec(page.slug)?.[1];
	return { href: docHref(page, locale), title: prefix ? `${page.title} (${prefix}_*)` : page.title, sections: entries };
}

export default async function DocsLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
	const { locale } = await params;
	if (!isLocale(locale)) notFound();
	const overview = { href: localePath(locale, PLUGIN_DOCS), title: getServerDict(locale).pages.plugins.title, sections: [] };
	const nav = groups(locale).map((g) => {
		const pages = g.pages.map((p) => navPage(p, locale));
		if (g.pages.some((p) => p.slug === 'host-api')) pages.unshift(overview);
		return { name: g.name, pages };
	});
	// the docs are for reading, so they keep the narrower frame while the rest of the site spans the page
	return (
		<div data-frame="narrow" className="wrap grid grid-cols-1 gap-x-14 pt-8 lg:grid-cols-[220px_minmax(0,1fr)] lg:pt-14">
			<aside>
				<DocsNav groups={nav} />
			</aside>
			<div className="min-w-0">{children}</div>
		</div>
	);
}
