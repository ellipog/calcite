import type { Locale } from './config';
import { SERVER_EN, type ServerDict } from './server-en';
import { SERVER_ZH } from './server-zh';
import { SERVER_JA } from './server-ja';
import { SERVER_ES } from './server-es';
import { SERVER_PT } from './server-pt';
import { SERVER_NB } from './server-nb';
import { SERVER_SV } from './server-sv';
import { SERVER_DE } from './server-de';
import { SERVER_PL } from './server-pl';
import { SERVER_RU } from './server-ru';

const DICTS: Record<Locale, ServerDict> = {
	en: SERVER_EN,
	zh: SERVER_ZH,
	ja: SERVER_JA,
	es: SERVER_ES,
	pt: SERVER_PT,
	nb: SERVER_NB,
	sv: SERVER_SV,
	de: SERVER_DE,
	pl: SERVER_PL,
	ru: SERVER_RU,
};

export function getServerDict(locale: Locale): ServerDict {
	return DICTS[locale];
}
