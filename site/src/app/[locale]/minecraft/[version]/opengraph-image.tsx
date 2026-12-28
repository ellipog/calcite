import { notFound } from 'next/navigation';
import { t } from '@/lib/i18n/client-en';
import { openGraphLocale } from '@/lib/i18n/config';
import { getVersionsDict } from '@/lib/i18n/versions';
import { card, CARD } from '@/lib/og-card';
import { findVersion } from '@/lib/versions';

export const size = CARD;
export const contentType = 'image/png';
// As the page beside it.
export const dynamic = 'force-dynamic';

export default async function Image({ params }: { params: Promise<{ locale: string; version: string }> }) {
	const { locale, version } = await params;
	const found = await findVersion(version);
	if (!found || !('page' in found)) notFound();
	const d = getVersionsDict(openGraphLocale(locale));
	return card({ title: t(d.title, { version }), line: t(d.description, { version }), cam: 'readme' });
}
