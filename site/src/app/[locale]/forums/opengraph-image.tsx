import { LOCALES, openGraphLocale } from '@/lib/i18n/config';
import { getForumDict } from '@/lib/i18n/forum';
import { CARD, card } from '@/lib/og-card';

export const size = CARD;
export const contentType = 'image/png';
export const dynamicParams = false;

export function generateStaticParams() {
	return LOCALES.map((locale) => ({ locale }));
}

export default async function Image({ params }: { params: Promise<{ locale: string }> }) {
	const { locale } = await params;
	const d = getForumDict(openGraphLocale(locale));
	return card({ title: d.title, line: d.description });
}
