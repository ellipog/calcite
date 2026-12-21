import { CARD } from '@/lib/og-card';
import { projectCard } from '@/lib/store/og';

export const alt = 'A plugin in the Calcite plugin store: its first screenshot, or its icon, name and summary';
export const size = CARD;
export const contentType = 'image/png';
// The locale layout says dynamicParams = false, so IDs from the directory render on each visit.
export const dynamic = 'force-dynamic';

export default async function Image({ params }: { params: Promise<{ locale: string; id: string }> }) {
	const { locale, id } = await params;
	return projectCard(locale, 'plugins', id);
}
