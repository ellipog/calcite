import { isLocale, LOCALES } from '@/lib/i18n/config';
import { getServerDict } from '@/lib/i18n/server';
import { card, CARD } from '@/lib/og-card';
import { PAGES } from '@/lib/pages';

export const alt = `${PAGES.benchmarks.title}: ${PAGES.benchmarks.description}`;
export const size = CARD;
export const contentType = 'image/png';
export const dynamicParams = false;

export function generateStaticParams() {
	return LOCALES.map((locale) => ({ locale }));
}

export default async function Image({ params }: { params: Promise<{ locale: string }> }) {
	const { locale } = await params;
	// Bricolage + DM Mono cover Latin scripts (en/es/pt); CJK locales reuse the crisp English card image while og:title/description stay localized.
	const cardLocale = isLocale(locale) && (locale === 'en' || locale === 'es' || locale === 'pt') ? locale : 'en';
	const p = getServerDict(cardLocale).pages.benchmarks;
	return card({ kicker: p.title, title: p.title, line: p.description, cam: 'cmp' });
}
