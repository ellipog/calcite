import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ProfileViewer } from '@/components/profile/profile-viewer';
import { isLocale } from '@/lib/i18n/config';
import { meta } from '@/lib/meta';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
	const { locale } = await params;
	if (!isLocale(locale)) return {};
	return meta({
		title: 'Profiler',
		description: 'Inspect Calcite tick timelines, flamegraphs, entity and block entity hotspots, chunk heatmaps, and lag spikes.',
		path: '/profile',
		locale,
	});
}

export default async function ProfilePage({ params }: { params: Promise<{ locale: string }> }) {
	const { locale } = await params;
	if (!isLocale(locale)) notFound();
	return <ProfileViewer />;
}
