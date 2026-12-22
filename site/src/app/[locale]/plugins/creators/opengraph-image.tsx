import { LOCALES } from '@/lib/i18n/config';
import { CARD } from '@/lib/og-card';
import { storeCard } from '@/lib/store/og';

export const alt = 'Creators in the Calcite plugin store';
export const size = CARD;
export const contentType = 'image/png';
export const dynamicParams = false;

export function generateStaticParams() {
	return LOCALES.map((locale) => ({ locale }));
}

export default async function Image({ params }: { params: Promise<{ locale: string }> }) {
	const { locale } = await params;
	return storeCard(locale, 'creators');
}
