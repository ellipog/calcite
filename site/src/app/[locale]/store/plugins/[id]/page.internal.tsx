import { projectMetadata, projectPage, projectParams } from '@/components/store/routes';

export const dynamicParams = false;
export const generateStaticParams = projectParams('plugins');
export const generateMetadata = projectMetadata('plugins');
export default projectPage('plugins');
