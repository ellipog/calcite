import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { DocPage } from '@/components/site/doc-page';
import { isLocale } from '@/lib/i18n/config';
import { getServerDict } from '@/lib/i18n/server';
import { article, JsonLd, STUDIO, trail, websiteLd } from '@/lib/ld';
import { meta } from '@/lib/meta';
import { changed, GUIDE, guideIndex } from '@/lib/repo';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
	const { locale } = await params;
	if (!isLocale(locale)) return {};
	const d = guideIndex(locale);
	const p = getServerDict(locale).pages.docs;
	return meta({ title: p.title, description: d.description, path: '/docs', locale, modified: changed(GUIDE) });
}

export default async function Docs({ params }: { params: Promise<{ locale: string }> }) {
	const { locale } = await params;
	if (!isLocale(locale)) notFound();
	const d = guideIndex(locale);
	const p = getServerDict(locale).pages.docs;
	return (
		<>
			<JsonLd
				things={[
					trail([[p.docsLabel, '/docs']], locale),
					article({ title: d.title, description: d.description, path: '/docs', locale, modified: changed(GUIDE) }),
					websiteLd(locale),
					STUDIO,
				]}
			/>
			<DocPage doc={d} kicker={p.kicker} locale={locale} />
		</>
	);
}
