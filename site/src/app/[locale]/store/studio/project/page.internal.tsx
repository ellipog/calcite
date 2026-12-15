import { Suspense } from 'react';
import { ProjectStudio } from '@/components/store/studio/project';

// The ID is in the query, which only the browser reads.
export default function ProjectStudioPage() {
	return (
		<Suspense>
			<ProjectStudio />
		</Suspense>
	);
}
