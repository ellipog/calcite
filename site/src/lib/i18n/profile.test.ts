import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fmtDuration, fmtMs, fmtRam, PHASE_META, type PhaseId } from '@/lib/profile-types';
import { LOCALES, type Locale } from './config';
import { profileError, profileNoun, profileNumbers, profileText } from './profile';
import { runText } from './profile-run';
import { stepLabel, stepText } from './profile-steps';
import { profileCharts, profilePhases } from './profile-charts';

const OTHERS = LOCALES.filter((l): l is Exclude<Locale, 'en'> => l !== 'en');
const holes = (text: string) => [...text.matchAll(/\{\w+\}/g)].map((m) => m[0]).sort();

test('every language fills in the same values as English', () => {
	for (const locale of OTHERS) {
		for (const [name, english, text] of [
			['steps', stepText('en'), stepText(locale)],
			['run', runText('en'), runText(locale)],
			['viewer', profileText('en'), profileText(locale)],
			['charts', profileCharts('en').label, profileCharts(locale).label],
		] as const) {
			for (const [key, value] of Object.entries(english)) {
				const shown = (text as Record<string, string>)[key];
				assert.ok(shown.trim() && !shown.includes('\u2014'), `${locale} ${name} ${key}`);
				// Chinese and Japanese need no word for ticks beside their count
				const wanted = (locale === 'zh' || locale === 'ja') && key === 'exceeded' && !shown.includes('{unit}') ? holes(value).filter((h) => h !== '{unit}') : holes(value);
				assert.deepEqual(holes(shown), wanted, `${locale} ${name} ${key}`);
			}
		}
		for (const id of Object.keys(PHASE_META) as PhaseId[]) assert.ok(profilePhases(locale)[id].label && profilePhases(locale)[id].short, `${locale} ${id}`);
	}
});

test('sentences are translated in every language', () => {
	for (const locale of OTHERS) {
		for (const [english, text] of [[profileText('en'), profileText(locale)], [profileCharts('en').label, profileCharts(locale).label]] as const) {
			for (const [key, value] of Object.entries(english)) {
				const words = value.replace(/\{\w+\}|\bms\b/g, '').match(/[\w-]+/g) ?? [];
				if (words.length > 2) assert.notEqual((text as Record<string, string>)[key], value, `${locale} ${key}`);
			}
		}
		assert.notEqual(profileError(locale, 'Profile not found.', ''), 'Profile not found.');
	}
	assert.equal(profileError('en', 'Profile not found.', ''), 'Profile not found.');
	assert.equal(profileError('ja', undefined, 'x'), 'x');
	assert.equal(profileError('ja', 'Something new.', 'x'), 'Something new.');
});

test('each language writes numbers and lengths of time its own way', () => {
	const shown = (locale: Locale) => {
		const { fixed, percent } = profileNumbers(locale);
		return [
			`${fixed(1234.5, 1)}${percent}`,
			...[52, 200, 3 * 3600 + 5 * 60, 2 * 86400 + 3 * 3600].map((s) => fmtDuration(s * 1000, locale)),
			fmtMs(1500, locale),
		];
	};
	assert.deepEqual(shown('en'), ['1,234.5%', '52s', '3m 20s', '3h 5m', '2d 3h', '1.5 us']);
	assert.deepEqual(shown('zh'), ['1,234.5%', '52 秒', '3 分钟 20 秒', '3 小时 5 分钟', '2 天 3 小时', '1.5 µs']);
	assert.deepEqual(shown('ja'), ['1,234.5%', '52秒', '3分20秒', '3時間5分', '2日3時間', '1.5 µs']);
	assert.deepEqual(shown('es'), ['1234,5 %', '52 s', '3 min 20 s', '3 h 5 min', '2 d 3 h', '1,5 µs']);
	assert.deepEqual(shown('pt'), ['1.234,5%', '52 s', '3 min 20 s', '3 h 5 min', '2 d 3 h', '1,5 µs']);
	assert.deepEqual(shown('nb'), ['1 234,5 %', '52 s', '3 min 20 s', '3 t 5 min', '2 d 3 t', '1,5 µs']);
	assert.deepEqual(shown('de'), ['1.234,5 %', '52 s', '3 min 20 s', '3 h 5 min', '2 d 3 h', '1,5 µs']);
	assert.deepEqual(shown('pl'), ['1234,5%', '52 s', '3 min 20 s', '3 h 5 min', '2 d 3 h', '1,5 µs']);
	assert.deepEqual(shown('ru'), ['1 234,5 %', '52 с', '3 мин 20 с', '3 ч 5 мин', '2 д 3 ч', '1,5 мкс']);
	assert.deepEqual(shown('sv'), ['1 234,5 %', '52 s', '3 min 20 s', '3 h 5 min', '2 d 3 h', '1,5 µs']);
});

test('German profiles use translated labels, error messages and decimal commas', () => {
	assert.equal(stepLabel('de', 'player_ticks'), 'Spieler-Ticks');
	assert.equal(stepLabel('de', 'unknown_step'), 'unknown_step');
	assert.equal(runText('de').rules, 'Spielregeln');
	assert.equal(profileError('de', 'Profile not found.', ''), 'Profil nicht gefunden.');
	assert.equal(profileCharts('de').percent(12.5), '12,5 %');
});

test('Polish profiles use translated names, decimal commas and count-dependent nouns', () => {
	assert.equal(stepLabel('pl', 'player_ticks'), 'Ticki graczy');
	assert.equal(stepLabel('pl', 'unknown_step'), 'unknown_step');
	assert.equal(runText('pl').rules, 'Zasady gry');
	assert.equal(profileError('pl', 'Profile not found.', ''), 'Nie znaleziono profilu.');
	assert.equal(profileCharts('pl').percent(12.5), '12,5%');
	assert.deepEqual([0, 1, 2, 4, 5, 12, 14, 21, 22, 112].map((n) => profileNoun('pl', n, 'tick', 'ticks')),
		['ticków', 'tick', 'ticki', 'ticki', 'ticków', 'ticków', 'ticków', 'ticków', 'ticki', 'ticków']);
});

test('Russian profiles use localized units and the right noun for the raw count', () => {
	assert.equal(stepLabel('ru', 'player_ticks'), 'Тики игроков');
	assert.equal(stepLabel('ru', 'unknown_step'), 'unknown_step');
	assert.equal(runText('ru').rules, 'Игровые правила');
	assert.equal(profileError('ru', 'Profile not found.', ''), 'Профиль не найден.');
	assert.equal(profileError('ru', 'Profile expired.', ''), 'Срок действия профиля истёк.');
	assert.equal(profileCharts('ru').percent(12.5), '12,5 %');
	assert.equal(fmtMs(1250000, 'ru'), '1,25 мс');
	assert.equal(fmtRam(1024 ** 2, 'ru'), '1 МБ');
	assert.equal(fmtRam(1024 ** 3, 'ru'), '1,00 ГБ');
	assert.deepEqual([0, 1, 2, 4, 5, 11, 12, 14, 21, 22, 101, 112].map((n) => profileNoun('ru', n, 'tick', 'ticks')),
		['тиков', 'тик', 'тика', 'тика', 'тиков', 'тиков', 'тиков', 'тиков', 'тик', 'тика', 'тик', 'тиков']);
});
