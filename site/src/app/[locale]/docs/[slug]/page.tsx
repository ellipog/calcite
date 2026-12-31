import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { DocPage } from '@/components/site/doc-page';
import { searchTitle } from '@/lib/docs';
import { isLocale } from '@/lib/i18n/config';
import { getServerDict } from '@/lib/i18n/server';
import { article, JsonLd, STUDIO, trail, websiteLd } from '@/lib/ld';
import { meta } from '@/lib/meta';
import { changed, docs } from '@/lib/repo';

export const dynamicParams = false;

export function generateStaticParams() {
	return docs().map((d) => ({ slug: d.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string; slug: string }> }): Promise<Metadata> {
	const { locale, slug } = await params;
	if (!isLocale(locale)) return {};
	const d = docs(locale).find((x) => x.slug === slug);
	if (!d) return {};
	return meta({ title: searchTitle(d, locale), description: d.description, path: `/docs/${slug}`, locale, modified: changed(d.path) });
}

export default async function Page({ params }: { params: Promise<{ locale: string; slug: string }> }) {
	const { locale, slug } = await params;
	if (!isLocale(locale)) notFound();
	const d = docs(locale).find((x) => x.slug === slug);
	if (!d) notFound();
	const path = `/docs/${slug}`;
	const p = getServerDict(locale).pages.docs;
	return (
		<>
			<JsonLd
				things={[
					trail([[p.docsLabel, '/docs'], [d.title, path]], locale),
					article({ title: searchTitle(d, locale), description: d.description, path, locale, language: d.sourcePath === d.path ? 'en' : locale, modified: changed(d.path) }),
					websiteLd(locale),
					STUDIO,
				]}
			/>
			<DocPage doc={d} locale={locale} />
		</>
	);
}
