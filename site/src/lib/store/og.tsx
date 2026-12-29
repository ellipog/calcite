// The Store's link preview cards. A plugin's is the first image of its gallery, cropped as its
// banner is. A plugin without one, and a creator, get the site's card, with the icon or the avatar
// beside the name, and the summary or bio under it.

import type { ReactElement } from 'react';
import { ImageResponse } from 'next/og';
import { openGraphLocale } from '@/lib/i18n/config';
import { getStoreDict } from '@/lib/i18n/store';
import { fill } from '@/lib/i18n/store-en';
import { INK, PAPER } from '@/lib/dither/math';
import { CARD, card } from '@/lib/og-card';
import { bitsToPNG } from '@/lib/png';
import { findProject, findPublisher, liveDirectory } from './api';
import { iconBits } from './art';
import type { Project } from './catalogue';
import type { Tab } from './config';
import { avatarOf, displayName, isAccount } from './creators';
import { objectPosition, type Account } from './listing';
import { httpsUrl } from './safe';
import { FIGURES } from '@/components/store/icons';

const ICON_MAX = 2 * 1024 * 1024;
/** The most bytes a gallery image has, as the directory's `output_bytes`. */
const SHOT_MAX = 8 * 1024 * 1024;
const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const JPEG = [0xff, 0xd8, 0xff];
const ART = 176;
const FOUND = { 'Cache-Control': 'public, max-age=600' };
const MISSING = { 'Cache-Control': 'no-store' };

const starts = (b: Uint8Array, sig: number[]) => sig.every((v, i) => b[i] === v);

/** The body of `r`, or null when it's over `max` bytes, read no further than that. */
async function bodyOf(r: Response, max: number): Promise<Buffer | null> {
	const parts: Uint8Array[] = [];
	let size = 0;
	const reader = r.body?.getReader();
	for (let part = await reader?.read(); reader && part && !part.done; part = await reader.read()) {
		size += part.value.length;
		if (size > max) {
			await reader.cancel();
			return null;
		}
		parts.push(part.value);
	}
	return Buffer.concat(parts);
}

/** An image as a data URL, or null unless it's an https PNG or JPEG by its first bytes, of at
 *  most `max` bytes, that answers within 3 seconds. */
async function imageData(src: string | undefined, max: number, get: typeof fetch): Promise<string | null> {
	const url = httpsUrl(src);
	if (!url) return null;
	try {
		const r = await get(url, { signal: AbortSignal.timeout(3000) });
		if (!r.ok || Number(r.headers.get('content-length') ?? 0) > max) {
			await r.body?.cancel();
			return null;
		}
		const bytes = await bodyOf(r, max);
		const type = bytes && (starts(bytes, PNG) ? 'image/png' : starts(bytes, JPEG) ? 'image/jpeg' : null);
		return bytes && type && `data:${type};base64,${bytes.toString('base64')}`;
	} catch {
		return null;
	}
}

/** A listing's icon as a data URL, at most 2 MiB. */
export const iconData = (src: string | undefined, get: typeof fetch = fetch) => imageData(src, ICON_MAX, get);

/** A gallery image as a data URL, at most 8 MiB. */
export const shotData = (src: string | undefined, get: typeof fetch = fetch) => imageData(src, SHOT_MAX, get);

type Frame = { width: number; height: number };
const pngOf = async (picture: ReactElement, frame: Frame) => Buffer.from(await new ImageResponse(picture, frame).arrayBuffer());

/** The image at `src` over a whole `frame` of paper as a PNG, or null when it can't be drawn. One
 *  that can't be decoded may leave the paper empty instead of failing, so an empty one is null too. */
async function drawn(src: string, frame: Frame, position = objectPosition()): Promise<Buffer | null> {
	try {
		const [png, empty] = await Promise.all([
			// eslint-disable-next-line @next/next/no-img-element
			pngOf(<img src={src} {...frame} alt="" style={{ background: PAPER, objectFit: 'cover', objectPosition: position }} />, frame),
			pngOf(<div style={{ ...frame, background: PAPER }} />, frame),
		]);
		return png.equals(empty) ? null : png;
	} catch {
		return null;
	}
}

/** The creator page's identicon as an SVG data URL, in the same ink. */
export function avatarData(a: Account): string {
	const cells = avatarOf(a);
	const d = cells.map(([x, y]) => `M${x} ${y}h1v1h-1zM${6 - x} ${y}h1v1h-1z`).join('');
	const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 7 7" shape-rendering="crispEdges"><rect width="7" height="7" fill="#dde1f1"/><path fill="${INK.toLowerCase()}" d="${d}"/></svg>`;
	return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
}

/** The crystal icon of a listing without one, as a PNG data URL. */
const crystalData = (id: string) => `data:image/png;base64,${bitsToPNG(iconBits(id, ART / 2), ART / 2, ART / 2, 2, INK, PAPER).toString('base64')}`;

// eslint-disable-next-line @next/next/no-img-element
const art = (src: string) => <img src={src} width={ART} height={ART} alt="" style={{ objectFit: 'cover' }} />;

/** The check mark beside a verified creator's name, as on their page. */
const verified = (
	<svg width="52" height="52" viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
		<path fill={INK} fillRule="evenodd" d={FIGURES.verified} />
	</svg>
);

/** The card for a browse page or the creator index, and for a page whose plugin or creator is gone. */
export function storeCard(locale: string, page: Tab | 'creators', headers?: HeadersInit) {
	const d = getStoreDict(openGraphLocale(locale));
	const title = page === 'plugins' ? d.meta.title : page === 'ports' ? d.tabs.ports : d.creators.title;
	return card({ title, line: d.meta.description, headers });
}

/** A plugin's picture: the first image of its gallery over the whole card, or the site's card with
 *  its icon when it has no gallery or the image can't be read or drawn. */
export async function projectImage(p: Project, get: typeof fetch = fetch): Promise<Response> {
	const shot = p.listing.gallery[0];
	const src = await shotData(shot?.url, get);
	const png = src && (await drawn(src, CARD, objectPosition(shot.focus)));
	if (png) return new Response(new Uint8Array(png), { headers: { ...FOUND, 'Content-Type': 'image/png' } });
	const icon = await iconData(p.listing.icon?.url, get);
	const shown = icon && (await drawn(icon, { width: ART, height: ART })) ? icon : crystalData(p.listing.id);
	return card({ title: p.name, line: p.listing.directory.summary, headers: FOUND, art: art(shown) });
}

export async function projectCard(locale: string, id: string) {
	const p = await findProject(id, undefined, openGraphLocale(locale)).catch(() => undefined);
	return p ? projectImage(p) : storeCard(locale, 'plugins', MISSING);
}

export async function creatorCard(locale: string, provider: string, account: string) {
	const a = { provider, account_id: account };
	const publisher = isAccount(provider, account) ? await findPublisher(a, liveDirectory()).catch(() => null) : null;
	if (!publisher) return storeCard(locale, 'creators', MISSING);
	const d = getStoreDict(openGraphLocale(locale));
	const name = displayName(d, publisher);
	return card({ title: name, line: publisher.profile.bio || (publisher.profile.name || publisher.login ? fill(d.byline, { name }) : d.meta.description), headers: FOUND, art: art(avatarData(a)), mark: publisher.verified && verified });
}
