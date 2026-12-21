import { BrowseLd } from '@/components/store/ld';
import { browseMetadata, browsePage } from '@/components/store/routes';

export const generateMetadata = browseMetadata('plugins');
const Browse = browsePage('plugins');

export default function Page(props: { params: Promise<{ locale: string }> }) {
	return (
		<>
			<Browse {...props} />
			<BrowseLd tab="plugins" params={props.params} />
		</>
	);
}
