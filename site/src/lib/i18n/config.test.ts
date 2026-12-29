import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getRedirectUrl, getRewrittenUrl, unstable_getResponseFromNextConfig } from 'next/experimental/testing/server';
import config from '../../../next.config';
import { getClientDict } from './client';
import { getForumDict } from './forum';
import { getServerDict } from './server';
import { getStoreDict } from './store';
import { LOCALES, localePath, openGraphLocale, pickLocale, preferredLocale, stripLocale } from './config';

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
