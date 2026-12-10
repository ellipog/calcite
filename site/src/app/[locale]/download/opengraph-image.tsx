import { isLocale, LOCALES } from '@/lib/i18n/config';
import { getServerDict } from '@/lib/i18n/server';
import { card, CARD } from '@/lib/og-card';
import { PAGES } from '@/lib/pages';

export const alt = `${PAGES.download.title}: ${PAGES.download.description}`;
export const size = CARD;
export const contentType = 'image/png';
export const dynamicParams = false;

export function generateStaticParams() {
	return LOCALES.map((locale) => ({ locale }));
}

export default async function Image({ params }: { params: Promise<{ locale: string }> }) {
	const { locale } = await params;
	const cardLocale = isLocale(locale) && (locale === 'en' || locale === 'es' || locale === 'pt') ? locale : 'en';
	const p = getServerDict(cardLocale).pages.download;
	return card({ kicker: p.title, title: p.title, line: p.description, cam: 'readme' });
}
