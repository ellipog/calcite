import { installScript } from '@/lib/install';

export const dynamic = 'force-static';

export const GET = () => installScript('install.sh', true);
