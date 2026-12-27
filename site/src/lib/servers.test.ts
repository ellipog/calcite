import assert from 'node:assert/strict';
import { test } from 'node:test';
import { INTL_LOCALE, LOCALES } from './i18n/config';
import { getServerDict } from './i18n/server';
import { activeServers, readCount } from './servers';

const two = [{ day: '2026-12-26', most: 75 }, { day: '2026-12-27', most: 72 }];

test('reads the active servers and the days', () => {
	assert.deepEqual(readCount({ active: 70, seen_24h: 163, window_minutes: 90, days: two }), { active: 70, days: two });
});

test('gives nothing to show without a count or a second day', () => {
	for (const answer of [null, undefined, 'x', [], {}, { active: 0, days: two }, { active: 1.5, days: two }, { active: '72', days: two }, { active: 72 }, { active: 72, days: 'x' }, { active: 72, days: two.slice(1) }]) {
		assert.equal(readCount(answer), null);
	}
});

test('keeps the last count for an hour when the service is away', async () => {
	const real = { fetch: globalThis.fetch, now: Date.now };
	let now = real.now();
	let answer: () => Response = () => new Response('busy', { status: 503 });
	globalThis.fetch = (async () => answer()) as unknown as typeof fetch;
	Date.now = () => now;
	try {
		assert.equal(await activeServers(), null);
		answer = () => Response.json({ active: 72, days: two });
		assert.equal((await activeServers())?.active, 72);
		for (const away of [() => new Response('busy', { status: 503 }), () => new Response('<html>'), () => { throw new Error('refused'); }]) {
			answer = away;
			assert.equal((await activeServers())?.active, 72);
		}
		now += 3_600_000;
		assert.equal(await activeServers(), null);
	} finally {
		globalThis.fetch = real.fetch;
		Date.now = real.now;
	}
});

test('leaves out days it can\'t read', () => {
	const odd = [null, 5, {}, { day: 'today', most: 3 }, { day: '2026-13-45', most: 3 }, { day: '2026-12-25', most: -1 }];
	assert.deepEqual(readCount({ active: 72, days: [...odd, ...two] })?.days, two);
});

test('a day that wasn\'t counted keeps its place', () => {
	const days = [{ day: '2026-12-30', most: 5 }, { day: '2027-01-02', most: 9 }];
	assert.deepEqual(readCount({ active: 9, days })?.days, [days[0], { day: '2026-12-31', most: null }, { day: '2027-01-01', most: null }, days[1]]);
});

test('shows the last 30 days', () => {
	const days = Array.from({ length: 90 }, (_, i) => ({ day: new Date(Date.UTC(2026, 11, 1 + i)).toISOString().slice(0, 10), most: i + 1 }));
	const shown = readCount({ active: 72, days })?.days;
	assert.equal(shown?.length, 30);
	assert.deepEqual(shown.at(-1), days.at(-1));
});

test('every language has the words for the numbers a count can be', () => {
	for (const locale of LOCALES) {
		const { words, caption } = getServerDict(locale).home.activeServers;
		const rules = new Intl.PluralRules(INTL_LOCALE[locale]);
		assert.ok(caption);
		for (const n of [1, 2, 5, 12, 22, 72, 101, 1234]) {
			assert.ok(words[rules.select(n)], `${locale} has no words for ${n}`);
		}
	}
});
