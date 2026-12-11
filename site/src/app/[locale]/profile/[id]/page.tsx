import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ProfileViewer } from '@/components/profile/profile-viewer';
import { isLocale } from '@/lib/i18n/config';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
	return {
		title: 'Profile · calcite',
		description: 'Interactive Calcite server profile report.',
		robots: { index: false, follow: false },
	};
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
