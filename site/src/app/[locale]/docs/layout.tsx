import { notFound } from 'next/navigation';
import { DocsNav } from '@/components/site/docs-nav';
import { docHref, groups } from '@/lib/docs';
import { isLocale } from '@/lib/i18n/config';
import { headings, parse, plain } from '@/lib/markdown';

export default async function DocsLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
	const { locale } = await params;
	if (!isLocale(locale)) notFound();
	const nav = groups(locale).map((g) => ({
		name: g.name,
		pages: g.pages.map((p) => ({
			href: docHref(p, locale), title: p.title,
			sections: headings(parse(p.body)).map((h) => ({ id: h.id, title: plain(h.c) })),
		})),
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
