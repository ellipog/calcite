import { ImageResponse } from 'next/og';
import { KIT, logoFile, logoPNG, LOGOS, logoSVG, TONES } from '@/lib/brand/logo';
import { zipOf } from '@/lib/setup/archive';

// The logo's files and the zip with all of them, drawn as the site is built.

export const dynamic = 'force-static';
export const dynamicParams = false;

const FILES = LOGOS.flatMap((id) => TONES.flatMap((tone) => (['svg', 'png'] as const).map((type) => ({ id, tone, type, name: logoFile(id, tone, type) }))));

async function draw({ id, tone, type }: (typeof FILES)[number]): Promise<Uint8Array<ArrayBuffer>> {
	if (type === 'svg') return new TextEncoder().encode(logoSVG(id, tone) + '\n');
	const size = logoPNG(id);
	const src = `data:image/svg+xml;base64,${Buffer.from(logoSVG(id, tone, size.width)).toString('base64')}`;
	// eslint-disable-next-line @next/next/no-img-element
	const png = new ImageResponse(<img src={src} {...size} alt="" />, size);
	return new Uint8Array(await png.arrayBuffer());
}

export const generateStaticParams = () => [KIT, ...FILES.map((f) => f.name)].map((name) => ({ name }));

export async function GET(_req: Request, { params }: { params: Promise<{ name: string }> }) {
	const { name } = await params;
	if (name === KIT) {
		const all = await Promise.all(FILES.map(async (f) => ({ name: f.name, data: await draw(f) })));
		return new Response(zipOf('calcite-brand', all), { headers: { 'Content-Type': 'application/zip' } });
	}
	const file = FILES.find((f) => f.name === name)!;
	return new Response(await draw(file), { headers: { 'Content-Type': file.type === 'svg' ? 'image/svg+xml' : 'image/png' } });
}
