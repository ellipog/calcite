import { isLocale, LOCALES } from '@/lib/i18n/config';
import { card, CARD } from '@/lib/og-card';
import { docs } from '@/lib/repo';

export const alt = "A page of Calcite's docs, its title over the world";
export const size = CARD;
export const contentType = 'image/png';
export const dynamicParams = false;

export function generateStaticParams() {
	return LOCALES.flatMap((locale) => docs().map((d) => ({ locale, slug: d.slug })));
}

export default async function Image({ params }: { params: Promise<{ locale: string; slug: string }> }) {
	const { locale, slug } = await params;
	const cardLocale = isLocale(locale) && (locale === 'en' || locale === 'es') ? locale : 'en';
	const d = docs(cardLocale).find((x) => x.slug === slug);
	return card({ kicker: d?.group ?? 'Docs', title: d?.title ?? 'Docs', line: d?.description ?? '', cam: 'site' });
}
