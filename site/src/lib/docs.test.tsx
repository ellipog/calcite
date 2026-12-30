import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { Markdown, resolve } from '@/components/markdown';
import { docHref, routes } from '@/lib/docs';
import { DOCS_DIR, localePath, LOCALES } from '@/lib/i18n/config';
import { docs, localizedPath, read, ROOT, section } from '@/lib/repo';
import { PLUGIN_DOCS, PLUGIN_STORE, SITE } from '@/lib/site';
import { STORE_BASE } from '@/lib/store/config';
import nextConfig from '../../next.config';

test('old store URLs permanently redirect to /plugins within their locale, and /plugins is no longer redirected to docs', async () => {
	assert.equal(PLUGIN_STORE, STORE_BASE);
	assert.equal(STORE_BASE, '/plugins');
	const redirects = await nextConfig('phase-production-build').redirects?.();
	assert.equal(redirects?.find((r) => r.source === '/en/plugins'), undefined);
	for (const locale of LOCALES) {
		const pluginsBase = localePath(locale, '/plugins');
		const storeBase = localePath(locale, '/store');
		assert.equal(redirects?.find((r) => r.source === pluginsBase), undefined, pluginsBase);
		assert.deepEqual(redirects?.find((r) => r.source === storeBase), { source: storeBase, destination: pluginsBase, permanent: true });
		assert.deepEqual(redirects?.find((r) => r.source === `${storeBase}/plugins`), { source: `${storeBase}/plugins`, destination: pluginsBase, permanent: true });
		assert.deepEqual(redirects?.find((r) => r.source === `${storeBase}/plugins/:path+`), { source: `${storeBase}/plugins/:path+`, destination: `${pluginsBase}/:path+`, permanent: true });
		assert.deepEqual(redirects?.find((r) => r.source === `${storeBase}/:path+`), { source: `${storeBase}/:path+`, destination: `${pluginsBase}/:path+`, permanent: true });
		assert.deepEqual(redirects?.find((r) => r.source === `${pluginsBase}/plugins`), { source: `${pluginsBase}/plugins`, destination: pluginsBase, permanent: true });
		assert.deepEqual(redirects?.find((r) => r.source === `${pluginsBase}/plugins/:path+`), { source: `${pluginsBase}/plugins/:path+`, destination: `${pluginsBase}/:path+`, permanent: true });
	}
	assert.deepEqual(redirects?.find((r) => r.source === '/en/store'), { source: '/en/store', destination: '/plugins', permanent: true });
	assert.deepEqual(redirects?.find((r) => r.source === '/en/store/plugins'), { source: '/en/store/plugins', destination: '/plugins', permanent: true });
	assert.deepEqual(redirects?.find((r) => r.source === '/en/store/plugins/:path+'), { source: '/en/store/plugins/:path+', destination: '/plugins/:path+', permanent: true });
	assert.deepEqual(redirects?.find((r) => r.source === '/en/store/:path+'), { source: '/en/store/:path+', destination: '/plugins/:path+', permanent: true });
	assert.deepEqual(redirects?.find((r) => r.source === '/en/plugins/plugins'), { source: '/en/plugins/plugins', destination: '/plugins', permanent: true });
	assert.deepEqual(redirects?.find((r) => r.source === '/en/plugins/plugins/:path+'), { source: '/en/plugins/plugins/:path+', destination: '/plugins/:path+', permanent: true });
});

test("a decision's id in the text links to it, with three digits or four", () => {
	const html = renderToStaticMarkup(<Markdown source="Settled (D16), then again (D2306, D2560), and D9999 isn't one." path="docs/plugins/STORAGE.md" />);
	const links = [...html.matchAll(/<a [^>]*href="([^"]+)"[^>]*title="([^"]+)"[^>]*>(D\d+)<\/a>/g)].map((m) => [m[3], m[1].replace(SITE.blob, ''), m[2].slice(0, 15)]);
	assert.deepEqual(links, [['D16', 'docs/decisions.md', 'Plugin instance'], ['D2306', 'docs/decisions.md', 'Rescue recovery'], ['D2560', 'docs/decisions/D2560.md', 'A new decision ']]);
});

test("a guide page's pictures are drawn at their own size, from a translation too, and any other is refused", async () => {
	const drawn = (source: string, path: string) => renderToStaticMarkup(<Markdown source={source} path={path} />);
	const map = readFileSync(join(ROOT, 'docs/guide/images/map.png'));
	for (const [src, path] of [['images/map.png', 'docs/guide/maps.md'], ['../../../../guide/images/map.png', 'docs/i18n/nb/docs/guide/maps.md']]) {
		const html = drawn(`Before.\n\n![A map](${src})\n\nAfter.`, path);
		assert.match(html, new RegExp(`<img src="/docs-media/map\\.png" width="${map.readUInt32BE(16)}" height="${map.readUInt32BE(20)}" alt="A map"`));
		assert.doesNotMatch(html, /!/);
	}
	assert.throws(() => drawn('![Gone](images/gone.png)', 'docs/guide/maps.md'), /docs\/guide\/images\/gone\.png/);
	assert.throws(() => drawn('![Out](../../assets/logo/calcite-banner.png)', 'docs/guide/maps.md'), /calcite-banner\.png/);

	const { GET, generateStaticParams } = await import('@/app/docs-media/[name]/route');
	assert.ok(generateStaticParams().some((p) => p.name === 'map.png'));
	const answer = await GET(new Request('https://calcitemc.com/docs-media/map.png'), { params: Promise.resolve({ name: 'map.png' }) });
	assert.equal(answer.headers.get('Content-Type'), 'image/png');
	assert.deepEqual(Buffer.from(await answer.arrayBuffer()), map);
	// Not one of the pages that go to app/[locale].
	const { afterFiles } = (await nextConfig('phase-production-build').rewrites?.()) as { afterFiles: { source: string }[] };
	assert.match(afterFiles[1].source, /\|docs-media\(\?:\/\|\$\)\|/);
});

test('every page of the guide in each language has the same pictures', () => {
	const pictures = (body: string) => [...body.matchAll(/^!\[[^\]]+\]\((\S+)\)$/gm)].map((m) => m[1].replace(/^.*\/images\//, 'images/'));
	const english = docs('en').map((page) => pictures(page.body));
	assert.ok(english.some((names) => names.length > 0));
	for (const locale of LOCALES) assert.deepEqual(docs(locale).map((page) => pictures(page.body)), english, locale);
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
		const path = localizedPath('plugins/samples/README.md', locale);
		const samples = read(path);
		const source = ['#web-link', '#servers'].map((id) => section(samples, id, { includeHeading: true })).join('\n\n');
		const html = renderToStaticMarkup(<Markdown source={source} path={path} routes={links} />);
		assert.ok(html.includes('id="web-link"'), locale);
		assert.ok(html.includes(SITE.blob + 'plugins/samples/weblink/weblink.calx'), locale);
		assert.ok(html.includes(`href="${localePath(locale, '/docs/web-pages')}"`), locale);
		assert.ok(html.includes('id="servers"'), locale);
		assert.ok(html.includes(SITE.blob + 'plugins/samples/servers/servers.calx'), locale);
		assert.ok(html.includes(`href="${localePath(locale, '/docs/network')}"`), locale);
		assert.ok(!html.includes('modded_showcase.calx'), locale);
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
