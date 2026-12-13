import { LOCALES } from '@/lib/i18n/config';
import { card, CARD } from '@/lib/og-card';
import { PAGES } from '@/lib/pages';

export const alt = `${PAGES.profile.title}: ${PAGES.profile.description}`;
export const size = CARD;
export const contentType = 'image/png';
export const dynamicParams = false;

export function generateStaticParams() {
	return LOCALES.map((locale) => ({ locale }));
}

export default async function Image() {
	return card({ kicker: PAGES.profile.title, title: PAGES.profile.title, line: PAGES.profile.description, cam: 'readme' });
}
