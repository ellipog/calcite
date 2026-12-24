import { pictureNames, readPicture } from '@/lib/repo';

// The guide's pictures, from docs/guide/images/, each a file of the build's.

export const dynamic = 'force-static';
export const dynamicParams = false;

export const generateStaticParams = () => pictureNames().map((name) => ({ name }));

export async function GET(_req: Request, { params }: { params: Promise<{ name: string }> }) {
	const { name } = await params;
	return new Response(new Uint8Array(readPicture(name)), { headers: { 'Content-Type': 'image/png' } });
}
