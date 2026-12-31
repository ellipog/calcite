import type { Locale } from './config';
import { STORE_EN, type StoreDict } from './store-en';
import { STORE_ES } from './store-es';
import { STORE_JA } from './store-ja';
import { STORE_NB } from './store-nb';
import { STORE_PT } from './store-pt';
import { STORE_SV } from './store-sv';
import { STORE_DE } from './store-de';
import { STORE_PL } from './store-pl';
import { STORE_RU } from './store-ru';
import { STORE_ZH } from './store-zh';

const DICTS: Record<Locale, StoreDict> = { en: STORE_EN, zh: STORE_ZH, ja: STORE_JA, es: STORE_ES, pt: STORE_PT, nb: STORE_NB, sv: STORE_SV, de: STORE_DE, pl: STORE_PL, ru: STORE_RU };

/** The store's strings in one language, which the pages hand to their client parts. */
export function getStoreDict(locale: Locale): StoreDict {
	return DICTS[locale];
}
