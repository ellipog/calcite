import { card, CARD } from '@/lib/og-card';
import { UNSHARED_PROFILE } from '@/lib/pages';
import { profileCard } from '@/lib/profile-card';
import { isValidProfileId, peekProfile } from '@/lib/profile-store';

export const alt = 'A Calcite server profile: its tick rate, tick times and where the tick time went';
export const size = CARD;
export const contentType = 'image/png';
export const dynamic = 'force-dynamic';

// A shared profile's numbers can be kept a while, as they never change; a private or gone one's
// card isn't, so the card follows a private profile that's shared later.
export default async function Image({ params }: { params: Promise<{ locale: string; id: string }> }) {
	const { id } = await params;
	const res = isValidProfileId(id) ? await peekProfile(id) : ({ status: 'missing' } as const);
	if (res.status === 'ok' && res.meta.mode === 'shared') {
		return profileCard(res.profile, { 'Cache-Control': 'public, max-age=600' });
	}
	const text = res.status === 'ok' ? UNSHARED_PROFILE.private : UNSHARED_PROFILE.gone;
	return card({ kicker: 'Profile', title: text.title, line: text.description, cam: 'readme', headers: { 'Cache-Control': 'no-store' } });
}
