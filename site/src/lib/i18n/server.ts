import type { Locale } from './config';
import { SERVER_EN, type ServerDict } from './server-en';
import { SERVER_ZH } from './server-zh';
import { SERVER_JA } from './server-ja';
import { SERVER_ES } from './server-es';

const DICTS: Record<Locale, ServerDict> = {
	en: SERVER_EN,
	zh: SERVER_ZH,
	ja: SERVER_JA,
	es: SERVER_ES,
};

export function getServerDict(locale: Locale): ServerDict {
	return DICTS[locale];
}
