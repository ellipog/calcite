import type { MetadataRoute } from 'next';
import { BRAND } from '@/lib/i18n/brand';
import { COMPARE } from '@/lib/i18n/compare';
import { DEFAULT_LOCALE, HREFLANG, localePath, LOCALES } from '@/lib/i18n/config';
import { GITHUB } from '@/lib/i18n/github';
import { changed, docs, GUIDE } from '@/lib/repo';
import { PLUGIN_DOCS, SITE, TOOLS } from '@/lib/site';
import { catalogue } from '@/lib/store/api';
import { forumMode } from '@/lib/store/forum-mode';
import { STORE_INDEXED, storePages } from '@/lib/store/seo';
import { versionPages } from '@/lib/versions';

// Made on each visit: the directory can't be reached while the image is built, so a sitemap made
// then would lack the Store's projects and creators, and the page of a
// Minecraft version that came out later.
export const dynamic = 'force-dynamic';

const abs = (p: string) => SITE.url + (p === '/' ? '' : p);
const priority = (p: string) => (p === '/' ? 1 : p.startsWith('/docs/') || p.startsWith('/plugins/') ? 0.6 : 0.8);

async function store(): Promise<[string, string?][]> {
	if (!STORE_INDEXED) return [];
	const [projects, mode] = await Promise.all([catalogue().then((c) => c.projects, () => []), forumMode()]);
	return storePages(projects, mode);
}

// Every public page, in every supported locale, with hreflang alternates. The Store's pages are
// listed only once the deployment sets STORE_INDEXABLE=1 (lib/store/seo.ts).
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
	const site = [['/'], ['/docs', GUIDE], ['/benchmarks'], [COMPARE], [GITHUB], [PLUGIN_DOCS], ['/profile'], ['/download'], [BRAND], ...Object.values(TOOLS).map((p) => [p]), ...docs().map((d) => [`/docs/${d.slug}`, d.path])].map(([p, file]): [string, string?] => [p, file ? changed(file) : undefined]);
	const out: MetadataRoute.Sitemap = [];
	for (const [p, at] of [...site, ...(await versionPages()), ...(await store())]) {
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
