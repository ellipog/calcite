import { CARD } from '@/lib/og-card';
import { creatorCard } from '@/lib/store/og';

export const alt = 'A creator in the Calcite plugin store: their avatar, name and bio';
export const size = CARD;
export const contentType = 'image/png';
// The locale layout says dynamicParams = false, so publishers from the directory render on each visit.
export const dynamic = 'force-dynamic';

export default async function Image({ params }: { params: Promise<{ locale: string; provider: string; account: string }> }) {
	const { locale, provider, account } = await params;
	return creatorCard(locale, provider, account);
}
