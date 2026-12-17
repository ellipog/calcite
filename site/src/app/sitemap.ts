import type { MetadataRoute } from 'next';
import { HREFLANG, localePath, LOCALES } from '@/lib/i18n/config';
import { changed, docs, GUIDE } from '@/lib/repo';
import { PLUGIN_DOCS, SITE } from '@/lib/site';

// Every public page, in every supported locale, with hreflang alternates.
export default function sitemap(): MetadataRoute.Sitemap {
	const pages: [string, string?][] = [['/'], ['/docs', GUIDE], ['/benchmarks'], [PLUGIN_DOCS], ['/profile'], ['/download'], ...docs().map((d): [string, string] => [`/docs/${d.slug}`, d.path])];
	const abs = (p: string) => SITE.url + (p === '/' ? '' : p);
	const out: MetadataRoute.Sitemap = [];
	for (const [p, file] of pages) {
		const at = file ? changed(file) : undefined;
		const languages: Record<string, string> = {};
		for (const l of LOCALES) languages[HREFLANG[l]] = abs(localePath(l, p));
		for (const l of LOCALES) {
			out.push({
				url: abs(localePath(l, p)),
				...(at ? { lastModified: at } : {}),
				changeFrequency: 'weekly',
				priority: p === '/' ? 1 : p.startsWith('/docs/') ? 0.6 : 0.8,
				alternates: { languages },
			});
		}
	}
	return out;
}
