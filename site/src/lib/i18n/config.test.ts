import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getRedirectUrl, getRewrittenUrl, unstable_getResponseFromNextConfig } from 'next/experimental/testing/server';
import config from '../../../next.config';
import { calciteSettings, read } from '@/lib/repo';
import { DIRECTORY_LOCALES } from '@/lib/store/listing';
import { getClientDict } from './client';
import { getForumDict } from './forum';
import { getServerDict } from './server';
import { SETTING_ABOUT } from './settings-docs';
import { getStoreDict } from './store';
import { DOCS_DIR, LOCALES, localePath, openGraphLocale, pickLocale, preferredLocale, stripLocale } from './config';

test('every non-English website language has its own docs and the exact settings a new server writes', () => {
	const languages = LOCALES.filter((locale) => locale !== 'en');
	const keys = calciteSettings().map((s) => s.name).sort();
	assert.deepEqual(Object.keys(DOCS_DIR).sort(), [...languages].sort());
	assert.deepEqual(Object.keys(SETTING_ABOUT).sort(), [...languages].sort());
	for (const locale of languages) {
		assert.equal(DOCS_DIR[locale], locale === 'zh' ? 'zh-CN' : locale === 'pt' ? 'pt-BR' : locale);
		assert.deepEqual(Object.keys(SETTING_ABOUT[locale]).sort(), keys, locale);
		for (const key of keys) assert.ok(SETTING_ABOUT[locale][key].trim(), `${locale}.${key}`);
	}
});

test('Store submission languages match the directory title and listing validators', () => {
	const titles = read('src/plugin/directory_featured.calx').match(/pub const TITLE_LANGUAGES: \[str; \d+\] = (\[[^\]]+\])/);
	assert.ok(titles);
	assert.deepEqual(DIRECTORY_LOCALES, JSON.parse(titles[1]));
	const validator = read('src/plugin/directory_listing.calx').split('pub fn translations_of(')[1].split('\n}')[0];
	assert.deepEqual(DIRECTORY_LOCALES, [...validator.matchAll(/locale != "([a-z]{2})"/g)].map((m) => m[1]));
});

test('Russian routes and browser tags select the website without adding a Store submission language', () => {
	for (const tag of ['ru', 'ru-RU', 'RU_ru', 'ru-KZ']) assert.equal(pickLocale(tag), 'ru');
	assert.equal(preferredLocale(['uk-UA', 'ru-RU']), 'ru');
	assert.equal(pickLocale('ru;q=0.2,pl'), 'pl');
	assert.equal(pickLocale('ru;q=0'), 'en');
	assert.equal(openGraphLocale('ru'), 'en');
	assert.equal(localePath('ru', '/docs'), '/ru/docs');
	assert.deepEqual(stripLocale('/ru/docs/configuration'), { locale: 'ru', path: '/docs/configuration' });
	assert.deepEqual(stripLocale('/rules'), { locale: 'en', path: '/rules' });
	assert.ok(DIRECTORY_LOCALES.every((l: string) => l !== 'ru'));
});

test('Norwegian browser tags select Bokmål and respect language priorities', () => {
	for (const tag of ['nb', 'nb-NO', 'no', 'no-NO', 'nn-NO']) {
		assert.equal(pickLocale(`${tag},en;q=0.8`), 'nb');
	}
	assert.equal(pickLocale('nb;q=0.5,pt-BR'), 'pt');
	assert.equal(pickLocale('nb;q=0'), 'en');
	assert.equal(openGraphLocale('nb'), 'nb');
	assert.equal(localePath('nb', '/docs'), '/nb/docs');
	assert.deepEqual(stripLocale('/nb/docs'), { locale: 'nb', path: '/docs' });
});

test('the picker suggests the first supported browser language, and none where there is none', () => {
	assert.equal(preferredLocale(['fi-FI', 'sv-FI', 'en']), 'sv');
	assert.equal(preferredLocale(['nn-NO', 'sv-SE']), 'nb');
	assert.equal(preferredLocale(['NO_no']), 'nb');
	assert.equal(preferredLocale(['fi', 'it-IT']), undefined);
	assert.equal(preferredLocale([]), undefined);
});

test('Polish language tags and explicit URLs keep Polish', () => {
	for (const tag of ['pl', 'pl-PL', 'pl_pl', 'PL-pl']) assert.equal(pickLocale(tag), 'pl');
	assert.equal(pickLocale('pl;q=0.5,de'), 'de');
	assert.equal(pickLocale('pl;q=0'), 'en');
	assert.equal(preferredLocale(['it-IT', 'pl-PL', 'de-DE']), 'pl');
	assert.equal(openGraphLocale('pl'), 'pl');
	assert.equal(localePath('pl', '/plugins'), '/pl/plugins');
	assert.deepEqual(stripLocale('/pl/docs'), { locale: 'pl', path: '/docs' });
	assert.deepEqual(stripLocale('/plugins'), { locale: 'en', path: '/plugins' });
});

test('German regional tags use German while English remains unprefixed', () => {
	for (const tag of ['de', 'de-DE', 'de-AT', 'de_CH']) assert.equal(pickLocale(tag), 'de');
	assert.equal(pickLocale('de;q=0.4,en'), 'en');
	assert.equal(openGraphLocale('de'), 'de');
	assert.equal(localePath('de', '/docs'), '/de/docs');
	assert.deepEqual(stripLocale('/de/docs'), { locale: 'de', path: '/docs' });
});

test('Swedish browser tags select Swedish and respect language priorities', () => {
	for (const tag of ['sv', 'sv-SE', 'sv-FI']) {
		assert.equal(pickLocale(`${tag},en;q=0.8`), 'sv');
	}
	assert.equal(pickLocale('sv;q=0.5,nb'), 'nb');
	assert.equal(pickLocale('sv;q=0'), 'en');
	assert.equal(openGraphLocale('sv'), 'sv');
	assert.equal(localePath('sv', '/docs'), '/sv/docs');
	assert.deepEqual(stripLocale('/sv/docs'), { locale: 'sv', path: '/docs' });
});

test('the English fallback rewrite leaves all explicit locale prefixes intact', async () => {
	const nextConfig = config('phase-production-build');
	async function rewrite(path: string) {
		const response = await unstable_getResponseFromNextConfig({ url: `https://calcitemc.com${path}`, nextConfig });
		return getRewrittenUrl(response);
	}
	for (const locale of LOCALES) {
		for (const suffix of ['', '/profile/abcd', '/plugins', '/plugins/red', '/plugins/ports/via']) {
			const path = `/${locale}${suffix}`;
			assert.equal(await rewrite(path), null, path);
		}
	}
	assert.equal(await rewrite('/profile/abcd'), 'https://calcitemc.com/en/profile/abcd');
	assert.equal(await rewrite('/plugins'), 'https://calcitemc.com/en/plugins');
	assert.equal(await rewrite('/plugins/red'), 'https://calcitemc.com/en/plugins/red');
});

test('legacy /store URLs redirect permanently to /plugins while preserving subpaths and query strings', async () => {
	const nextConfig = config('phase-production-build');
	async function redirect(path: string) {
		const response = await unstable_getResponseFromNextConfig({ url: `https://calcitemc.com${path}`, nextConfig });
		return { status: response.status, to: getRedirectUrl(response) };
	}
	for (const [from, to] of [
		['/store', 'https://calcitemc.com/plugins'],
		['/store?q=ferry&tag=world', 'https://calcitemc.com/plugins?q=ferry&tag=world'],
		['/store/plugins', 'https://calcitemc.com/plugins'],
		['/store/plugins/red', 'https://calcitemc.com/plugins/red'],
		['/store/ports', 'https://calcitemc.com/plugins/ports'],
		['/store/ports/via', 'https://calcitemc.com/plugins/via'],
		['/en/plugins/ports/via', 'https://calcitemc.com/plugins/via'],
		['/store/creators/github/42', 'https://calcitemc.com/plugins/creators/github/42'],
		['/store/studio/project?id=teacup&tab=media', 'https://calcitemc.com/plugins/studio/project?id=teacup&tab=media'],
		['/store/admin/webhooks', 'https://calcitemc.com/plugins/admin/webhooks'],
		['/en/store', 'https://calcitemc.com/plugins'],
		['/en/store/plugins/red', 'https://calcitemc.com/plugins/red'],
		['/en/store/studio', 'https://calcitemc.com/plugins/studio'],
		...LOCALES.flatMap((locale) => {
			const to = `https://calcitemc.com${localePath(locale, '/plugins')}`;
			const from = localePath(locale, '/store');
			const plugins = localePath(locale, '/plugins');
			return [
				[from, to],
				[`${from}/plugins`, to],
				[`${from}/plugins/red?q=1`, `${to}/red?q=1`],
				[`${from}/ports/via`, `${to}/via`],
				[`${from}/ports`, `${to}/ports`],
				[`${plugins}/ports/via?ref=x`, `${to}/via?ref=x`],
				[`${plugins}/ports/via/opengraph-image`, `${to}/via/opengraph-image`],
				[`${from}/creators/github/42`, `${to}/creators/github/42`],
				[`${from}/studio/new`, `${to}/studio/new`],
				[`${from}/admin/verified`, `${to}/admin/verified`],
				[`${plugins}/plugins`, to],
				[`${plugins}/plugins/red`, `${to}/red`],
			] as const;
		}),
		['/en/plugins/plugins', 'https://calcitemc.com/plugins'],
		['/en/plugins/plugins/red', 'https://calcitemc.com/plugins/red'],
	] as const) {
		assert.deepEqual(await redirect(from), { status: 308, to }, from);
	}
	// the page with the filter on, and its share picture, stay where they are
	for (const locale of LOCALES) for (const page of ['', '/opengraph-image']) assert.equal((await redirect(`${localePath(locale, '/plugins/ports')}${page}`)).to, null);
	assert.equal(getRedirectUrl(await unstable_getResponseFromNextConfig({ url: 'https://calcitemc.com/store-fixtures/x.png', nextConfig })), null);
});

function checkTranslation(en: unknown, translated: unknown, key: string) {
	if (typeof en === 'string') {
		assert.ok(typeof translated === 'string' && (translated.trim() || !en.trim()), key);
		const tokens = (value: string) => (value.match(/\{\w+\}/g) ?? []).sort();
		assert.deepEqual(tokens(translated), tokens(en), key);
	} else if (en && typeof en === 'object') {
		assert.ok(translated && typeof translated === 'object', key);
		for (const [name, value] of Object.entries(en)) {
			checkTranslation(value, (translated as Record<string, unknown>)[name], `${key}.${name}`);
		}
	}
}

for (const locale of LOCALES) {
	if (locale === 'en') continue;
	test(`${locale} preserves the placeholders in every English string`, () => {
		for (const get of [getClientDict, getServerDict, getStoreDict, getForumDict]) {
			checkTranslation(get('en'), get(locale), get.name);
		}
	});
}
