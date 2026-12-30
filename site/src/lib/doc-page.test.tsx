import assert from 'node:assert/strict';
import { test } from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { DocPage } from '@/components/site/doc-page';
import { ForumModeContext } from '@/components/store/forum-visibility';
import { docHref } from './docs';
import { docs } from './repo';

test('guide navigation keeps its 64px gap unless a discussion link precedes it', () => {
	const [prev, doc, next] = docs('en');
	for (const mode of [null, 'off', 'read_only', 'on'] as const) {
		const html = renderToStaticMarkup(<ForumModeContext.Provider value={mode}><DocPage doc={doc} /></ForumModeContext.Provider>);
		const nav = html.match(/<div class="peer empty:hidden">(.*?)<\/div><nav [^>]*class="([^"]+)">(.*?)<\/nav>/);
		assert.ok(nav);
		const [, discussion, classes, links] = nav;
		assert.equal(discussion === '', mode === null || mode === 'off');
		assert.ok(classes.split(' ').includes('peer-empty:mt-16'));
		assert.ok(classes.split(' ').includes('mt-6'));
		for (const page of [prev, next]) assert.ok(links.includes(`href="${docHref(page, 'en')}"`));
	}
});
