import { projectMetadata, projectPage, projectParams } from '@/components/store/routes';

export const dynamicParams = false;
export const generateStaticParams = projectParams('ports');
export const generateMetadata = projectMetadata('ports');
export default projectPage('ports');
