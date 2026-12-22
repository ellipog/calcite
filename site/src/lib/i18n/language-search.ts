import { HTML_LANG, INTL_LOCALE, LOCALE_LABELS, LOCALES, type Locale } from './config';

export const needsLanguageSearch = (count: number) => count > 12;

const normalize = (text: string) => text.trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('_', '-');

/** Search native names, the reader's language, English and common browser tags. */
export function matchingLanguages(query: string, locale: Locale): readonly Locale[] {
	const needle = normalize(query);
	if (!needle) return LOCALES;

	const local = new Intl.DisplayNames(INTL_LOCALE[locale], { type: 'language' });
	const english = new Intl.DisplayNames('en', { type: 'language' });
	return LOCALES.filter((id) => {
		const { native, short } = LOCALE_LABELS[id];
		const names = [id, short, native, HTML_LANG[id], INTL_LOCALE[id], local.of(id), english.of(id)];
		if (id === 'nb') names.push('no-NO', 'nn-NO');
		return names.some((name) => name && normalize(name).includes(needle));
	});
}
