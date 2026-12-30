import { isLocale, openGraphLocale } from '@/lib/i18n/config';
import { getForumDict } from '@/lib/i18n/forum';
import { CARD, card } from '@/lib/og-card';
import { forumMode } from '@/lib/store/forum-mode';

export const size = CARD;
export const contentType = 'image/png';
export const dynamic = 'force-dynamic';

export default async function Image({ params }: { params: Promise<{ locale: string }> }) {
	const { locale } = await params;
	if (!isLocale(locale) || await forumMode() === 'off') {
		return new Response(null, { status: 404, headers: { 'Cache-Control': 'no-store' } });
	}
	const d = getForumDict(openGraphLocale(locale));
	return card({ title: d.title, line: d.description });
}
