// Supported locales and URL/Accept-Language helpers. Shared between proxy, server and client.

export const LOCALES = ['en', 'zh', 'ja', 'es', 'pt', 'nb', 'sv', 'de', 'pl', 'ru'] as const;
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
	de: 'de-DE',
	pl: 'pl-PL',
	ru: 'ru-RU',
};

export const INTL_LOCALE: Record<Locale, string> = {
	en: 'en-US',
	zh: 'zh-CN',
	ja: 'ja-JP',
	es: 'es-ES',
	pt: 'pt-BR',
	nb: 'nb-NO',
	sv: 'sv-SE',
	de: 'de-DE',
	pl: 'pl-PL',
	ru: 'ru-RU',
};

export const OG_LOCALE: Record<Locale, string> = {
	en: 'en_US',
	zh: 'zh_CN',
	ja: 'ja_JP',
	es: 'es_ES',
	pt: 'pt_BR',
	nb: 'nb_NO',
	sv: 'sv_SE',
	de: 'de_DE',
	pl: 'pl_PL',
	ru: 'ru_RU',
};

export const HREFLANG: Record<Locale, string> = {
	en: 'en',
	zh: 'zh-CN',
	ja: 'ja',
	es: 'es',
	pt: 'pt-BR',
	nb: 'nb-NO',
	sv: 'sv-SE',
	de: 'de-DE',
	pl: 'pl-PL',
	ru: 'ru-RU',
};

export const DOCS_DIR: Record<Exclude<Locale, 'en'>, string> = {
	zh: 'zh-CN',
	ja: 'ja',
	es: 'es',
	pt: 'pt-BR',
	nb: 'nb',
	sv: 'sv',
	de: 'de',
	pl: 'pl',
	ru: 'ru',
};

export const LOCALE_LABELS: Record<Locale, { native: string; short: string }> = {
	en: { native: 'English', short: 'EN' },
	zh: { native: '简体中文', short: '中文' },
	ja: { native: '日本語', short: '日本語' },
	es: { native: 'Español', short: 'ES' },
	pt: { native: 'Português', short: 'PT' },
	nb: { native: 'Norsk', short: 'NO' },
	sv: { native: 'Svenska', short: 'SV' },
	de: { native: 'Deutsch', short: 'DE' },
	pl: { native: 'Polski', short: 'PL' },
	ru: { native: 'Русский', short: 'RU' },
};

export function isLocale(value: string | undefined | null): value is Locale {
	return typeof value === 'string' && LOCALES.some((locale) => locale === value);
}


// The card fonts cover Latin scripts. Chinese, Japanese and Russian cards use English while their metadata stays localized.
export function openGraphLocale(locale: string): Locale {
	return isLocale(locale) && locale !== 'zh' && locale !== 'ja' && locale !== 'ru' ? locale : DEFAULT_LOCALE;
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

	return preferredLocale(parsed.map(({ tag }) => tag)) ?? DEFAULT_LOCALE;
}

/** Unlike routing, the picker must not suggest English for an unsupported browser language. */
export function preferredLocale(tags: readonly string[]): Locale | undefined {
	for (const tag of tags) {
		const base = tag.toLowerCase().split(/[-_]/)[0];
		if (base === 'no' || base === 'nn') return 'nb';
		if (isLocale(base)) return base;
	}
}
