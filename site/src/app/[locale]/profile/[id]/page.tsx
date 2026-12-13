import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ProfileViewer } from '@/components/profile/profile-viewer';
import { isLocale } from '@/lib/i18n/config';
import { getServerDict } from '@/lib/i18n/server';
import { meta } from '@/lib/meta';
import { profilePreview } from '@/lib/profile-preview';
import { isValidProfileId, peekProfile } from '@/lib/profile-store';

export const dynamic = 'force-dynamic';

// A link to a shared profile previews its numbers; a private one's stay with whoever opens it,
// since chat apps keep what they unfurl long after its tab has closed. Read with `peekProfile`, so
// unfurling a private link doesn't claim it.
export async function generateMetadata({ params }: { params: Promise<{ locale: string; id: string }> }): Promise<Metadata> {
	const { locale, id } = await params;
	if (!isLocale(locale)) return {};
	const res = isValidProfileId(id) ? await peekProfile(id) : ({ status: 'missing' } as const);
	const p = getServerDict(locale).pages.profile;
	// a shared profile's own numbers are in English, as the viewer they open is
	const text = res.status === 'ok' ? profilePreview(res.profile) : res.status === 'private' ? p.private : p.gone;
	const m = meta({ title: text.title, description: text.description, path: `/profile/${id}`, locale });
	return { ...m, alternates: { canonical: m.alternates?.canonical }, robots: { index: false, follow: false } };
}

export default async function HostedProfilePage({
	params,
}: {
	params: Promise<{ locale: string; id: string }>;
}) {
	const { locale, id } = await params;
	if (!isLocale(locale)) notFound();
	return <ProfileViewer hostedId={id} />;
}
