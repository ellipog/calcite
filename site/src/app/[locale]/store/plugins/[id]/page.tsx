import { ProjectLd } from '@/components/store/ld';
import { projectMetadata, projectPage } from '@/components/store/routes';

// The locale layout says dynamicParams = false, so IDs from the directory render on each visit.
export const dynamic = 'force-dynamic';
export const generateMetadata = projectMetadata('plugins');
const Project = projectPage('plugins');

export default function Page(props: { params: Promise<{ locale: string; id: string }> }) {
	return (
		<>
			<Project {...props} />
			<ProjectLd tab="plugins" params={props.params} />
		</>
	);
}
