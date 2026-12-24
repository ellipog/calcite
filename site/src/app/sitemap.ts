import type { MetadataRoute } from 'next';
import { DEFAULT_LOCALE, HREFLANG, localePath, LOCALES } from '@/lib/i18n/config';
import { changed, docs, GUIDE } from '@/lib/repo';
import { PLUGIN_DOCS, SITE } from '@/lib/site';
import { catalogue } from '@/lib/store/api';
import { STORE_INDEXED, storePages } from '@/lib/store/seo';

// The Store's pages come from the directory, so the sitemap is made again at most once an hour.
export const revalidate = 3600;

const abs = (p: string) => SITE.url + (p === '/' ? '' : p);
const priority = (p: string) => (p === '/' ? 1 : p.startsWith('/docs/') || p.startsWith('/plugins/') ? 0.6 : 0.8);

const store = async (): Promise<[string, string?][]> =>
	STORE_INDEXED ? catalogue().then(({ projects }) => storePages(projects), () => storePages({ plugins: [], ports: [] })) : [];

// Every public page, in every supported locale, with hreflang alternates. The Store's pages are
// listed only once the deployment sets STORE_INDEXABLE=1 (lib/store/seo.ts).
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
	const site = [['/'], ['/docs', GUIDE], ['/benchmarks'], [PLUGIN_DOCS], ['/profile'], ['/download'], ...docs().map((d) => [`/docs/${d.slug}`, d.path])].map(([p, file]): [string, string?] => [p, file ? changed(file) : undefined]);
	const out: MetadataRoute.Sitemap = [];
	for (const [p, at] of [...site, ...(await store())]) {
		const languages: Record<string, string> = {};
		for (const l of LOCALES) languages[HREFLANG[l]] = abs(localePath(l, p));
		languages['x-default'] = abs(localePath(DEFAULT_LOCALE, p));
		for (const l of LOCALES) {
			out.push({
				url: abs(localePath(l, p)),
				...(at ? { lastModified: at } : {}),
				changeFrequency: 'weekly',
				priority: priority(p),
				alternates: { languages },
			});
		}
	}
	return out;
}
