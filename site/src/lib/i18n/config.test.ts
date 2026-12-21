import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getRewrittenUrl, unstable_getResponseFromNextConfig } from 'next/experimental/testing/server';
import config from '../../../next.config';
import { getClientDict } from './client';
import { getServerDict } from './server';
import { getStoreDict } from './store';
import { profileText } from './profile';
import { profileCharts } from './profile-charts';
import { LOCALES, localePath, openGraphLocale, pickLocale, stripLocale } from './config';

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
		for (const suffix of ['', '/profile/abcd', '/store/plugins/red']) {
			const path = `/${locale}${suffix}`;
			assert.equal(await rewrite(path), null, path);
		}
	}
	assert.equal(await rewrite('/profile/abcd'), 'https://calcitemc.com/en/profile/abcd');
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
