import { isLocale } from '@/lib/i18n/config';
import { getServerDict } from '@/lib/i18n/server';
import { card, CARD } from '@/lib/og-card';
import { profileCard } from '@/lib/profile-card';
import { isValidProfileId, peekProfile } from '@/lib/profile-store';

export const alt = 'A Calcite server profile: its tick rate, tick times and where the tick time went';
export const size = CARD;
export const contentType = 'image/png';
export const dynamic = 'force-dynamic';

// A shared profile's numbers can be kept a while, as they never change; a private or gone one's
// card isn't, so the card follows a private profile that's shared later.
export default async function Image({ params }: { params: Promise<{ locale: string; id: string }> }) {
	const { locale, id } = await params;
	const res = isValidProfileId(id) ? await peekProfile(id) : ({ status: 'missing' } as const);
	if (res.status === 'ok') {
		return profileCard(res.profile, { 'Cache-Control': 'public, max-age=600' });
	}
	// Bricolage + DM Mono cover Latin scripts (en/es/pt); CJK locales reuse the crisp English card image while og:title/description stay localized.
	const cardLocale = isLocale(locale) && (locale === 'en' || locale === 'es' || locale === 'pt') ? locale : 'en';
	const p = getServerDict(cardLocale).pages.profile;
	const text = res.status === 'private' ? p.private : p.gone;
	return card({ kicker: p.kicker, title: text.title, line: text.description, cam: 'readme', headers: { 'Cache-Control': 'no-store' } });
}
