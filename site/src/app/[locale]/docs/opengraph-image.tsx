import { isLocale, LOCALES } from '@/lib/i18n/config';
import { getServerDict } from '@/lib/i18n/server';
import { card, CARD } from '@/lib/og-card';
import { guideIndex } from '@/lib/repo';

export const alt = "Calcite's docs: running a Calcite server";
export const size = CARD;
export const contentType = 'image/png';
export const dynamicParams = false;

export function generateStaticParams() {
	return LOCALES.map((locale) => ({ locale }));
}

export default async function Image({ params }: { params: Promise<{ locale: string }> }) {
	const { locale } = await params;
	const cardLocale = isLocale(locale) && (locale === 'en' || locale === 'es' || locale === 'pt') ? locale : 'en';
	const d = guideIndex(cardLocale);
	const kicker = getServerDict(cardLocale).pages.docs.kicker;
	return card({ kicker, title: d.title, line: d.description, cam: 'site' });
}
