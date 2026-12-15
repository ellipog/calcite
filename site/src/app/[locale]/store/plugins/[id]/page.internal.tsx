import { projectMetadata, projectPage } from '@/components/store/routes';

// The locale layout says dynamicParams = false, so IDs from the directory render on each visit.
export const dynamic = 'force-dynamic';
export const generateMetadata = projectMetadata('plugins');
export default projectPage('plugins');
