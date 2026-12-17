import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { Markdown, resolve } from '@/components/markdown';
import { docHref, routes } from '@/lib/docs';
import { DOCS_DIR, localePath, LOCALES } from '@/lib/i18n/config';
import { docs, ROOT } from '@/lib/repo';
import { PLUGIN_DOCS } from '@/lib/site';
import nextConfig from '../../next.config';

test('old plugin overview URLs permanently redirect within their locale', async () => {
	const redirects = await nextConfig('phase-production-build').redirects?.();
	for (const locale of LOCALES) {
		const source = localePath(locale, '/plugins');
		assert.deepEqual(redirects?.find((r) => r.source === source), { source, destination: localePath(locale, PLUGIN_DOCS), permanent: true });
	}
	assert.deepEqual(redirects?.find((r) => r.source === '/en/plugins'), { source: '/en/plugins', destination: PLUGIN_DOCS, permanent: true });
});

// Use the generated files, not the index table that drives discovery.
const dir = 'docs/plugins/api';
const files = readdirSync(join(ROOT, dir)).filter((name) => name.endsWith('.md'));

for (const locale of LOCALES) {
	const base = `${locale === 'en' ? '' : `/${locale}`}/docs/plugin-api`;
	const pages = docs(locale);
	const reference = pages.filter((page) => page.path.startsWith(`${dir}/`));
	const links = routes(locale);

	test(`${locale}: plugin samples resolve to the developer overview`, () => {
		assert.equal(links['plugins/samples/README.md'], localePath(locale, PLUGIN_DOCS));
	});

	test(`${locale}: every generated ABI file has its own docs route`, () => {
		assert.deepEqual(reference.map((page) => page.path).sort(), files.map((file) => `${dir}/${file}`).sort());
		assert.equal(new Set(pages.map((page) => page.slug)).size, pages.length);
		assert.equal(links[dir], base);
		assert.equal(links[`${dir}/README.md`], base);
		for (const name of ['event', 'events', 'provider', 'providers']) {
			assert.equal(links[`${dir}/${name}.md`], `${base}-${name}`);
		}
		for (const page of reference) {
			assert.equal(links[page.path], docHref(page, locale));
			assert.ok(links[page.path].startsWith(base), page.path);
		}
	});

	test(`${locale}: generated ABI links reach rendered pages and headings`, () => {
		const rendered = new Map(reference.map((page) => [
			docHref(page, locale),
			renderToStaticMarkup(<Markdown source={page.body} path={page.path} routes={links} skipTitle />),
		]));

		for (const page of reference) {
			const html = rendered.get(docHref(page, locale))!;
			// Generated links stay in this directory, except for the design and schema on GitHub.
			for (const [, link] of page.body.matchAll(/\]\(([^/)]+)\)/g)) {
				const [file, fragment] = link.split('#');
				const target = file ? links[`${dir}/${file}`] : docHref(page, locale);
				const destination = rendered.get(target);
				assert.ok(destination, `${page.path}: missing ${file}`);
				const href = (file ? target : '') + (fragment ? `#${fragment}` : '');
				// A heading's own permalink can otherwise mask a broken same-page link.
				if (!file) assert.equal(resolve(link, page.path, links), link);
				assert.ok(html.includes(`href="${href}"`), `${page.path}: missing link to ${href}`);
				if (fragment) assert.ok(destination.includes(`id="${fragment}"`), `${target}: missing #${fragment}`);
			}
		}

		const href = resolve('player.md#player_by_uuid', `${dir}/README.md`, links);
		assert.equal(href, `${base}-player#player_by_uuid`);
		assert.ok(rendered.get(`${base}-player`)?.includes('id="player_by_uuid"'));
	});
}

for (const locale of LOCALES) {
	if (locale === 'en') continue;
	const links = routes(locale);

	test(`${locale}: a translation reaches English files by GitHub's path or the English one`, () => {
		const from = `docs/i18n/${DOCS_DIR[locale]}/docs/plugins/events.md`;
		const reference = links['docs/plugins/api/events.md'];
		assert.ok(reference);
		assert.equal(resolve('../../../../../docs/plugins/api/events.md', from, links), reference);
		assert.equal(resolve('api/events.md', from, links), reference);
		assert.equal(resolve('providers.md#who-wins', from, links), `${links['docs/plugins/providers.md']}#who-wins`);
		assert.equal(resolve('../../../../../docs/plugins/STORAGE.md', from, links), resolve('STORAGE.md', 'docs/plugins/events.md', links));
	});
}
