import { creatorMetadata, creatorPage } from '@/components/store/routes';

// The locale layout says dynamicParams = false, so publishers from the directory render on each visit.
export const dynamic = 'force-dynamic';
export const generateMetadata = creatorMetadata;
export default creatorPage;
