import { ImageResponse } from 'next/og';
import { markBits } from '@/lib/dither/mark';
import { INK, PAPER } from '@/lib/dither/math';
import { CARD, cardFonts, world } from '@/lib/og-card';
import { bitsToPNG } from '@/lib/png';
import { profilePreview } from '@/lib/profile-preview';
import type { Locale } from './i18n/config';
import type { CalciteProfile } from '@/lib/profile-types';

// A shared profile's card for link previews, laid out as the other cards are: the mark and the
// name, the section, a title large, a line under it, over the profile cards' strip of the world.
// The title is the profile's tick rate, the line what it ran on, and under a dotted rule a strip
// of figures as the charts set them (scripts/chart.tsx): the mean and slowest tick and the phase
// that took the most time. Chat apps show it about a third of its size, so nothing is under 24px.

const url = (png: Buffer) => `data:image/png;base64,${png.toString('base64')}`;

const PAD = 72;
const INNER = CARD.width - PAD * 2;
const LABEL = 24;

/** A dotted rule, `px` long, a dot every other 2px, as the charts draw them. */
function rule(px: number, across: boolean) {
	const n = Math.floor(px / 2), bits = new Uint8Array(n);
	for (let i = 0; i < n; i += 2) bits[i] = 1;
	return url(across ? bitsToPNG(bits, n, 1, 2, INK, PAPER) : bitsToPNG(bits, 1, n, 2, INK, PAPER));
}

function Label({ children }: { children: string }) {
	return <div style={{ fontFamily: 'DM Mono', fontSize: LABEL, letterSpacing: '0.08em', textTransform: 'uppercase', lineHeight: 1 }}>{children}</div>;
}

function Tile({ label, value, unit, first }: { label: string; value: string; unit: string; first: boolean }) {
	return (
		<div style={{ display: 'flex', flex: 1, alignItems: 'stretch' }}>
			{first ? null : (
				// eslint-disable-next-line @next/next/no-img-element
				<img src={rule(92, false)} width={2} height={92} alt="" style={{ marginRight: 22 }} />
			)}
			<div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 14 }}>
				<Label>{label}</Label>
				<div style={{ display: 'flex', alignItems: 'baseline', gap: 12 }}>
					<div style={{ fontFamily: 'Bricolage', fontSize: 60, lineHeight: 0.86, letterSpacing: '-0.04em' }}>{value}</div>
					<div style={{ fontFamily: 'DM Mono', fontSize: 26 }}>{unit}</div>
				</div>
			</div>
		</div>
	);
}

export async function profileCard(profile: CalciteProfile, headers?: HeadersInit, locale: Locale = 'en') {
	// Swedish shares Norwegian's `Snitt per tick`, `%` after a space and `av tiden`.
	const nb = locale === 'nb' || locale === 'sv';
	const v = profilePreview(profile, locale);
	const mark = url(bitsToPNG(markBits(32), 32, 32, 2, INK, null));
	// the phases come largest first, so the first is the one that took the most time
	const top = v.phases[0];
	const tiles = [
		{ label: nb ? 'Snitt per tick' : 'Mean tick', value: v.mean, unit: 'ms' },
		{ label: locale === 'sv' ? 'Långsammaste tick' : nb ? 'Tregeste tick' : 'Slowest tick', value: v.slowest, unit: 'ms' },
		...(top ? [{ label: nb ? top.short : top.label, value: `${Math.round(top.share * 100)}${nb ? ' %' : '%'}`, unit: nb ? 'av tiden' : 'of the time' }] : []),
	];

	return new ImageResponse(
		(
			<div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', background: PAPER, color: INK, position: 'relative' }}>
				{/* eslint-disable-next-line @next/next/no-img-element */}
				<img src={world('readme')} width={1200} height={180} alt="" style={{ position: 'absolute', left: 0, bottom: 0 }} />
				<div style={{ display: 'flex', alignItems: 'center', padding: `60px ${PAD}px 0`, gap: 18 }}>
					{/* eslint-disable-next-line @next/next/no-img-element */}
					<img src={mark} width={64} height={64} alt="" />
					<div style={{ fontFamily: 'Bricolage', fontSize: 64, lineHeight: 0.86, letterSpacing: '-0.05em' }}>calcite</div>
					<div style={{ display: 'flex', marginLeft: 'auto' }}>
						<Label>{nb ? 'Profil' : 'Profile'}</Label>
					</div>
				</div>
				<div style={{ display: 'flex', alignItems: 'flex-end', gap: 18, padding: `44px ${PAD}px 0` }}>
					<div style={{ fontFamily: 'Bricolage', fontSize: 112, lineHeight: 0.92, letterSpacing: '-0.045em' }}>{`${v.tps} TPS`}</div>
					{/* lifted onto the title's baseline, 10px above the foot of its line box */}
					<div style={{ fontFamily: 'DM Mono', fontSize: 28, lineHeight: 1, marginBottom: 10 }}>{`${nb ? 'av' : 'of'} ${v.rate}`}</div>
				</div>
				<div style={{ display: 'flex', padding: `18px ${PAD + 4}px 0`, fontFamily: 'DM Mono', fontSize: 26, lineHeight: 1.4 }}>{v.facts}</div>
				<div style={{ display: 'flex', padding: `26px ${PAD}px 0` }}>
					{/* eslint-disable-next-line @next/next/no-img-element */}
					<img src={rule(INNER, true)} width={INNER} height={2} alt="" />
				</div>
				<div style={{ display: 'flex', padding: `20px ${PAD}px 0` }}>
					{tiles.map((t, i) => (
						<Tile key={t.label} {...t} first={i === 0} />
					))}
				</div>
			</div>
		),
		{ ...CARD, fonts: await cardFonts(), headers },
	);
}
