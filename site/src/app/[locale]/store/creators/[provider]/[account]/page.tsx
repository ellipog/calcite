import { CreatorLd } from '@/components/store/ld';
import { creatorMetadata, creatorPage } from '@/components/store/routes';

// The locale layout says dynamicParams = false, so publishers from the directory render on each visit.
export const dynamic = 'force-dynamic';
export const generateMetadata = creatorMetadata;
const Creator = creatorPage;

export default function Page(props: { params: Promise<{ locale: string; provider: string; account: string }> }) {
	return (
		<>
			<Creator {...props} />
			<CreatorLd params={props.params} />
		</>
	);
}
