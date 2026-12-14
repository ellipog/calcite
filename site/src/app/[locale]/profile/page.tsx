import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ProfileViewer } from '@/components/profile/profile-viewer';
import { isLocale } from '@/lib/i18n/config';
import { getServerDict } from '@/lib/i18n/server';
import { meta } from '@/lib/meta';
import { PAGES } from '@/lib/pages';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
	const { locale } = await params;
	if (!isLocale(locale)) return {};
	const p = getServerDict(locale).pages.profile;
	return meta({ title: p.title, description: p.description, path: PAGES.profile.path, locale });
}

export default async function ProfilePage({ params }: { params: Promise<{ locale: string }> }) {
	const { locale } = await params;
	if (!isLocale(locale)) notFound();
	return <ProfileViewer />;
}
