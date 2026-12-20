import { CreatorsLd } from '@/components/store/ld';
import { creatorsMetadata, creatorsPage } from '@/components/store/routes';

export const generateMetadata = creatorsMetadata;
const Creators = creatorsPage;

export default function Page(props: { params: Promise<{ locale: string }> }) {
	return (
		<>
			<Creators {...props} />
			<CreatorsLd params={props.params} />
		</>
	);
}
