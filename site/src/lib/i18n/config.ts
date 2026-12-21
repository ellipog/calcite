// Supported locales and URL/Accept-Language helpers. Shared between proxy, server and client.

export const LOCALES = ['en', 'zh', 'ja', 'es', 'pt', 'nb', 'sv'] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = 'en';
export const LOCALE_COOKIE = 'calcite_locale';

export const HTML_LANG: Record<Locale, string> = {
	en: 'en',
	zh: 'zh-CN',
	ja: 'ja',
	es: 'es',
	pt: 'pt-BR',
	nb: 'nb-NO',
	sv: 'sv-SE',
};

export const INTL_LOCALE: Record<Locale, string> = {
	en: 'en-US',
	zh: 'zh-CN',
	ja: 'ja-JP',
	es: 'es-ES',
	pt: 'pt-BR',
	nb: 'nb-NO',
	sv: 'sv-SE',
};

export const OG_LOCALE: Record<Locale, string> = {
	en: 'en_US',
	zh: 'zh_CN',
	ja: 'ja_JP',
	es: 'es_ES',
	pt: 'pt_BR',
	nb: 'nb_NO',
	sv: 'sv_SE',
};

export const HREFLANG: Record<Locale, string> = {
	en: 'en',
	zh: 'zh-CN',
	ja: 'ja',
	es: 'es',
	pt: 'pt-BR',
	nb: 'nb-NO',
	sv: 'sv-SE',
};

export const DOCS_DIR: Record<Exclude<Locale, 'en'>, string> = {
	zh: 'zh-CN',
	ja: 'ja',
	es: 'es',
	pt: 'pt-BR',
	nb: 'nb',
	sv: 'sv',
};

export const LOCALE_LABELS: Record<Locale, { native: string; short: string }> = {
	en: { native: 'English', short: 'EN' },
	zh: { native: '简体中文', short: '中文' },
	ja: { native: '日本語', short: '日本語' },
	es: { native: 'Español', short: 'ES' },
	pt: { native: 'Português', short: 'PT' },
	nb: { native: 'Norsk', short: 'NO' },
	sv: { native: 'Svenska', short: 'SV' },
};

export function isLocale(value: string | undefined | null): value is Locale {
	return value === 'en' || value === 'zh' || value === 'ja' || value === 'es' || value === 'pt' || value === 'nb' || value === 'sv';
}

/** Norwegian and Swedish put a space before `%` and short units, and write `min` for minutes. */
export function spacesUnits(locale: Locale): boolean {
	return locale === 'nb' || locale === 'sv';
}

// The card fonts cover Latin scripts. CJK cards use English while their metadata stays localized.
export function openGraphLocale(locale: string): Locale {
	return isLocale(locale) && locale !== 'zh' && locale !== 'ja' ? locale : DEFAULT_LOCALE;
}

/** Prefix a site path for `locale`. English stays unprefixed as the canonical URL. */
export function localePath(locale: Locale, path: string): string {
	if (!path.startsWith('/')) return path;
	if (locale === DEFAULT_LOCALE) return path;
	if (path === '/') return `/${locale}`;
	if (path.startsWith('/#') || path.startsWith('/?')) return `/${locale}${path.slice(1)}`;
	return `/${locale}${path}`;
}

/** Split a pathname into its locale (defaulting to English) and its unprefixed path. */
export function stripLocale(pathname: string): { locale: Locale; path: string } {
	for (const l of LOCALES) {
		if (pathname === `/${l}`) return { locale: l, path: '/' };
		if (pathname.startsWith(`/${l}/`)) return { locale: l, path: pathname.slice(l.length + 1) };
	}
	return { locale: DEFAULT_LOCALE, path: pathname || '/' };
}

/** Pick the best supported locale from an HTTP Accept-Language header. */
export function pickLocale(acceptLanguage: string | null | undefined): Locale {
	if (!acceptLanguage) return DEFAULT_LOCALE;
	const parsed = acceptLanguage
		.split(',')
		.map((part, idx) => {
			const [rawTag, ...params] = part.trim().split(';');
			const tag = rawTag.trim().toLowerCase();
			let q = 1;
			for (const p of params) {
				const m = /^q=([0-9.]+)$/i.exec(p.trim());
				if (m) q = Number.parseFloat(m[1]);
			}
			return { tag, q: Number.isFinite(q) ? q : 0, idx };
		})
		.filter((x) => x.tag && x.q > 0)
		.sort((a, b) => b.q - a.q || a.idx - b.idx);

	for (const { tag } of parsed) {
		const base = tag.split('-')[0];
		if (base === 'zh') return 'zh';
		if (base === 'ja') return 'ja';
		if (base === 'es') return 'es';
		if (base === 'pt') return 'pt';
		// Bokmål, the macrolanguage tag and Nynorsk all get Bokmål, the nearest we have.
		if (base === 'nb' || base === 'no' || base === 'nn') return 'nb';
		if (base === 'sv') return 'sv';
		if (base === 'en') return 'en';
	}
	return DEFAULT_LOCALE;
}
