// The Store's structured data: a plugin or port as a SoftwareApplication, a creator's page as a
// ProfilePage, and the browse pages as lists of what they show.

import { HTML_LANG, localePath, type Locale } from '@/lib/i18n/config';
import type { StoreDict } from '@/lib/i18n/store-en';
import { abs, type Thing } from '@/lib/ld';
import type { Project } from './catalogue';
import { projectPath } from './config';
import { creatorPath, displayName, type Publisher } from './creators';
import { CATEGORIES } from './listing';

const SPDX_ID = /^[A-Za-z0-9][A-Za-z0-9.+-]*$/;
const LIST_MAX = 100;

const page = (locale: Locale, path: string) => abs(localePath(locale, path));

/** The people and places a publisher's profile links to. */
function sameAs(p: Publisher | null): string[] {
	if (!p) return [];
	return [p.login && `https://github.com/${p.login}`, p.profile.website, p.profile.x && `https://x.com/${p.profile.x}`].filter((u): u is string => !!u);
}

function person(d: StoreDict, locale: Locale, p: Publisher | null, path: string): Thing {
	const links = sameAs(p);
	return {
		'@type': 'Person',
		'@id': `${page('en', path)}#creator`,
		name: displayName(d, p),
		url: page(locale, path),
		...(p?.login ? { alternateName: `@${p.login}` } : {}),
		...(links.length ? { sameAs: links } : {}),
	};
}

export function projectLd(d: StoreDict, locale: Locale, p: Project, publisher: Publisher | null): Thing {
	const path = projectPath(p.tab, p.id);
	const l = p.listing;
	const newest = p.releases[0];
	const first = p.releases.findLast((r) => r.published)?.published;
	const category = CATEGORIES.find((c) => c.id === l.directory.category)?.name[locale];
	const license = l.license && SPDX_ID.test(l.license) ? `https://spdx.org/licenses/${l.license}.html` : undefined;
	return {
		'@type': 'SoftwareApplication',
		'@id': `${page('en', path)}#software`,
		name: p.name,
		description: l.directory.summary,
		url: page(locale, path),
		inLanguage: HTML_LANG[locale],
		applicationCategory: 'GameApplication',
		...(category ? { applicationSubCategory: category } : {}),
		...(newest ? { softwareVersion: newest.version } : {}),
		...(first ? { datePublished: first } : {}),
		...(newest?.published ? { dateModified: newest.published } : {}),
		...(l.icon ? { image: l.icon.url } : {}),
		...(l.gallery.length ? { screenshot: l.gallery.map((g) => g.url) } : {}),
		...(l.directory.tags?.length ? { keywords: l.directory.tags.join(', ') } : {}),
		...(license ? { license } : {}),
		author: person(d, locale, publisher, creatorPath(l.publisher)),
		isAccessibleForFree: true,
		offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
		interactionStatistic: { '@type': 'InteractionCounter', interactionType: 'https://schema.org/DownloadAction', userInteractionCount: p.downloads },
	};
}

export function creatorLd(d: StoreDict, locale: Locale, publisher: Publisher, projects: Project[]): Thing {
	const path = creatorPath(publisher.account);
	const bio = publisher.profile.bio;
	return {
		'@type': 'ProfilePage',
		url: page(locale, path),
		name: displayName(d, publisher),
		inLanguage: HTML_LANG[locale],
		mainEntity: { ...person(d, locale, publisher, path), ...(bio ? { description: bio } : {}) },
		...(projects.length ? { hasPart: projects.slice(0, LIST_MAX).map((p) => ({ '@id': `${page('en', projectPath(p.tab, p.id))}#software` })) } : {}),
	};
}

/** A browse page and what it lists, as links in their order on the page. */
export function collectionLd(locale: Locale, name: string, path: string, items: [name: string | undefined, path: string][]): Thing {
	return {
		'@type': 'CollectionPage',
		url: page(locale, path),
		name,
		inLanguage: HTML_LANG[locale],
		mainEntity: {
			'@type': 'ItemList',
			numberOfItems: items.length,
			itemListElement: items.slice(0, LIST_MAX).map(([n, p], i) => ({ '@type': 'ListItem', position: i + 1, url: page(locale, p), ...(n ? { name: n } : {}) })),
		},
	};
}
