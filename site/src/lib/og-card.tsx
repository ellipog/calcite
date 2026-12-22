import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';
import { ordered } from '@/lib/dither/bayer';
import { markBits } from '@/lib/dither/mark';
import { INK, PAPER } from '@/lib/dither/math';
import { CAMS, fade, view } from '@/lib/brand/terrain';
import { snippet } from '@/lib/meta';
import { bitsToPNG } from '@/lib/png';

// A page's card for link previews: the mark and the name small, the section, the page's title
// large and what it's about, over a strip of the world, in one ink, every dot a whole 2 × 2
// pixels. Each section looks at the world from somewhere else. The home page's card, with the
// name large, is app/opengraph-image.tsx.

export const CARD = { width: 1200, height: 630 };

const url = (png: Buffer) => `data:image/png;base64,${png.toString('base64')}`;

/** The cards' two faces: Bricolage for the name and the titles, DM Mono for the rest. */
export async function cardFonts() {
	const dir = join(process.cwd(), 'src/app/fonts');
	const [display, mono] = await Promise.all([readFile(join(dir, 'BricolageGrotesque-ExtraBold.ttf')), readFile(join(dir, 'DMMono-Regular.ttf'))]);
	return [
		{ name: 'Bricolage', data: display, weight: 800 as const, style: 'normal' as const },
		{ name: 'DM Mono', data: mono, weight: 400 as const, style: 'normal' as const },
	];
}

/** The strip of the world along a card's foot, 1200 × 180, seen from `cam`. */
export function world(cam: keyof typeof CAMS) {
	const cols = 600, rows = 90, tone = new Float32Array(cols * rows);
	view(tone, cols, rows, CAMS[cam], { horizon: 0.3 });
	fade(tone, cols, rows, { t: 0.6 });
	return url(bitsToPNG(ordered(tone, cols, rows, 8), cols, rows, 2, INK, PAPER));
}

/** `title` a word at a time, so `mark` stays beside the last one when it takes two lines. */
const marked = (title: string, mark: React.ReactNode) =>
	title.split(' ').map((word, i, words) => (
		<div key={i} style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
			{word}
			{i === words.length - 1 ? mark : null}
		</div>
	));

export async function card({
	kicker = '',
	title,
	line,
	cam = 'social',
	headers,
	art,
	mark: beside,
}: {
	kicker?: string;
	title: string;
	line: string;
	cam?: keyof typeof CAMS;
	headers?: HeadersInit;
	/** A square picture beside the title: a plugin's icon, a creator's avatar. */
	art?: React.ReactNode;
	/** A small mark after the title, on a card with `art`. */
	mark?: React.ReactNode;
}) {
	const strip = world(cam);
	const mark = url(bitsToPNG(markBits(32), 32, 32, 2, INK, null));
	// a long title steps down a size, so it stays on a line and the words under it clear the world
	const big = title.length > 16 ? 84 : 112;
	const showKicker = kicker.trim().length > 0 && kicker.trim().toLowerCase() !== title.trim().toLowerCase();

	return new ImageResponse(
		(
			<div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', background: PAPER, color: INK, position: 'relative' }}>
				{/* eslint-disable-next-line @next/next/no-img-element */}
				<img src={strip} width={1200} height={180} alt="" style={{ position: 'absolute', left: 0, bottom: 0 }} />
				<div style={{ display: 'flex', alignItems: 'center', padding: '60px 72px 0', gap: 18 }}>
					{/* eslint-disable-next-line @next/next/no-img-element */}
					<img src={mark} width={64} height={64} alt="" />
					<div style={{ fontFamily: 'Bricolage', fontSize: 64, lineHeight: 0.86, letterSpacing: '-0.05em' }}>calcite</div>
					{showKicker ? (
						<div style={{ fontFamily: 'DM Mono', fontSize: 24, letterSpacing: '0.08em', textTransform: 'uppercase', marginLeft: 'auto' }}>{kicker}</div>
					) : null}
				</div>
				{art ? null : <div style={{ display: 'flex', padding: '56px 72px 0', fontFamily: 'Bricolage', fontSize: big, lineHeight: 0.92, letterSpacing: '-0.045em', maxWidth: 1100 }}>{title}</div>}
				{art ? null : <div style={{ display: 'flex', padding: '28px 76px 0', fontFamily: 'DM Mono', fontSize: 26, lineHeight: 1.4, maxWidth: 1080 }}>{snippet(line, 160)}</div>}
				{art ? (
					<div style={{ display: 'flex', alignItems: 'center', gap: 40, padding: '48px 72px 0' }}>
						{art}
						<div style={{ display: 'flex', flexDirection: 'column', maxWidth: 840 }}>
							<div style={{ display: 'flex', flexWrap: 'wrap', columnGap: '0.2em', fontFamily: 'Bricolage', fontSize: title.length > 14 ? 64 : 84, lineHeight: 0.92, letterSpacing: '-0.045em' }}>
								{beside ? marked(snippet(title, 40), beside) : snippet(title, 40)}
							</div>
							<div style={{ display: 'flex', paddingTop: 20, fontFamily: 'DM Mono', fontSize: 24, lineHeight: 1.4 }}>{snippet(line, 140)}</div>
						</div>
					</div>
				) : null}
			</div>
		),
		{ ...CARD, fonts: await cardFonts(), headers },
	);
}
