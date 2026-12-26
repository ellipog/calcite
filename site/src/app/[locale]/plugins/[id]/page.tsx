import { ProjectLd } from '@/components/store/ld';
import { projectMetadata, projectPage } from '@/components/store/routes';

// The locale layout says dynamicParams = false, so IDs from the directory render on each visit.
export const dynamic = 'force-dynamic';
export const generateMetadata = projectMetadata;
const ProjectView = projectPage;

export default function Page(props: { params: Promise<{ locale: string; id: string }> }) {
	return (
		<>
			<ProjectView {...props} />
			<ProjectLd params={props.params} />
		</>
	);
}
