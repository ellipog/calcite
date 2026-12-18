// The Store's link preview cards: the site's card, with a plugin's icon or a creator's avatar
// beside the name, and the summary or bio under it.

import { isLocale, type Locale } from '@/lib/i18n/config';
import { getStoreDict } from '@/lib/i18n/store';
import { fill } from '@/lib/i18n/store-en';
import { card } from '@/lib/og-card';
import { findProject, findPublisher } from './api';
import type { Tab } from './config';
import { avatarOf, displayName, isAccount } from './creators';
import type { Account } from './listing';
import { httpsUrl } from './safe';

const ICON_MAX = 2 * 1024 * 1024;
const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const JPEG = [0xff, 0xd8, 0xff];
const ART = 176;
const FOUND = { 'Cache-Control': 'public, max-age=600' };
const MISSING = { 'Cache-Control': 'no-store' };

// Bricolage and DM Mono cover Latin scripts (en/es/pt); the CJK locales' cards use English text,
// while their og:title and og:description stay localized.
const latin = (locale: string): Locale => (isLocale(locale) && (locale === 'es' || locale === 'pt') ? locale : 'en');

const starts = (b: Uint8Array, sig: number[]) => sig.every((v, i) => b[i] === v);

/** A listing's icon as a data URL the card can draw, or null unless it's an https PNG or JPEG
 *  of at most 2 MiB that answers within 3 seconds. */
export async function iconData(src: string | undefined, get: typeof fetch = fetch): Promise<string | null> {
	const url = httpsUrl(src);
	if (!url) return null;
	try {
		const r = await get(url, { signal: AbortSignal.timeout(3000) });
		if (!r.ok || Number(r.headers.get('content-length') ?? 0) > ICON_MAX) {
			await r.body?.cancel();
			return null;
		}
		const bytes = new Uint8Array(await r.arrayBuffer());
		const type = starts(bytes, PNG) ? 'image/png' : starts(bytes, JPEG) ? 'image/jpeg' : null;
		if (!type || bytes.length > ICON_MAX) return null;
		return `data:${type};base64,${Buffer.from(bytes).toString('base64')}`;
	} catch {
		return null;
	}
}

const hex = (h: number, s: number, l: number) => {
	const a = s * Math.min(l, 1 - l);
	const f = (n: number) => {
		const k = (n + h / 30) % 12;
		return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))))
			.toString(16)
			.padStart(2, '0');
	};
	return `#${f(0)}${f(8)}${f(4)}`;
};

/** The creator page's pixel avatar as an SVG data URL, in the same colours. */
export function avatarData(a: Account): string {
	const { hue, cells } = avatarOf(a);
	const d = cells.map(([x, y]) => `M${x} ${y}h1v1h-1zM${6 - x} ${y}h1v1h-1z`).join('');
	const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 7 7" shape-rendering="crispEdges"><rect width="7" height="7" fill="${hex(hue, 0.51, 0.93)}"/><path fill="${hex(hue, 0.52, 0.44)}" d="${d}"/></svg>`;
	return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
}

// eslint-disable-next-line @next/next/no-img-element
const art = (src: string) => <img src={src} width={ART} height={ART} alt="" style={{ borderRadius: 24, objectFit: 'cover' }} />;

/** The card for a browse page or the creator index, and for a page whose plugin or creator is gone. */
export function storeCard(locale: string, page: Tab | 'creators', headers?: HeadersInit) {
	const d = getStoreDict(latin(locale));
	const title = page === 'plugins' ? d.meta.title : page === 'ports' ? d.tabs.ports : d.creators.title;
	return card({ title, line: d.meta.description, headers });
}

export async function projectCard(locale: string, tab: Tab, id: string) {
	const p = await findProject(tab, id, undefined, latin(locale)).catch(() => undefined);
	if (!p) return storeCard(locale, tab, MISSING);
	const icon = await iconData(p.listing.icon?.url);
	return card({ title: p.name, line: p.listing.directory.summary, headers: FOUND, ...(icon ? { art: art(icon) } : {}) });
}

export async function creatorCard(locale: string, provider: string, account: string) {
	const a = { provider, account_id: account };
	const publisher = isAccount(provider, account) ? await findPublisher(a).catch(() => null) : null;
	if (!publisher) return storeCard(locale, 'creators', MISSING);
	const d = getStoreDict(latin(locale));
	const name = displayName(d, publisher);
	return card({ title: name, line: publisher.profile.bio || (publisher.profile.name || publisher.login ? fill(d.byline, { name }) : d.meta.description), headers: FOUND, art: art(avatarData(a)) });
}
