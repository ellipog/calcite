import { getToolsDict } from '@/lib/i18n/tools';
import { openGraphLocale, LOCALES } from '@/lib/i18n/config';
import { card, CARD } from '@/lib/og-card';

export const size = CARD;
export const contentType = 'image/png';
export const dynamicParams = false;

export function generateStaticParams() {
	return LOCALES.map((locale) => ({ locale }));
}

export default async function Image({ params }: { params: Promise<{ locale: string }> }) {
	const { locale } = await params;
	const c = getToolsDict(openGraphLocale(locale)).properties;
	return card({ title: c.title, line: c.description, cam: 'readme' });
}
