import { DEFAULT_LOCALE, HTML_LANG, localePath, type Locale } from '@/lib/i18n/config';
import { getServerDict } from '@/lib/i18n/server';
import { SITE } from '@/lib/site';
import { versionPath, type VersionPage } from '@/lib/versions';

export type Thing = Record<string, unknown>;

const id = (name: string) => `${SITE.url}/#${name}`;
export const abs = (path: string) => SITE.url + (path === '/' ? '' : path);

export const STUDIO: Thing = { '@type': 'Organization', '@id': id('studio'), name: 'Aaen Studios', url: SITE.studio };

export function websiteLd(locale: Locale = DEFAULT_LOCALE): Thing {
	const d = getServerDict(locale);
	return {
		'@type': 'WebSite',
		'@id': id('site'),
		name: 'calcite',
		url: abs(localePath(locale, '/')),
		description: d.site.description,
		inLanguage: HTML_LANG[locale],
		publisher: { '@id': id('studio') },
	};
}

/** Calcite itself, with the version when it's known. */
export function softwareLd(locale: Locale = DEFAULT_LOCALE, version?: string): Thing {
	const d = getServerDict(locale);
	return {
		'@type': 'SoftwareApplication',
		'@id': id('software'),
		name: 'Calcite',
		description: d.site.description,
		url: SITE.url,
		applicationCategory: 'GameApplication',
		applicationSubCategory: d.site.softwareSubCategory,
		softwareRequirements: d.site.softwareRequirements,
		operatingSystem: 'Windows, Linux, macOS',
		downloadUrl: abs(localePath(locale, '/download')),
		...(version ? { softwareVersion: version } : {}),
		isAccessibleForFree: true,
		offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
		license: `${SITE.blob}LICENSE`,
		author: { '@id': id('studio') },
		sameAs: [SITE.github],
	};
}

export const WEBSITE: Thing = websiteLd('en');
export const SOFTWARE: Thing = softwareLd('en');

/** Calcite for one Minecraft version, from the newest stable release for it or, without one, the newest nightly. */
export function versionLd({ page, title, description, locale }: { page: VersionPage; title: string; description: string; locale: Locale }): Thing {
	const { version, nightly, stable } = page;
	const build = stable[0] ?? nightly;
	const { sameAs, license, isAccessibleForFree, offers, author, applicationCategory, operatingSystem } = softwareLd(locale);
	return {
		'@type': 'SoftwareApplication',
		name: `Calcite (${title})`,
		description,
		url: abs(localePath(locale, versionPath(version))),
		inLanguage: HTML_LANG[locale],
		applicationCategory,
		operatingSystem,
		softwareRequirements: `Minecraft: Java Edition ${version}`,
		...(build ? { softwareVersion: stable[0]?.version ?? build.tag, datePublished: build.nightly?.built || build.publishedAt, downloadUrl: build.htmlUrl } : {}),
		isAccessibleForFree,
		offers,
		license,
		author,
		sameAs,
	};
}

/** The trail from the home page to a page: each step's name and address. */
export function trail(steps: [name: string, path: string][], locale: Locale = DEFAULT_LOCALE): Thing {
	return {
		'@type': 'BreadcrumbList',
		itemListElement: [['calcite', localePath(locale, '/')] as const, ...steps.map(([n, p]) => [n, localePath(locale, p)] as const)].map(([name, path], i) => ({
			'@type': 'ListItem',
			position: i + 1,
			name,
			item: abs(path),
		})),
	};
}

/** A page of the docs, as an article about Calcite. */
export function article({
	title,
	description,
	path,
	locale = DEFAULT_LOCALE,
	language = locale,
	modified,
}: {
	title: string;
	description: string;
	path: string;
	locale?: Locale;
	language?: Locale;
	modified?: string;
}): Thing {
	return {
		'@type': 'TechArticle',
		headline: title,
		description,
		url: abs(localePath(locale, path)),
		inLanguage: HTML_LANG[language],
		...(modified ? { dateModified: modified } : {}),
		isPartOf: { '@id': id('site') },
		about: { '@id': id('software') },
		publisher: { '@id': id('studio') },
	};
}

/** Things as one JSON-LD script; '<' is escaped, so no string in them can close the tag. */
export function JsonLd({ things }: { things: Thing[] }) {
	const data = { '@context': 'https://schema.org', '@graph': things };
	return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }} />;
}
