import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LOCALES, preferredLocale } from './config';
import { matchingLanguages, needsLanguageSearch } from './language-search';

test('suggest the first supported browser preference without inventing a fallback', () => {
	assert.equal(preferredLocale(['de-DE', 'sv-FI', 'en']), 'sv');
	assert.equal(preferredLocale(['nn-NO', 'sv-SE']), 'nb');
	assert.equal(preferredLocale(['NO_no']), 'nb');
	assert.equal(preferredLocale(['de', 'it-IT']), undefined);
	assert.equal(preferredLocale([]), undefined);
});

test('enable search only when the list grows beyond twelve languages', () => {
	assert.equal(needsLanguageSearch(12), false);
	assert.equal(needsLanguageSearch(13), true);
	assert.deepEqual(matchingLanguages('  ', 'sv'), LOCALES);
});

test('language search accepts native, localized and English names and browser tags', () => {
	for (const [query, match] of [
		['  PORTUGUES ', 'pt'], ['espanol', 'es'], ['日本語', 'ja'], ['中文', 'zh'],
		['svensk', 'sv'], ['Swedish', 'sv'], ['sv_SE', 'sv'], ['no-NO', 'nb'],
	]) {
		assert.deepEqual(matchingLanguages(query, 'nb'), [match], query);
	}
	assert.deepEqual(matchingLanguages('finnish', 'en'), []);
});
