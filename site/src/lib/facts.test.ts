// What the site says in its own words, in every language, against the files that decide it.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { getClientDict } from './i18n/client';
import { LOCALES } from './i18n/config';
import { getServerDict } from './i18n/server';
import { t } from './i18n/client-en';
import { differences, ROOT, uptime } from './repo';

test('the download page names the oldest macOS the nightlies are built for', () => {
	const workflow = '.github/workflows/nightly.yml';
	const targets = new Set([...readFileSync(join(ROOT, workflow), 'utf8').matchAll(/MACOSX_DEPLOYMENT_TARGET: "(\d+)\.\d+"/g)].map((m) => m[1]));
	assert.equal(targets.size, 1, `${workflow} sets MACOSX_DEPLOYMENT_TARGET to ${[...targets].join(' and ') || 'nothing'}`);
	const [oldest] = targets;
	for (const locale of LOCALES) {
		const said = getClientDict(locale).downloads.reqMac;
		assert.match(said, new RegExp(`macOS ${oldest}\\b`), `downloads.reqMac in src/lib/i18n/client-${locale}.ts says "${said}", and ${workflow} builds for macOS ${oldest}`);
	}
});

test('every kind of difference from vanilla has a name in each language', () => {
	for (const d of differences()) {
		for (const locale of LOCALES) {
			assert.ok(getServerDict(locale).docPage.kindLabels[d.kind], `rig/differences/${d.slug}.md is of kind "${d.kind}", which docPage.kindLabels in src/lib/i18n/server-${locale}.ts doesn't name`);
		}
	}
});

test('the home page words the duplicated-item range in each language', () => {
	const range = uptime().crash.offDuplicated;
	for (const locale of LOCALES) {
		const said = t(getServerDict(locale).home.uptime.statDupNote, range);
		for (const n of Object.values(range)) assert.match(said, new RegExp(`(?<!\\d)${n}(?!\\d)`), `${locale}: ${said}`);
		assert.doesNotMatch(said, /[{}]/, `${locale}: ${said}`);
		if (locale !== 'en') assert.doesNotMatch(said, /\d (?:to|of) \d/, `${locale}: ${said}`);
	}
});
