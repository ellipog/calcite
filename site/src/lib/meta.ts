import type { Metadata } from 'next';
import { DEFAULT_LOCALE, HREFLANG, localePath, LOCALES, OG_LOCALE, type Locale } from '@/lib/i18n/config';
import { getServerDict } from '@/lib/i18n/server';
import { SITE } from '@/lib/site';

/** Cut text to at most n characters, at the end of a sentence if one ends late enough, else a word. */
export function snippet(text: string, n = 160) {
	const t = text.replace(/\s+/g, ' ').trim();
	if (t.length <= n) return t;
	const cut = t.slice(0, n);
	const stop = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('。'));
	if (stop > n * 0.5) return cut.slice(0, stop + 1);
	const space = cut.lastIndexOf(' ');
	return `${(space > n * 0.5 ? cut.slice(0, space) : cut).replace(/[,;:，；：]$/, '')}…`;
}

/** What follows each page's title: the name, and what it is, which is what people search for. */
export const SUFFIX = ' · calcite Minecraft server';

/** A public page's metadata: its localized title and description, canonical URL, hreflang alternates
 *  for all locales, and OpenGraph/Twitter tags. */
export function meta({
	title,
	description,
	path,
	locale = DEFAULT_LOCALE,
	modified,
}: {
	title?: string;
	description: string;
	path: string;
	locale?: Locale;
	modified?: string;
}): Metadata {
	const d = getServerDict(locale);
	const full = title ? title + d.site.suffix : d.site.title;
	const about = snippet(description);
	const canonical = localePath(locale, path);
	const languages: Record<string, string> = { 'x-default': localePath(DEFAULT_LOCALE, path) };
	for (const l of LOCALES) languages[HREFLANG[l]] = localePath(l, path);
	const og = {
		siteName: 'calcite',
		title: full,
		description: about,
		url: canonical,
		locale: OG_LOCALE[locale],
		alternateLocale: LOCALES.filter((l) => l !== locale).map((l) => OG_LOCALE[l]),
	};
	return {
		metadataBase: new URL(SITE.url),
		title: title ? { absolute: full } : { absolute: d.site.title },
		description: about,
		alternates: { canonical, languages },
		openGraph: path.startsWith('/docs') ? { ...og, type: 'article', ...(modified ? { modifiedTime: modified } : {}) } : { ...og, type: 'website' },
		twitter: { card: 'summary_large_image', title: full, description: about },
	};
}
