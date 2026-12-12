import { notFound } from 'next/navigation';
import { DocsNav } from '@/components/site/docs-nav';
import { docHref, groups } from '@/lib/docs';
import { isLocale, type Locale } from '@/lib/i18n/config';
import { headings, parse, plain } from '@/lib/markdown';
import type { Doc } from '@/lib/repo';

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
	const nav = groups(locale).map((g) => ({
		name: g.name,
		pages: g.pages.map((p) => navPage(p, locale)),
	}));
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
