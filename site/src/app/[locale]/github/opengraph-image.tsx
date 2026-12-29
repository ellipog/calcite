import { openGraphLocale, LOCALES } from '@/lib/i18n/config';
import { getGithubDict } from '@/lib/i18n/github';
import { card, CARD } from '@/lib/og-card';

export const size = CARD;
export const contentType = 'image/png';
export const dynamicParams = false;

export function generateStaticParams() {
	return LOCALES.map((locale) => ({ locale }));
}

export default async function Image({ params }: { params: Promise<{ locale: string }> }) {
	const { locale } = await params;
	const g = getGithubDict(openGraphLocale(locale));
	return card({ title: g.title, line: g.description, cam: 'readme' });
}
