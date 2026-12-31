import { ImageResponse } from 'next/og';
import { firstFrame } from '@/lib/brand/hero';
import { markBits } from '@/lib/dither/mark';
import { INK, PAPER } from '@/lib/dither/math';
import { openGraphLocale } from '@/lib/i18n/config';
import { getServerDict } from '@/lib/i18n/server';
import { cardFonts } from '@/lib/og-card';
import { bitsToPNG } from '@/lib/png';

// The card link previews show: the mark, the name and the catch phrase over the home page's world of
// blocks, in one ink, every dot a whole 2 × 2 pixels. The text is set, not dithered, as the brand
// has it.

export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

/** A hill with a few trees near enough to read as Minecraft's in a small preview. */
const SEED = 31339;
/** The world is drawn COLS × ROWS dots, tall so that the trees are large, and the card shows BAND rows of it from TOP. */
const COLS = 600, ROWS = 420, TOP = 50, BAND = 166;

const url = (png: Buffer) => `data:image/png;base64,${png.toString('base64')}`;

export default async function Image(props?: { params?: Promise<{ locale?: string }> }) {
	const locale = openGraphLocale((await props?.params)?.locale ?? 'en');
	const px = new Uint32Array(COLS * ROWS);
	firstFrame(px, COLS, ROWS, SEED);
	const band = Uint8Array.from(px.subarray(TOP * COLS, (TOP + BAND) * COLS), (p) => (p ? 1 : 0));
	const world = url(bitsToPNG(band, COLS, BAND, 2, INK, PAPER));
	const mark = url(bitsToPNG(markBits(32), 32, 32, 4, INK, null));

	return new ImageResponse(
		(
			<div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', background: PAPER, color: INK, position: 'relative' }}>
				{/* First, so its paper doesn't cover the feet of the phrase's letters. */}
				<img src={world} width={size.width} height={BAND * 2} alt="" style={{ position: 'absolute', left: 0, bottom: 0 }} />
				<div style={{ display: 'flex', alignItems: 'center', padding: '48px 72px 0', gap: 30 }}>
					<img src={mark} width={128} height={128} alt="" />
					<div style={{ fontFamily: 'Bricolage', fontSize: 160, lineHeight: 0.86, letterSpacing: '-0.05em' }}>calcite</div>
				</div>
				<div style={{ display: 'flex', padding: '20px 76px 0', fontFamily: 'DM Mono', fontSize: 56, lineHeight: 1.3 }}>{getServerDict(locale).site.phrase}</div>
			</div>
		),
		{ ...size, fonts: await cardFonts() },
	);
}
