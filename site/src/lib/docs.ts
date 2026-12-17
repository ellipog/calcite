// The docs pages, their addresses, and where links between the repo's files go on the site.

import { DEFAULT_LOCALE, localePath, type Locale } from '@/lib/i18n/config';
import { docs, GUIDE, type Doc } from '@/lib/repo';
import { PLUGIN_DOCS } from '@/lib/site';

export const docHref = (d: Doc, locale: Locale = DEFAULT_LOCALE) => localePath(locale, d.slug ? `/docs/${d.slug}` : '/docs');

/** Repo files that are pages here; a link to any other file goes to it on GitHub. */
export function routes(locale: Locale = DEFAULT_LOCALE): Record<string, string> {
	const r: Record<string, string> = {
		[GUIDE.replace(/\/README\.md$/, '')]: localePath(locale, '/docs'),
		[GUIDE]: localePath(locale, '/docs'),
		'plugins/samples/README.md': localePath(locale, PLUGIN_DOCS),
	};
	for (const d of docs(locale)) {
		r[d.path] = docHref(d, locale);
		if (d.path.endsWith('/README.md')) r[d.path.slice(0, -'/README.md'.length)] = r[d.path];
	}
	return r;
}

/** The pages in groups, in order, for the sidebar. */
export function groups(locale: Locale = DEFAULT_LOCALE): { name: string; pages: Doc[] }[] {
	const out: { name: string; pages: Doc[] }[] = [];
	for (const d of docs(locale)) {
		const g = out.find((x) => x.name === d.group);
		if (g) g.pages.push(d);
		else out.push({ name: d.group, pages: [d] });
	}
	return out;
}
