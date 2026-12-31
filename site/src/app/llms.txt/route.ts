import { llmsIndex, plainText } from '@/lib/llms';

export const dynamic = 'force-static';

export const GET = () => plainText(llmsIndex());
