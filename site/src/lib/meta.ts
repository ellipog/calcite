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

/** The size of every page's card, the picture a link to it shows. */
export const CARD = { width: 1200, height: 630 };

/** The card of the page at `path`, drawn by the opengraph-image.tsx beside it, with `alt` as its
 *  description. That file could only give one description for every language, so a page names its
 *  card here, which Next takes over the file's own tags. */
const cardImage = (locale: Locale, path: string, alt: string) => ({
	url: `/${locale}${path === '/' ? '' : path}/opengraph-image`,
	...CARD,
	type: 'image/png',
	alt,
});

/** A public page's metadata: its localized title and description, canonical URL, hreflang alternates
 *  for all locales, and OpenGraph/Twitter tags. */
export function meta({
	title,
	full: whole,
	description,
	path,
	locale = DEFAULT_LOCALE,
	modified,
}: {
	title?: string;
	/** The whole title, for a page whose title already names Calcite. */
	full?: string;
	description: string;
	path: string;
	locale?: Locale;
	modified?: string;
}): Metadata {
	const d = getServerDict(locale);
	const full = whole ?? (title ? title + d.site.suffix : d.site.title);
	const about = snippet(description);
	const canonical = localePath(locale, path);
	const languages: Record<string, string> = { 'x-default': localePath(DEFAULT_LOCALE, path) };
	for (const l of LOCALES) languages[HREFLANG[l]] = localePath(l, path);
	const name = whole ?? title;
	const alt = `${name ?? 'Calcite'}${locale === 'zh' || locale === 'ja' ? '：' : ': '}${name ? about : d.site.phrase}`;
	const og = {
		images: [cardImage(locale, path, alt)],
		siteName: 'calcite',
		title: full,
		description: about,
		url: canonical,
		locale: OG_LOCALE[locale],
		alternateLocale: LOCALES.filter((l) => l !== locale).map((l) => OG_LOCALE[l]),
	};
	return {
		metadataBase: new URL(SITE.url),
		title: { absolute: full },
		description: about,
		alternates: { canonical, languages },
		openGraph: path.startsWith('/docs') ? { ...og, type: 'article', ...(modified ? { modifiedTime: modified } : {}) } : { ...og, type: 'website' },
		twitter: { card: 'summary_large_image', title: full, description: about },
	};
}
