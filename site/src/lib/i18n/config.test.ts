import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getRedirectUrl, getRewrittenUrl, unstable_getResponseFromNextConfig } from 'next/experimental/testing/server';
import config from '../../../next.config';
import { getClientDict } from './client';
import { getServerDict } from './server';
import { getStoreDict } from './store';
import { profileText } from './profile';
import { profileCharts } from './profile-charts';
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
	assert.equal(preferredLocale(['de-DE', 'sv-FI', 'en']), 'sv');
	assert.equal(preferredLocale(['nn-NO', 'sv-SE']), 'nb');
	assert.equal(preferredLocale(['NO_no']), 'nb');
	assert.equal(preferredLocale(['de', 'it-IT']), undefined);
	assert.equal(preferredLocale([]), undefined);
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

test('Bokmål preserves the placeholders in every English string', () => {
	function check(en: unknown, nb: unknown, key: string) {
		if (typeof en === 'string') {
			assert.ok(typeof nb === 'string' && (nb.trim() || !en.trim()), key);
			const tokens = (value: string) => (value.match(/\{\w+\}/g) ?? []).sort();
			assert.deepEqual(tokens(nb), tokens(en), key);
		} else if (en && typeof en === 'object') {
			for (const [name, value] of Object.entries(en)) check(value, (nb as Record<string, unknown>)[name], `${key}.${name}`);
		}
	}
	for (const get of [getClientDict, getServerDict, getStoreDict, profileText]) check(get('en'), get('nb'), get.name);
	check(profileCharts('en').label, profileCharts('nb').label, 'charts');
});

test('Swedish preserves the placeholders in every English string', () => {
	function check(en: unknown, sv: unknown, key: string) {
		if (typeof en === 'string') {
			assert.ok(typeof sv === 'string' && (sv.trim() || !en.trim()), key);
			const tokens = (value: string) => (value.match(/\{\w+\}/g) ?? []).sort();
			assert.deepEqual(tokens(sv), tokens(en), key);
		} else if (en && typeof en === 'object') {
			for (const [name, value] of Object.entries(en)) check(value, (sv as Record<string, unknown>)[name], `${key}.${name}`);
		}
	}
	for (const get of [getClientDict, getServerDict, getStoreDict, profileText]) check(get('en'), get('sv'), get.name);
	check(profileCharts('en').label, profileCharts('sv').label, 'charts');
});
