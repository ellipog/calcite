import assert from 'node:assert/strict';
import { test } from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { LocaleProvider } from '@/components/locale-provider';
import { getClientDict } from '@/lib/i18n/client';
import { LOCALES, localePath } from '@/lib/i18n/config';
import { DocsMenu } from './docs-nav';

test('the docs menu marks its page the same in the built page and in the browser', () => {
	for (const locale of LOCALES) {
		const page = localePath(locale, '/docs/configuration');
		const groups = [{ name: 'Guides', pages: [
			{ href: page, title: 'The page', sections: [] },
			{ href: localePath(locale, '/docs/start'), title: 'Another', sections: [] },
		] }];
		const menu = (pathname: string) => renderToStaticMarkup(
			<LocaleProvider locale={locale} dict={getClientDict(locale)}>
				<DocsMenu groups={groups} pathname={pathname} />
			</LocaleProvider>,
		);
		// The build sees /en/docs/configuration where an English reader's browser has /docs/configuration
		const built = menu(`/${locale}/docs/configuration`);
		assert.equal(built, menu(page), locale);
		const marked = built.match(/<a[^>]*aria-current="page"[^>]*>/g) ?? [];
		assert.equal(marked.length, 2, `${locale}: once in the side menu and once in the small screen's`);
		assert.ok(marked.every((a) => a.includes(`href="${page}"`)), locale);
	}
});
