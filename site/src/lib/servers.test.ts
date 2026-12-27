import assert from 'node:assert/strict';
import { test } from 'node:test';
import { INTL_LOCALE, LOCALES } from './i18n/config';
import { getServerDict } from './i18n/server';
import { readCount } from './servers';

test('reads the number of active servers', () => {
	assert.equal(readCount({ active: 72, seen_24h: 163, window_minutes: 90 }), 72);
});

test('gives nothing to show without a count', () => {
	for (const answer of [null, undefined, 'x', [], {}, { active: 0 }, { active: -1 }, { active: 1.5 }, { active: '72' }, { active: null }]) {
		assert.equal(readCount(answer), null);
	}
});

test('every language has the words for the numbers a count can be', () => {
	for (const locale of LOCALES) {
		const words = getServerDict(locale).home.activeServers;
		const rules = new Intl.PluralRules(INTL_LOCALE[locale]);
		for (const n of [1, 2, 5, 12, 22, 72, 101, 1234]) {
			assert.ok(words[rules.select(n)], `${locale} has no words for ${n}`);
		}
	}
});
