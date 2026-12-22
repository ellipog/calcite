import assert from 'node:assert/strict';
import { test } from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { LocaleProvider } from '@/components/locale-provider';
import { getClientDict } from '@/lib/i18n/client';
import { LOCALES, LOCALE_LABELS } from '@/lib/i18n/config';
import { getServerDict } from '@/lib/i18n/server';
import { SiteFooter } from './footer';
import { LanguagePicker } from './lang-switcher';

test('the footer shows a single language button and loads the dialog only on demand', () => {
	const previews = LOCALES.map((id) => ({ id, blurb: getServerDict(id).footer.blurb }));
	for (const locale of LOCALES) {
		const dict = getClientDict(locale);
		const html = renderToStaticMarkup(
			<LocaleProvider locale={locale} dict={dict}>
				<LanguagePicker previews={previews}>
					<SiteFooter locale={locale} />
				</LanguagePicker>
			</LocaleProvider>,
		);
		assert.equal(html.match(/aria-haspopup="dialog"/g)?.length, 1, locale);
		assert.ok(html.includes(`aria-label="${dict.nav.language}: ${LOCALE_LABELS[locale].native}"`), locale);
		assert.doesNotMatch(html, /<dialog|aria-pressed=/);
	}
});
