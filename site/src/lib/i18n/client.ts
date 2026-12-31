import type { Locale } from './config';
import { CLIENT_EN, type ClientDict } from './client-en';
import { CLIENT_ZH } from './client-zh';
import { CLIENT_JA } from './client-ja';
import { CLIENT_ES } from './client-es';
import { CLIENT_PT } from './client-pt';
import { CLIENT_NB } from './client-nb';
import { CLIENT_SV } from './client-sv';
import { CLIENT_DE } from './client-de';
import { CLIENT_PL } from './client-pl';
import { CLIENT_RU } from './client-ru';

const DICTS: Record<Locale, ClientDict> = {
	en: CLIENT_EN,
	zh: CLIENT_ZH,
	ja: CLIENT_JA,
	es: CLIENT_ES,
	pt: CLIENT_PT,
	nb: CLIENT_NB,
	sv: CLIENT_SV,
	de: CLIENT_DE,
	pl: CLIENT_PL,
	ru: CLIENT_RU,
};

/** Returns only the active locale's client strings so the browser never receives other languages. */
export function getClientDict(locale: Locale): ClientDict {
	return DICTS[locale];
}
