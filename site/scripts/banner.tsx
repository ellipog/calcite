// Writes ../assets/logo/calcite-banner.png and calcite-banner-dark.png, the README's header on
// GitHub's light and dark themes: the name over the flight's world, the home page hero's own first
// frame (firstFrame in src/lib/brand/hero.ts), its sky dissolving into the ground. 1600 × 600, in one
// ink, every dot of the world 2 × 2 pixels. There are no words in it but the name: the README says
// the rest in text, which can be translated and read on a phone. Run from site/: bun run banner

import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';
import { BANNER_SEED, firstFrame } from '../src/lib/brand/hero';
import { INK, PAPER } from '../src/lib/dither/math';
import { bitsToPNG, inkPNG } from '../src/lib/png';

const W = 1600, H = 600;
/** Where the world's band starts, behind the name's lower half. */
const TOP = 230;

const cols = W / 2, rows = (H - TOP) / 2, px = new Uint32Array(cols * rows);
firstFrame(px, cols, rows, BANNER_SEED);
const bits = Uint8Array.from(px, (p) => (p ? 1 : 0));

for (const [file, ink, paper] of [['calcite-banner.png', INK, PAPER], ['calcite-banner-dark.png', PAPER, INK]] as const) {
	const world = `data:image/png;base64,${bitsToPNG(bits, cols, rows, 2, ink, paper).toString('base64')}`;
	const img = new ImageResponse(
		(
			<div style={{ width: '100%', height: '100%', display: 'flex', background: paper, color: ink, position: 'relative' }}>
				{/* eslint-disable-next-line @next/next/no-img-element */}
				<img src={world} width={W} height={H - TOP} alt="" style={{ position: 'absolute', left: 0, top: TOP }} />
				<div style={{ position: 'absolute', left: 50, top: 40, fontFamily: 'Bricolage', fontWeight: 800, fontSize: 300, lineHeight: 0.8, letterSpacing: '-0.045em' }}>calcite</div>
			</div>
		),
		{
			width: W,
			height: H,
			fonts: [{ name: 'Bricolage', data: readFileSync(join(process.cwd(), 'src/app/fonts/BricolageGrotesque-ExtraBold.ttf')), weight: 800, style: 'normal' }],
		},
	);
	const out = join(process.cwd(), '../assets/logo', file), png = inkPNG(Buffer.from(await img.arrayBuffer()), ink, paper);
	writeFileSync(out, png);
	console.log('wrote', out, `(${png.length} bytes)`);
}
