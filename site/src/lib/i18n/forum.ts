import type { Locale } from './config';
import { FORUM_DE } from './forum-de';
import { FORUM_EN, type ForumDict } from './forum-en';
import { FORUM_ES } from './forum-es';
import { FORUM_JA } from './forum-ja';
import { FORUM_NB } from './forum-nb';
import { FORUM_PL } from './forum-pl';
import { FORUM_PT } from './forum-pt';
import { FORUM_RU } from './forum-ru';
import { FORUM_SV } from './forum-sv';
import { FORUM_ZH } from './forum-zh';

export type { ForumDict };

const DICTS = {
	en: FORUM_EN,
	zh: FORUM_ZH,
	ja: FORUM_JA,
	es: FORUM_ES,
	pt: FORUM_PT,
	nb: FORUM_NB,
	sv: FORUM_SV,
	de: FORUM_DE,
	pl: FORUM_PL,
	ru: FORUM_RU,
};

export const getForumDict = (locale: Locale): ForumDict => DICTS[locale];
