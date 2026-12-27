// Numbers, dates and labels as the store shows them, in the reader's language.

import { fill, type StoreDict } from '@/lib/i18n/store-en';

const DAY = 86400000;
const utc = (ymd: string) => {
	const [y, m, d] = ymd.split('-').map(Number);
	return Date.UTC(y, m - 1, d);
};

/** 24512 as "24.5K" in English, "2.5万" in Chinese. */
export const count = (intl: string, n: number) => new Intl.NumberFormat(intl, { notation: 'compact', maximumFractionDigits: 1 }).format(n);

export const number = (intl: string, n: number) => new Intl.NumberFormat(intl).format(n);

/** "24.5K downloads", or "1 download". */
export const downloadCount = (d: StoreDict, intl: string, n: number) => fill(n === 1 ? d.page.download : d.page.downloads, { n: count(intl, n) });

/** How long before `asOf` a YYYY-MM-DD date was, as "3 days ago". */
export function age(intl: string, ymd: string, asOf: string): string {
	const days = Math.round((utc(asOf) - utc(ymd)) / DAY);
	return new Intl.RelativeTimeFormat(intl, { numeric: 'auto' }).format(-days, 'day');
}

/** Splits `text` around `shown`, the part of it that a page shows. */
export function around(text: string, shown: string): [before: string, after: string] {
	const at = text.indexOf(shown);
	return at < 0 ? ['', ''] : [text.slice(0, at), text.slice(at + shown.length)];
}

export const date = (intl: string, ymd: string) => new Intl.DateTimeFormat(intl, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(utc(ymd));
/** The UTC days from `starts` to `ends` as one range. The server and the browser space its dash
 *  with different characters, so every space is made the same one. */
export const dayRange = (intl: string, starts: string, ends: string) =>
	new Intl.DateTimeFormat(intl, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).formatRange(utc(starts), utc(ends)).replace(/\s/g, ' ');

export function size(intl: string, d: StoreDict, bytes: number): string {
	const n = (v: number, digits: number) => new Intl.NumberFormat(intl, { maximumFractionDigits: digits }).format(v);
	if (bytes >= 1e6) return fill(d.units.mb, { n: n(bytes / 1e6, 1) });
	if (bytes >= 1e3) return fill(d.units.kb, { n: n(Math.round(bytes / 1e3), 0) });
	return fill(d.units.b, { n: n(bytes, 0) });
}

/** A tag as a reader sees it: publisher tags as written, the client a port needs by its loader. */
export function tagLabel(d: StoreDict, tag: string): string {
	if (tag === 'client:vanilla') return d.clients.vanilla;
	return tag.startsWith('client:') ? tag.slice('client:'.length) : tag;
}
