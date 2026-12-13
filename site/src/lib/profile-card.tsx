import { ImageResponse } from 'next/og';
import { ordered } from '@/lib/dither/bayer';
import { markBits } from '@/lib/dither/mark';
import { INK, PAPER } from '@/lib/dither/math';
import { CARD, cardFonts } from '@/lib/og-card';
import { bitsToPNG } from '@/lib/png';
import { profilePreview, tickTones } from '@/lib/profile-preview';
import type { CalciteProfile } from '@/lib/profile-types';

// A shared profile's card for link previews: its tick rate large, the mean and slowest tick beside
// it, where the tick time went as one bar, and its ticks along the bottom where the other cards
// show the world. One ink on paper, every shade a dither of whole 2 × 2 pixels, as the profiler
// draws them.

const url = (png: Buffer) => `data:image/png;base64,${png.toString('base64')}`;
const dots = (tone: Float32Array, cols: number, rows: number) => url(bitsToPNG(ordered(tone, cols, rows, 8), cols, rows, 2, INK, PAPER));

const PAD = 72;
const BAR_COLS = (CARD.width - PAD * 2) / 2;
const BAR_ROWS = 14;
const TICK_COLS = CARD.width / 2;
const TICK_ROWS = 60;

/** A filled box with a solid edge, `cols` × `rows` dots. */
function framed(cols: number, rows: number, fill: (x: number) => number) {
	const tone = new Float32Array(cols * rows);
	for (let y = 0; y < rows; y++)
		for (let x = 0; x < cols; x++) tone[y * cols + x] = x === 0 || y === 0 || x === cols - 1 || y === rows - 1 ? 1 : fill(x);
	return tone;
}

function Label({ children }: { children: string }) {
	return <div style={{ fontFamily: 'DM Mono', fontSize: 22, letterSpacing: '0.08em', textTransform: 'uppercase' }}>{children}</div>;
}

function Figure({ label, value, unit, size }: { label: string; value: string; unit: string; size: number }) {
	return (
		<div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
			<Label>{label}</Label>
			<div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
				<div style={{ fontFamily: 'Bricolage', fontSize: size, lineHeight: 0.86, letterSpacing: '-0.035em' }}>{value}</div>
				<div style={{ fontFamily: 'DM Mono', fontSize: 28 }}>{unit}</div>
			</div>
		</div>
	);
}

export async function profileCard(profile: CalciteProfile, headers?: HeadersInit) {
	const v = profilePreview(profile);
	const mark = url(bitsToPNG(markBits(32), 32, 32, 2, INK, null));

	// The phases side by side, each as wide as its share, a dot of paper between them.
	const edges: { end: number; tone: number }[] = [];
	let acc = 0;
	for (const ph of v.phases) edges.push({ end: Math.round((acc += ph.share) * (BAR_COLS - 2)) + 1, tone: ph.tone });
	const bar = v.phases.length
		? dots(
				framed(BAR_COLS, BAR_ROWS, (x) => {
					const i = edges.findIndex((e) => x < e.end);
					if (i < 0) return 0;
					return x === edges[i].end - 1 && i < edges.length - 1 ? 0 : edges[i].tone;
				}),
				BAR_COLS,
				BAR_ROWS,
			)
		: null;
	const swatches = v.phases.map((ph) => dots(framed(8, 8, () => ph.tone), 8, 8));
	const ticks = tickTones(profile, TICK_COLS, TICK_ROWS);

	return new ImageResponse(
		(
			<div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', background: PAPER, color: INK, position: 'relative' }}>
				{ticks ? (
					// eslint-disable-next-line @next/next/no-img-element
					<img src={dots(ticks, TICK_COLS, TICK_ROWS)} width={CARD.width} height={TICK_ROWS * 2} alt="" style={{ position: 'absolute', left: 0, bottom: 0 }} />
				) : null}
				<div style={{ display: 'flex', alignItems: 'center', padding: `60px ${PAD}px 0`, gap: 18 }}>
					{/* eslint-disable-next-line @next/next/no-img-element */}
					<img src={mark} width={64} height={64} alt="" />
					<div style={{ fontFamily: 'Bricolage', fontSize: 64, lineHeight: 0.86, letterSpacing: '-0.05em' }}>calcite</div>
					<div style={{ display: 'flex', marginLeft: 'auto' }}>
						<Label>Profile</Label>
					</div>
				</div>
				<div style={{ display: 'flex', alignItems: 'flex-end', gap: 72, padding: `40px ${PAD}px 0` }}>
					<Figure label="TPS" value={v.tps} unit={`/ ${v.rate}`} size={168} />
					<Figure label="Mean MSPT" value={v.mean} unit="ms" size={72} />
					<Figure label="Slowest tick" value={v.slowest} unit="ms" size={72} />
				</div>
				<div style={{ display: 'flex', padding: `20px ${PAD + 2}px 0`, fontFamily: 'DM Mono', fontSize: 24 }}>{v.facts}</div>
				{bar ? (
					<div style={{ display: 'flex', flexDirection: 'column', padding: `26px ${PAD}px 0`, gap: 14 }}>
						{/* eslint-disable-next-line @next/next/no-img-element */}
						<img src={bar} width={BAR_COLS * 2} height={BAR_ROWS * 2} alt="" />
						<div style={{ display: 'flex', gap: 32, fontFamily: 'DM Mono', fontSize: 22 }}>
							{v.phases.map((ph, i) => (
								<div key={ph.label} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
									{/* eslint-disable-next-line @next/next/no-img-element */}
									<img src={swatches[i]} width={16} height={16} alt="" />
									<div>{`${ph.label} ${Math.round(ph.share * 100)}%`}</div>
								</div>
							))}
						</div>
					</div>
				) : null}
			</div>
		),
		{ ...CARD, fonts: await cardFonts(), headers },
	);
}
