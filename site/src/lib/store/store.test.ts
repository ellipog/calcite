import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime';
import { hasLocalMatch } from 'next/dist/shared/lib/match-local-pattern';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { StoreProvider } from '@/components/store/context';
import { CreatorList, CreatorPage } from '@/components/store/creators';
import { listAt, StoreAccountActions, StoreTabs } from '@/components/store/header';
import { SaveButton } from '@/components/store/parts';
import { StoreImage } from '@/components/store/store-image';
import { Rich } from '@/components/store/rich';
import { ProjectPage } from '@/components/store/project';
import { projectMetadata } from '@/components/store/routes';
import { Shop } from '@/components/store/shop';
import { IssuedKey } from '@/components/store/studio/publishing';
import { StudioNav } from '@/components/store/studio/shell';
import { LOCALES } from '@/lib/i18n/config';
import { getStoreDict } from '@/lib/i18n/store';
import { STORE_EN } from '@/lib/i18n/store-en';
import { session } from '@/lib/store/admin';
import { catalogue, currentEvent, directory, featured, findProject, readEvent, readListings, readPublisher, readReleases, readShelves, type Get } from '@/lib/store/api';
import { bundleUrl, catalogueOf, projectOf, ymd, type Project } from '@/lib/store/catalogue';
import { avatarOf, creatorsOf, displayName, githubAvatar, publisherOf } from '@/lib/store/creators';
import { buildFor, listedCapabilities, loadedBadges, runsOn, weakestBadge, type Entry } from '@/lib/store/directory';
import { INDEX } from '@/lib/store/fixtures/index';
import { AS_OF, MEDIA_HOST, NEWEST, RELEASES, releasesOf, SHELVES } from '@/lib/store/fixtures/listings';
import { apiListingOf, eventOf, imageOf, listingOf, objectPosition, shelfOf } from '@/lib/store/listing';
import { hostOf, httpsUrl, imageSrc } from '@/lib/store/safe';
import { matches, rank, tagsOf, withEvent } from '@/lib/store/search';
import { dayRange, tagLabel } from '@/lib/store/format';
import nextConfig from '../../../next.config';

test('the image optimizer takes no page of this site, which could be behind the staging password', () => {
	const { images } = nextConfig('phase-production-server');
	assert.equal(hasLocalMatch(images?.localPatterns, '/plugins/sample/opengraph-image'), false);
});

test('lists owner-granted capabilities from the optional directory extension', () => {
	assert.deepEqual(listedCapabilities({ capabilities: ['events'] }), ['events']);
	assert.deepEqual(
		listedCapabilities({ capabilities: ['events'], owner_granted_capabilities: ['session_op', 'management_rpc'] }),
		['events', 'session_op', 'management_rpc'],
	);
});
const entry = (id: string, version: string, targets: Entry['targets']): Entry => ({
	...INDEX.releases[0].entry,
	approval: { decision: 'manually_approved', id, version, sha256: `${id}@${version}`.padEnd(64, '0'), size: 1 },
	targets,
});

test('session reads share in-flight work but do not cache the result', async () => {
	const real = globalThis.fetch;
	let calls = 0;
	globalThis.fetch = (async () => {
		calls++;
		return Response.json({}, { status: 401 });
	}) as typeof fetch;
	try {
		assert.deepEqual(await Promise.all([session(), session()]), [null, null]);
		assert.equal(calls, 1);
		assert.equal(await session(), null);
		assert.equal(calls, 2);
	} finally {
		globalThis.fetch = real;
	}
});

test('Store images size original off-host assets and only eagerly load priority images', () => {
	const image = { url: `${MEDIA_HOST}media/still.png`, alt: '', width: 1600, height: 900 };
	const render = (priority: boolean) => renderToStaticMarkup(createElement(StoreImage, { image, alt: 'Still', sizes: '120px', priority }));
	assert.match(render(false), /loading="lazy"[^>]*width="1600"[^>]*height="900"/);
	assert.match(render(false), /src="https:\/\/media\.example\.invalid\/media\/still\.png"/);
	assert.match(render(true), /<img [^>]*loading="eager"/);
	assert.match(render(true), /<img [^>]*fetchPriority="high"/i);
});

test('Store images skip the image optimizer when they are pixel art, and start with hard edges when stored scaled up', () => {
	const url = `https://calcite-media.aaen.studio/media/${'a'.repeat(64)}.png`;
	const render = (pixels?: number, sizes = '33vw') =>
		renderToStaticMarkup(createElement(StoreImage, { image: { url, alt: '', width: 512, height: 512, pixels }, alt: '', sizes, style: { objectPosition: '30% 30%' } }));
	assert.match(render(), /src="\/_next\/image\?/);
	assert.match(render(), /srcSet="/i);
	assert.doesNotMatch(render(), /image-rendering/);
	for (const pixels of [16, 512]) {
		assert.ok(render(pixels).includes(`src="${url}"`), render(pixels));
		assert.doesNotMatch(render(pixels), /_next\/image|srcSet/i);
	}
	assert.match(render(16), /object-position:30% 30%;[^"]*image-rendering:pixelated/);
	assert.doesNotMatch(render(512), /image-rendering/, 'art at its own size waits until its box is measured');
	assert.ok(render(256, '115px').includes(`src="${url}"`), 'a fixed box that a 3x screen shows it larger in');
	assert.match(render(512, '115px'), /src="\/_next\/image\?/, 'and one too small for that on any screen');
});

test('the project save control labels both states and exposes its pressed state', () => {
	const project = catalogueOf(NEWEST)[0];
	const store = { d: STORE_EN, asOf: ymd(AS_OF), categories: [], names: {} };
	for (const saved of [false, true]) {
		const html = renderToStaticMarkup(createElement(StoreProvider, store,
			createElement(SaveButton, { project, saved, onToggle: () => {}, text: true })));
		assert.match(html, new RegExp(`aria-pressed="${saved}"`));
		assert.match(html, saved ? />Saved<\/button>/ : />Save<\/button>/);
	}
});

test('bundle downloads use the selected published release digest on the official host', () => {
	const [release] = catalogueOf(NEWEST)[0].releases;
	for (const sha256 of ['a'.repeat(64), 'b'.repeat(64)]) {
		const selected = { ...release, entry: { ...release.entry, approval: { ...release.entry.approval, sha256 } } };
		assert.equal(bundleUrl(selected), `https://plugins.calcitemc.com/blobs/${sha256}.calcite`);
		assert.equal(bundleUrl({ ...selected, published: '' }), null);
	}
	assert.equal(bundleUrl({ ...release, entry: { ...release.entry, approval: { ...release.entry.approval, sha256: '../file' } } }), null);
});

test('a listing shows the weakest badge of any build', () => {
	assert.equal(weakestBadge(entry('a', '1.0.0', { 'plugin.wasm': 'WASM Sandboxed' })), 'WASM Sandboxed');
	assert.equal(weakestBadge(entry('a', '1.0.0', { 'plugin.wasm': 'WASM Sandboxed', 'linux-x64': 'Safe Native Calx' })), 'Safe Native Calx');
	assert.equal(weakestBadge(entry('a', '1.0.0', { 'linux-x64': 'Safe Native Calx', 'windows-x64': 'Trusted Native' })), 'Trusted Native');
});

test('WASM Sandboxed is available even on systems with a native build', () => {
	const both = entry('a', '1.0.0', { 'plugin.wasm': 'WASM Sandboxed', 'linux-x64': 'Trusted Native' });
	assert.equal(buildFor(both, 'linux-x64'), 'Trusted Native');
	assert.equal(buildFor(both, 'windows-x64'), 'WASM Sandboxed');
	assert.deepEqual(runsOn(both, 'Trusted Native'), ['linux-x64']);
	assert.deepEqual(runsOn(both, 'WASM Sandboxed'), ['plugin.wasm']);
	assert.deepEqual(loadedBadges(both), ['WASM Sandboxed', 'Trusted Native']);

	const wasmOnly = entry('a', '1.0.0', { 'plugin.wasm': 'WASM Sandboxed' });
	assert.deepEqual(runsOn(wasmOnly, 'WASM Sandboxed'), ['plugin.wasm']);
	assert.deepEqual(runsOn(entry('a', '1.0.0', { 'linux-x64': 'Safe Native Calx' }), 'WASM Sandboxed'), []);

	const everywhere = entry('a', '1.0.0', {
		'plugin.wasm': 'WASM Sandboxed',
		'linux-x64': 'Safe Native Calx',
		'linux-arm64': 'Safe Native Calx',
		'windows-x64': 'Safe Native Calx',
		'windows-arm64': 'Safe Native Calx',
		'macos-arm64': 'Safe Native Calx',
		'macos-x64': 'Trusted Native',
	});
	assert.deepEqual(loadedBadges(everywhere), ['WASM Sandboxed', 'Safe Native Calx', 'Trusted Native']);
	assert.deepEqual(runsOn(everywhere, 'WASM Sandboxed'), ['plugin.wasm']);

	const plugins = catalogueOf(NEWEST);
	const latest = plugins[0].releases[0];
	const project = { ...plugins[0], releases: [{ ...latest, entry: everywhere }, ...plugins[0].releases.slice(1)] };
	const none = new Set<string>();
	assert.ok(matches(project, { trust: 'WASM Sandboxed' }, none));
	assert.ok(matches(project, { trust: 'Trusted Native', target: 'macos-x64' }, none));
	assert.ok(matches(project, { trust: 'WASM Sandboxed', target: 'linux-x64' }, none));
	assert.ok(matches(project, { target: 'plugin.wasm' }, none), 'the WASM filter, with a native build on every platform');
	assert.ok(matches(project, { trust: 'WASM Sandboxed', target: 'plugin.wasm' }, none));
	const mixed = { ...project, releases: [{ ...latest, entry: both }] };
	assert.ok(matches(mixed, { trust: 'WASM Sandboxed', target: 'windows-x64' }, none));
	assert.ok(matches(mixed, { trust: 'WASM Sandboxed', target: 'linux-x64' }, none));
	assert.ok(matches(mixed, { trust: 'WASM Sandboxed', target: 'plugin.wasm' }, none));
	assert.ok(!matches({ ...project, releases: [{ ...latest, entry: entry('a', '1.0.0', { 'linux-x64': 'Safe Native Calx' }) }] }, { target: 'plugin.wasm' }, none));
});

test('only https addresses become links', () => {
	assert.equal(httpsUrl('https://example.invalid/x'), 'https://example.invalid/x');
	for (const bad of ['http://example.invalid', 'javascript:alert(1)', 'data:text/html,x', '/relative', '//example.invalid', 'https://user:pw@example.invalid', '', undefined]) {
		assert.equal(httpsUrl(bad), null, String(bad));
	}
	assert.equal(hostOf('https://example.invalid/a/b'), 'example.invalid');
});

test('descriptions render as text, never as HTML', () => {
	const html = renderToStaticMarkup(
		createElement(Rich, {
			markdown: [
				'<script>alert(1)</script> <img src=x onerror=alert(1)>',
				'',
				'[safe](https://example.invalid/a) [js](javascript:alert(1)) [plain](http://example.invalid)',
				'',
				'![remote](https://example.invalid/i.png)',
				'',
				'<!-- directive -->',
				'',
				'# Heading',
			].join('\n'),
		}),
	);
	assert.ok(!html.includes('<script'), html);
	assert.ok(!html.includes('<img'), html);
	assert.ok(html.includes('&lt;script&gt;'), html);
	assert.ok(html.includes('<a href="https://example.invalid/a" target="_blank" rel="noopener noreferrer nofollow">safe</a>'), html);
	assert.ok(!html.includes('javascript:'), html);
	assert.ok(!html.includes('href="http://'), html);
	assert.ok(!html.includes('<h1'), html);
	assert.ok(!html.includes('directive'), html);
});


/** A fake directory answering from the fixture, which records each path it is asked for. */
function fake(pageSize = 5) {
	const asked: string[] = [];
	const get: Get = async (path) => {
		asked.push(path);
		const url = new URL(path, 'https://directory.invalid/');
		if (url.pathname === '/featured') return { shelves: SHELVES };
		if (url.pathname === '/listings') {
			const after = url.searchParams.get('after');
			const from = after === null ? 0 : NEWEST.findIndex((l) => l.id === after) + 1;
			const page = NEWEST.slice(from, from + pageSize);
			return { as_of: AS_OF, listings: page, next: page.length === pageSize ? page[page.length - 1].id : null };
		}
		const id = url.pathname.slice('/listings/'.length);
		const releases = releasesOf(id);
		return releases.length ? { as_of: AS_OF, id, releases } : null;
	};
	return { get, asked };
}

test('reading the listings follows every page, and they are as of the signed index', async () => {
	const { get, asked } = fake();
	const { asOf, listings } = await readListings(get);
	assert.deepEqual(
		listings.map((l) => l.id),
		NEWEST.map((l) => l.id),
	);
	assert.equal(asOf, ymd(AS_OF));
	assert.equal(asked[0], '/listings');
	assert.equal(asked[1], `/listings?after=${NEWEST[4].id}`);
	assert.equal(asked.length, Math.ceil(NEWEST.length / 5) + (NEWEST.length % 5 ? 0 : 1));

	const looping: Get = async () => ({ as_of: null, listings: [NEWEST[0]], next: NEWEST[0].id });
	const once = await readListings(looping);
	assert.equal(once.listings.length, 2, 'a cursor that repeats ends the list');
	assert.equal(once.asOf, ymd(Date.now() / 1000), 'before the first index, today');
	await assert.rejects(readListings(async () => ({ error: 'unavailable' })));
});

test('each ID is one project, and a port knows it is one', async () => {
	const { projects } = await catalogue(fake().get);
	const ids = new Set(RELEASES.map((r) => r.id));
	assert.equal(projects.length, ids.size);
	for (const tab of ['plugins', 'ports']) assert.ok(projects.some((p) => p.tab === tab), tab);
	assert.ok(projects.every((p) => (p.tab === 'ports') === !!p.releases[0].entry.port));
	assert.deepEqual(catalogueOf([...NEWEST, ...NEWEST]), catalogueOf(NEWEST), 'an ID twice is still one project');
	const ferry = projects.find((p) => p.id === 'pillowferry');
	assert.ok(ferry);
	const newest = NEWEST.find((l) => l.id === 'pillowferry');
	assert.ok(newest);
	assert.equal(ferry.releases[0].published, ymd(newest.published[newest.entry.approval.version]));
});

test('project names escape hidden characters without changing the signed entry', () => {
	const name = '§aSample\u202E';
	const release = { ...NEWEST[0], entry: { ...NEWEST[0].entry, name }, translations: { ja: { name: '茶\u001B' } } };
	assert.equal(projectOf([release]).name, '\\u{A7}aSample\\u{202E}');
	assert.equal(projectOf([release], 'ja').name, '茶\\u{1B}');
	assert.equal(release.entry.name, name);
});

test('the visitor locale selects each field independently before display and search', async () => {
	const release = { ...NEWEST[0], description: '# Default', translations: { ja: { name: '茶畑', summary: '急須' }, es: { description: '# Español' } } };
	const get: Get = async (path) => path === '/listings' ? { listings: [release] } : { releases: [release] };
	const { projects } = await catalogue(get, 'ja');
	assert.equal(projects[0].name, '茶畑');
	assert.equal(rank(projects, '急須', 'auto', () => [])[0].id, release.id);
	const ja = await findProject(release.id, get, 'ja');
	assert.equal(ja?.listing.directory.summary, '急須');
	assert.equal(ja?.listing.description, '# Default');
	const es = await findProject(release.id, get, 'es');
	assert.equal(es?.name, release.entry.name);
	assert.equal(es?.listing.directory.summary, release.entry.summary);
	assert.equal(es?.listing.description, '# Español');
});

test('plugin metadata uses the visitor locale and falls back to the signed text', async () => {
	const release = { ...NEWEST[0], translations: { ja: { name: '茶畑', summary: '急須' } } };
	const base = process.env.CALCITE_DIRECTORY_URL;
	const fetch = globalThis.fetch;
	process.env.CALCITE_DIRECTORY_URL = 'https://directory.example.invalid';
	globalThis.fetch = (() => Promise.resolve(Response.json({ releases: [release] }))) as typeof fetch;
	try {
		const ja = await projectMetadata({ params: Promise.resolve({ locale: 'ja', id: release.id }) });
		assert.match((ja.title as { absolute: string }).absolute, /^茶畑/);
		assert.equal(ja.description, '急須');
		const es = await projectMetadata({ params: Promise.resolve({ locale: 'es', id: release.id }) });
		assert.ok((es.title as { absolute: string }).absolute.startsWith(release.entry.name));
		assert.equal(es.description, release.entry.summary);
	} finally {
		globalThis.fetch = fetch;
		if (base === undefined) delete process.env.CALCITE_DIRECTORY_URL;
		else process.env.CALCITE_DIRECTORY_URL = base;
	}
});

test('a project page has every release, newest first, with its date and notes', async () => {
	const { get } = fake();
	const p = await findProject('pillowferry', get);
	assert.ok(p);
	assert.deepEqual(
		p.releases.map((r) => r.version),
		['1.2.0', '1.1.0', '1.0.0'],
	);
	assert.ok(p.releases.every((r) => /^\d{4}-\d{2}-\d{2}$/.test(r.published) && r.notes === `Release ${r.version}.`));
	assert.ok(p.releases[0].published > p.releases[2].published);
	assert.equal(p.listing.license, 'MIT');
	assert.equal(p.listing.directory.source, 'https://example.invalid/pillowferry');
	assert.equal((await findProject('frostfolio', get))?.tab, 'ports');
	assert.equal(await findProject('nosuchplugin', get), undefined);

	const { get: counted, asked } = fake();
	for (const bad of ['../admin', 'Upper', '', 'a/b', `a${'b'.repeat(64)}`]) assert.equal(await readReleases(counted, bad), null, bad);
	assert.deepEqual(asked, [], 'an ID the directory cannot have is never asked for');
});

test('what the directory sends is checked before a page shows it', () => {
	const good = releasesOf('pillowferry')[0];
	const shown = listingOf(good);
	assert.equal(shown.directory.summary, good.entry.summary);
	assert.equal(shown.directory.category, 'utility');
	assert.deepEqual(shown.directory.tags, good.entry.tags);
	assert.ok(shown.icon?.url.startsWith(MEDIA_HOST) || !good.icon);

	const odd = (patch: Record<string, unknown>, entry: Record<string, unknown> = {}) => apiListingOf({ ...good, ...patch, entry: { ...good.entry, ...entry } });
	assert.equal(odd({ id: 'mothmail' }), null, 'an ID that is not the entry’s');
	assert.equal(odd({}, { summary: undefined }), null);
	assert.equal(odd({ publisher: { provider: 'github' } }), null);
	assert.equal(apiListingOf({ ...good, entry: 'text' }), null);
	assert.equal(apiListingOf(null), null);

	const cleaned = odd(
		{
			icon: { url: 'javascript:alert(1)', alt: '', width: 512, height: 512 },
			video: { url: 'javascript:alert(1)', alt: '', width: 1920, height: 1080 },
			gallery: [
				{ url: 'http://media.example.invalid/a.png', alt: '', width: 1, height: 1 },
				{ url: '//evil.invalid/b.png', alt: '', width: 1, height: 1 },
				{ url: 'https://media.example.invalid/c.png', alt: 'C', width: 0, height: 1 },
				{ url: 'https://media.example.invalid/d.png', alt: 'D', width: 1920, height: 1080 },
			],
			published: { '1.2.0': 'yesterday' },
		},
		{ category: 'teleport', links: { homepage: 'http://example.invalid', source: 'javascript:alert(1)', issues: 'https://example.invalid/i' }, tags: ['ok', 3] },
	);
	assert.ok(cleaned);
	assert.equal(cleaned.icon, null);
	assert.equal(cleaned.video, null);
	assert.deepEqual(
		cleaned.gallery.map((g) => g.alt),
		['D'],
	);
	assert.deepEqual(cleaned.published, {});
	const view = listingOf(cleaned);
	assert.equal(view.directory.category, 'other', 'a category this site does not know');
	assert.equal(view.directory.homepage, undefined);
	assert.equal(view.directory.source, undefined);
	assert.equal(view.directory.issues, 'https://example.invalid/i');
	assert.deepEqual(view.directory.tags, ['ok']);
	assert.equal(projectOf([cleaned]).releases[0].published, '', 'no date rather than a wrong one');

	const page = odd({
		description: 7,
		commands: ['/ferry', 'ferry', '/ferry', 3, `/${'x'.repeat(128)}`],
		trailer: 'javascript:alert(1)',
		downloads: -4,
		trend: 'up',
	});
	assert.ok(page);
	assert.equal(page.description, null);
	assert.deepEqual(page.commands, ['/ferry'], 'commands start with /, at most 128 characters, none twice');
	assert.equal(page.trailer, null, 'an https trailer only');
	assert.equal(page.downloads, 0);
	assert.equal(page.trend, 0);
	assert.equal(listingOf(good).video, undefined);
	const video = { url: 'https://media.example.invalid/t.webm', alt: '', width: 1920, height: 1080 };
	assert.deepEqual(listingOf(odd({ video }) ?? good).video, video);
	const described = listingOf(good);
	assert.ok(described.description?.startsWith('# '));
	assert.deepEqual(described.commands, ['/ferry', '/ferry list']);
	assert.equal(described.trailer, 'https://example.invalid/pillowferry/video');
	assert.equal(listingOf(NEWEST[0]).description, undefined);

	assert.equal(imageOf({ url: '/media/x.png', alt: 7, width: 2, height: 2 })?.alt, '');
	assert.equal(imageOf({ url: '/media/x.png', alt: '', width: 2, height: 2, focus: 30 })?.focus, 30);
	for (const bad of [101, -1, 50.5, '50', null]) assert.equal(imageOf({ url: '/media/x.png', alt: '', width: 2, height: 2, focus: bad })?.focus, undefined, String(bad));
	assert.equal(imageOf({ url: '/media/x.png', alt: '', width: 2, height: 2, pixels: 1 })?.pixels, 1);
	for (const none of [undefined, null, 0, -1, 1.5, '1']) assert.equal(imageOf({ url: '/media/x.png', alt: '', width: 2, height: 2, pixels: none })?.pixels, undefined, String(none));
	assert.equal(objectPosition(0), '0% 0%');
	assert.equal(objectPosition(), '50% 50%');
	assert.equal(imageSrc('/media/x.png'), '/media/x.png');
	for (const bad of ['//evil.invalid/x.png', '/\\evil', 'data:image/png;base64,AA', 'http://media.example.invalid/x.png', null]) assert.equal(imageSrc(bad), null, String(bad));
});

test('featured shelves come from the directory without malformed ones', async () => {
	const { get } = fake();
	assert.deepEqual(await readShelves(get), SHELVES);
	assert.deepEqual(await featured(get), SHELVES);
	assert.deepEqual(shelfOf({ ...SHELVES[0], title: { en: 'Picks' } })?.title, { en: 'Picks' }, 'one title is enough');
	assert.equal(shelfOf({ ...SHELVES[0], title: { ja: 'おすすめ' } }), null, 'a translation of no title');
	assert.deepEqual(shelfOf({ ...SHELVES[0], items: ['a', 1], ranked: 'yes' }), { ...SHELVES[0], items: ['a'], ranked: false });
	assert.deepEqual(await readShelves(async () => null), []);
});

const JAM = {
	title: { en: 'Winter Plugin Jam', zh: '冬季插件大赛', ja: '冬のプラグインジャム', es: 'Jam de plugins de invierno', pt: 'Jam de plugins de inverno' },
	starts: '2026-12-01',
	ends: '2026-12-14',
	art: 'https://media.example.invalid/ice.webp',
	entries: ['pillowferry'],
	placement: 'strip',
};

test('shelves and events keep the translations their titles have', () => {
	for (const title of [{ en: 'Jam' }, JAM.title, { ...JAM.title, nb: 'Vinterens pluginkonkurranse' }, { ...JAM.title, pl: 'Zimowy konkurs wtyczek' }]) {
		assert.deepEqual(shelfOf({ ...SHELVES[0], title })?.title, title);
		assert.deepEqual(eventOf({ ...JAM, title })?.title, title);
	}
	const invalid = { ...JAM.title, nb: 42, ru: 'Reader only' };
	assert.deepEqual(shelfOf({ ...SHELVES[0], title: invalid })?.title, JAM.title, 'a translation that is no text is left out');
	assert.deepEqual(eventOf({ ...JAM, title: invalid })?.title, JAM.title);
});

test('the event comes from the directory, from its first day to its last', async () => {
	const get: Get = async () => ({ shelves: [], event: JAM });
	assert.deepEqual(await readEvent(get), JAM);
	assert.equal((await currentEvent('2026-12-01', get))?.placement, 'strip');
	assert.ok(await currentEvent('2026-12-14', get));
	assert.equal(await currentEvent('2026-11-30', get), null);
	assert.equal(await currentEvent('2026-12-15', get), null);
	assert.equal(await readEvent(async () => ({ shelves: [], event: null })), null);
	assert.equal(await readEvent(null), null);
	assert.equal(eventOf({ ...JAM, placement: 'banner' }), null);
	assert.equal(eventOf({ ...JAM, ends: '2026-11-30' }), null);
	assert.equal(eventOf({ ...JAM, starts: '2026-13-01' }), null);
	assert.equal(eventOf({ ...JAM, art: 'http://media.example.invalid/x.webp' })?.art, null);
	assert.deepEqual(eventOf({ ...JAM, entries: ['a', 2] })?.entries, ['a']);
});

test('an event tags its entries with its title, so the tag filter finds them', () => {
	const plugins = catalogueOf(NEWEST);
	const tagged = withEvent(plugins, ['pillowferry'], 'Winter Plugin Jam');
	assert.deepEqual(
		tagged.filter((p) => matches(p, { tag: 'Winter Plugin Jam' }, new Set())).map((p) => p.id),
		['pillowferry'],
	);
	assert.ok(!plugins.some((p) => tagsOf(p).includes('Winter Plugin Jam')), 'the projects as given are unchanged');
});

test('event days read as one range', () => {
	assert.match(dayRange('en-US', '2026-12-01', '2026-12-14'), /^Dec 1\s\u2013\s14, 2026$/);
	assert.equal(dayRange('en-US', '2026-12-14', '2026-12-14'), 'Dec 14, 2026');
});

test('without a directory address the store is empty, and with one it reads /api/v1', async () => {
	assert.equal(directory(undefined), null);
	assert.equal(directory('  '), null);
	assert.deepEqual((await catalogue(null)).projects, []);
	assert.deepEqual(await featured(null), []);
	assert.equal(await findProject('pillowferry', null), undefined);

	const real = globalThis.fetch;
	const seen: string[] = [];
	let status = 200;
	globalThis.fetch = (async (url: string) => {
		seen.push(url);
		return new Response(JSON.stringify({ shelves: [] }), { status });
	}) as typeof fetch;
	try {
		const get = directory('https://directory.example.invalid/');
		assert.ok(get);
		assert.deepEqual(await get('/featured'), { shelves: [] });
		assert.deepEqual(seen, ['https://directory.example.invalid/api/v1/featured']);
		status = 404;
		assert.equal(await get('/listings/gone'), null);
		status = 503;
		await assert.rejects(get('/listings'), /HTTP 503/);
	} finally {
		globalThis.fetch = real;
	}
});

test('directory reads retry a transient failure without treating it as an empty catalogue', async () => {
	const real = globalThis.fetch;
	const get = directory('https://directory.example.invalid');
	assert.ok(get);
	const hits: RequestInit[] = [];
	const responses = [new Response(null, { status: 503 }), Response.json({ listings: [] })];
	globalThis.fetch = (async (_: string, init: RequestInit) => {
		hits.push(init);
		return responses.shift() ?? new Response(null, { status: 403 });
	}) as typeof fetch;
	try {
		assert.deepEqual(await get('/listings'), { listings: [] });
		assert.equal(hits.length, 2);
		assert.ok(hits.every((init) => init.signal instanceof AbortSignal));
		await assert.rejects(get('/listings'), /HTTP 403/);
		assert.equal(hits.length, 3, 'do not retry an authentication failure');
	} finally {
		globalThis.fetch = real;
	}
});

test('filters, search and order', () => {
	const all = catalogueOf(NEWEST);
	const [plugins, ports] = (['plugins', 'ports'] as const).map((tab) => all.filter((p) => p.tab === tab));
	const none = new Set<string>();
	const words = () => [];
	assert.ok(plugins.every((p) => matches(p, {}, none)));
	assert.deepEqual(
		plugins.filter((p) => matches(p, { saved: true }, new Set(['snailpress']))).map((p) => p.id),
		['snailpress'],
	);
	const wasm = plugins.filter((p) => matches(p, { trust: 'WASM Sandboxed' }, none));
	assert.ok(wasm.every((p) => Object.values(p.releases[0].entry.targets).includes('WASM Sandboxed')));
	assert.deepEqual(
		plugins.filter((p) => matches(p, { category: 'world' }, none)).map((p) => p.id),
		['snailpress', 'whalefall'],
	);
	assert.equal(rank(plugins, 'snailpress', 'auto', words)[0].id, 'snailpress');
	assert.equal(rank(ports, 'flakebinder', 'auto', words)[0].id, 'frostfolio', 'a port’s authors');
	assert.deepEqual(rank(plugins, 'zzzz-nothing', 'auto', words), []);
	const trending = rank(plugins, '', 'auto', words).map((p) => p.trend);
	assert.deepEqual(trending, [...trending].sort((a, b) => b - a), 'rising fastest first without a query');
	const popular = rank(plugins, '', 'popular', words).map((p) => p.downloads);
	assert.deepEqual(popular, [...popular].sort((a, b) => b - a), 'most downloaded first');
	assert.equal(plugins.find((p) => p.id === 'pillowferry')?.downloads, NEWEST.find((l) => l.id === 'pillowferry')?.downloads);
	const updated = rank(plugins, '', 'updated', words).map((p) => p.releases[0].published);
	assert.deepEqual(updated, [...updated].sort().reverse(), 'newest release first');
	assert.equal(tagLabel(STORE_EN, 'client:vanilla'), 'Vanilla client');
	assert.equal(tagLabel(STORE_EN, 'client:Fabric'), 'Fabric');
});

const RECORD = {
	publisher: { provider: 'github', account_id: '4242' },
	login: 'some-one',
	profile: { name: 'Thimble Tram', bio: 'Ferries', website: 'https://tram.example.invalid/', discord: 'https://discord.example.invalid/x', x: 'tram_x' },
};

test('a publisher record keeps only what the pages can show safely', () => {
	assert.deepEqual(publisherOf(RECORD), { account: RECORD.publisher, login: 'some-one', profile: RECORD.profile, verified: false });
	assert.equal(publisherOf({ ...RECORD, verified: true })?.verified, true);
	assert.equal(publisherOf({ ...RECORD, verified: 'yes' })?.verified, false);
	const bare = publisherOf({ ...RECORD, login: '-lead', profile: { name: ' ', bio: '', website: 'http://plain.invalid', discord: 'javascript:alert(1)', x: 'not a handle' } });
	assert.deepEqual(bare, { account: RECORD.publisher, profile: { name: '', bio: '' }, verified: false });
	for (const account_id of ['0042', '', 'x', '1'.repeat(21)]) assert.equal(publisherOf({ ...RECORD, publisher: { provider: 'github', account_id } }), null, account_id);
	assert.equal(publisherOf({ ...RECORD, publisher: { provider: 'gitlab', account_id: '4242' } }), null);
	assert.equal(displayName(STORE_EN, bare), 'Creator');
	assert.equal(displayName(STORE_EN, bare && { ...bare, login: 'some-one' }), 'some-one');
	assert.equal(displayName(STORE_EN, publisherOf(RECORD)), 'Thimble Tram');
});

test('a publisher page is read by account, and only that account', async () => {
	const asked: string[] = [];
	const get: Get = async (path) => {
		asked.push(path);
		return path === '/publishers/github/4242' ? RECORD : null;
	};
	assert.equal((await readPublisher(get, RECORD.publisher))?.login, 'some-one');
	assert.equal(await readPublisher(get, { provider: 'github', account_id: '7' }), null);
	assert.equal(await readPublisher(get, { provider: 'github', account_id: '../admin' }), null);
	assert.equal(await readPublisher(get, { provider: 'gitlab', account_id: '7' }), null);
	assert.deepEqual(asked, ['/publishers/github/4242', '/publishers/github/7']);
	assert.equal(await readPublisher(async () => RECORD, { provider: 'github', account_id: '7' }), null, 'a record for another account');
});

test('creators group the catalogue by publisher, most downloaded first', () => {
	const all = catalogueOf(NEWEST);
	const creators = creatorsOf(all);
	assert.equal(
		creators.reduce((n, c) => n + c.projects.length, 0),
		all.length,
	);
	for (const c of creators) {
		assert.ok(c.projects.every((p) => p.listing.publisher.account_id === c.account.account_id));
		assert.equal(
			c.downloads,
			c.projects.reduce((n, p) => n + p.downloads, 0),
		);
	}
	assert.ok(creators.every((c, i) => i === 0 || creators[i - 1].downloads >= c.downloads));
	const a = avatarOf(RECORD.publisher);
	assert.deepEqual(avatarOf(RECORD.publisher), a);
	assert.ok(a.every(([x, y]) => x >= 1 && x <= 3 && y >= 1 && y <= 5));
	assert.notDeepEqual(avatarOf({ provider: 'github', account_id: '4243' }), a);
});

test('GitHub avatars use the verified account ID on a fixed host', () => {
	assert.equal(githubAvatar({ provider: 'github', account_id: '4242' }), 'https://avatars.githubusercontent.com/u/4242?s=192&v=4');
	assert.equal(githubAvatar({ provider: 'github', account_id: '4242/other' }), null);
	assert.equal(githubAvatar({ provider: 'other', account_id: '4242' }), null);
});

test('a newly issued creator key starts masked with reveal and copy controls', () => {
	const store = { d: STORE_EN, asOf: ymd(AS_OF), categories: [], names: {} };
	const token = 'synthetic-key-value';
	const html = renderToStaticMarkup(createElement(StoreProvider, store, createElement(IssuedKey, { value: token })));
	assert.ok(!html.includes(token));
	assert.match(html, /value="••••••••••••••••"/);
	assert.match(html, />Reveal<\/button>/);
	assert.match(html, />Copy<\/button>/);
});

test('the store has tabs for plugins, creators and forums, without counts', () => {
	const store = { d: STORE_EN, asOf: ymd(AS_OF), categories: [], names: {}, forumMode: 'on' as const };
	const render = (content: React.ReactNode) => renderToStaticMarkup(createElement(StoreProvider, store, content));
	for (const [tab, active] of [['plugins', '/plugins'], ['creators', '/plugins/creators'], ['forums', '/forums']] as const) {
		const nav = render(createElement(StoreTabs, { current: tab }));
		assert.match(nav, /^<nav class="tabs"/);
		assert.match(nav, new RegExp(`<a(?=[^>]*aria-current="page")(?=[^>]*href="${active}")[^>]*>`));
		assert.equal(nav.match(/aria-current/g)?.length, 1);
		assert.match(nav, />Plugins <\/a>.*>Creators <\/a>.*>Forums <\/a>/);
		assert.doesNotMatch(nav, /Mod ports/i);
		assert.doesNotMatch(nav, /<small|target="_blank"/);
		// a page inside a list marks the list, not itself
		assert.match(render(createElement(StoreTabs, { current: tab, inside: true })), new RegExp(`<a(?=[^>]*aria-current="true")(?=[^>]*href="${active}")[^>]*>`));
	}
	// The bar over the page has the tabs, so the lists have none of their own.
	assert.doesNotMatch(render(createElement(CreatorList, { creators: [] })), /<nav class="tabs"/);
	const catalogued = catalogueOf(NEWEST);
	for (const tab of ['plugins', 'ports'] as const) {
		const html = render(createElement(Shop, { tab, projects: catalogued, shelves: [], event: null }));
		assert.doesNotMatch(html, /<nav class="tabs"/);
		const tools = html.match(/<div class="tools">.*?<div class="layouts"/)?.[0] ?? '';
		assert.match(tools, /<h2>Browse<\/h2>/);
		assert.match(tools, /class="toggle saved-filter"/);
		assert.doesNotMatch(tools.replace(/<[^>]*>/g, ' '), /\d/);
		// the Filters button comes before the filters it opens
		assert.ok(html.indexOf('class="toggle filters"') < html.indexOf('id="store-filters"'), html);
	}
});

test('the browse page has every project, and the type filter narrows it to plugins or mod ports', () => {
	const projects = catalogueOf(NEWEST);
	const store = { d: STORE_EN, asOf: ymd(AS_OF), categories: [], names: {} };
	const event = eventOf({ ...JAM, starts: '2026-12-01', ends: '2026-12-31' });
	const render = (tab: 'plugins' | 'ports', shown = event, shelves = SHELVES) => renderToStaticMarkup(createElement(StoreProvider, store, createElement(Shop, { tab, projects, shelves, event: shown })));
	const cards = (html: string) => html.match(/<article class="product">.*?<\/article>/g) ?? [];
	const ports = projects.filter((p) => p.tab === 'ports');

	const all = render('plugins');
	assert.equal(cards(all).length, projects.length);
	assert.equal(cards(all).filter((c) => c.includes('<span class="port-tag">Mod port</span>')).length, ports.length);
	for (const p of projects) assert.ok(all.includes(`href="/plugins/${p.id}"`), p.id);
	assert.match(all, new RegExp(`<legend>Type</legend> <button type="button" aria-pressed="false"><span>Plugins</span> <span class="n">${projects.length - ports.length}</span> </button><button type="button" aria-pressed="false"><span>Mod ports</span> <span class="n">${ports.length}</span>`));
	assert.ok(all.includes('class="campaign strip"') && !all.includes('class="chip"'));

	const only = render('ports');
	assert.equal(cards(only).length, ports.length);
	assert.match(only, /<h1 class="sr-only">Mod ports<\/h1>/);
	assert.match(only, /aria-pressed="true"><span>Mod ports<\/span>/);
	assert.match(only, /class="chip" aria-label="Remove Type: Mod ports"/);
	assert.ok(only.includes(`Search ${ports.length} mod ports`));
	assert.ok(only.includes('id="featured"') && !only.includes('class="campaign'), 'the shelves with mod ports, without an event of plugins only');
	assert.ok(render('ports', { ...event!, entries: [ports[0].id] }).includes('class="campaign'), 'and with one that has a mod port');
	// A shelf shows while it has something of the type.
	const shelves = (html: string) => html.match(/<div class="shelves">.*?<\/div>/)?.[0].match(/<button/g)?.length;
	const isPort = (id: string) => ports.some((p) => p.id === id);
	assert.equal(shelves(all), SHELVES.length);
	assert.ok(SHELVES.some((s) => s.items.some(isPort) && !s.items.every(isPort)), 'a shelf with both');
	assert.equal(shelves(only), SHELVES.filter((s) => s.items.some(isPort)).length);
	const pluginsOnly = { ...SHELVES[0], items: SHELVES.flatMap((s) => s.items).filter((id) => !isPort(id)) };
	assert.ok(!render('ports', null, [pluginsOnly]).includes('id="featured"'), 'none of plugins only');
	assert.deepEqual(projects.filter((p) => matches(p, { type: 'plugins' }, new Set())), projects.filter((p) => p.tab === 'plugins'));
});

test("a port's page has its tag, the original mod and who made it, in every language", () => {
	const port = catalogueOf(NEWEST).find((p) => p.id === 'frostfolio')!;
	const { upstream, authors } = port.releases[0].entry.port!;
	for (const locale of LOCALES) {
		const d = getStoreDict(locale);
		const html = renderToStaticMarkup(createElement(StoreProvider, { d, categories: [] }, createElement(AppRouterContext.Provider, { value: {} as never }, createElement(ProjectPage, { project: port, publisher: null, description: null }))));
		const head = html.match(/<header.*?<\/header>/)?.[0] ?? '';
		assert.match(head, new RegExp(`<a class="port-tag" href="/plugins/ports">${d.port.tag}</a>`), locale);
		assert.ok(head.includes(upstream) && head.includes(authors.join(', ')), locale);
		assert.ok(!head.includes('{'), locale);
	}
});

test('the store distinguishes capabilities that always need the owner’s approval from per-player visibility', () => {
	const project = catalogueOf(NEWEST)[0];
	const first = project.releases[0];
	const recovery = ['recovery_read', 'recovery_history', 'recovery_write', 'recovery_compensate'] as const;
	first.entry = { ...first.entry, capabilities: [], owner_granted_capabilities: ['ore_settings', 'pause_hold', ...recovery, 'visibility_control', 'broadcast_filter'] };
	for (const locale of LOCALES) {
		const d = getStoreDict(locale);
		const html = renderToStaticMarkup(createElement(StoreProvider, { d, categories: [] }, createElement(AppRouterContext.Provider, { value: {} as never }, createElement(ProjectPage, { project, publisher: null, description: null }))));
		assert.ok(html.includes(`${d.capabilities.ore_settings}<small> ${d.page.alwaysGrant}</small>`), locale);
		assert.ok(html.includes(`${d.capabilities.pause_hold}<small> ${d.page.alwaysGrant}</small>`), locale);
		for (const c of recovery) {
			assert.ok(html.includes(`${d.capabilities[c]}<small> ${d.page.alwaysGrant}</small>`), locale + c);
		}
		assert.ok(html.includes(`${d.capabilities.visibility_control}<small> ${d.page.ownerGrant}</small>`), locale);
		assert.ok(html.includes(`${d.capabilities.broadcast_filter}<small> ${d.page.ownerGrant}</small>`), locale);
	}
});

test('a store page marks the list it is, or the one it belongs to', () => {
	const at = (path: string) => {
		const { current, inside } = listAt(path);
		return [current, inside];
	};
	assert.deepEqual(at('/plugins'), ['plugins', false]);
	assert.deepEqual(at('/plugins/teacup'), ['plugins', true]);
	assert.deepEqual(at('/plugins/ports'), ['plugins', false]);
	assert.deepEqual(at('/plugins/creators'), ['creators', false]);
	assert.deepEqual(at('/plugins/creators/github/4242'), ['creators', true]);
	assert.deepEqual(at('/forums'), ['forums', false]);
	assert.deepEqual(at('/forums/42'), ['forums', true]);
	assert.deepEqual(at('/forums-extra'), [undefined, false]);
	assert.deepEqual(at('/plugins/forums'), ['plugins', true]);
	assert.deepEqual(at('/plugins/studio'), [undefined, false]);
	assert.deepEqual(at('/plugins/studio/new'), [undefined, false]);
	assert.deepEqual(at('/plugins/admin'), [undefined, false]);
	assert.deepEqual(at('/plugins/admin/webhooks'), [undefined, false]);
	// a plugin whose ID only starts like a store page's name is still a plugin
	assert.deepEqual(at('/plugins/studio-lights'), ['plugins', true]);
	assert.deepEqual(at('/plugins/portstone'), ['plugins', true]);
});

test('the Store account menu and Studio link to Admin only for an admin session', () => {
	const store = { d: STORE_EN, asOf: ymd(AS_OF), categories: [], names: {} };
	for (const admin of [false, true]) {
		const current = { account: { provider: 'github' as const, account_id: '4242' }, admin, form_token: '', expires: 0 };
		const account = renderToStaticMarkup(createElement(StoreProvider, store, createElement(StoreAccountActions, { current })));
		const studio = renderToStaticMarkup(createElement(StoreProvider, store, createElement(StudioNav, { current: '/plugins/studio', admin })));
		assert.ok(account.includes('href="/plugins/studio"'));
		assert.equal(account.includes('<details'), admin);
		for (const html of [account, studio]) assert.equal(html.includes('href="/plugins/admin"'), admin);
	}
});

test('a creator page shows the profile as text, with tabs only when there are both kinds', () => {
	const all = catalogueOf(NEWEST);
	const [plugins, ports] = (['plugins', 'ports'] as const).map((tab) => all.filter((p) => p.tab === tab));
	const render = (projects: Project[], record: unknown) => {
		const publisher = publisherOf(record);
		assert.ok(publisher);
		const store = { d: STORE_EN, asOf: ymd(AS_OF), categories: [], names: {} };
		return renderToStaticMarkup(createElement(StoreProvider, store, createElement(CreatorPage, { publisher, projects })));
	};
	const html = render([plugins[0], ports[0]], { ...RECORD, profile: { ...RECORD.profile, bio: '<script>alert(1)</script>' } });
	assert.ok(html.includes('<h1>Thimble Tram</h1>'), html);
	assert.ok(html.includes('@some-one'), html);
	assert.ok(html.includes('href="https://x.com/tram_x"'), html);
	assert.ok(html.includes('&lt;script&gt;') && !html.includes('<script>'), html);
	assert.ok(html.includes('aria-pressed="true"'), 'tabs for plugins and ports');
	const one = render([plugins[0]], { ...RECORD, profile: { name: '', bio: '' } });
	assert.ok(one.includes('<h1>some-one</h1>') && !one.includes('@some-one') && !one.includes('class="tabs"'), one);
	assert.match(one, /class="creator-profile".*class="project-nav".*class="creator-header".*class="portfolio"/);
	assert.match(one, /src="https:\/\/avatars\.githubusercontent\.com\/u\//);
	const empty = render([], RECORD);
	assert.match(empty, /0 downloads/);
	assert.match(empty, /No published plugins yet/);
	assert.doesNotMatch(empty, /class="portfolio"/);
	assert.doesNotMatch(empty, /class="verified"/);
	const verified = render([], { ...RECORD, verified: true });
	assert.match(verified, /<h1>Thimble Tram <svg class="verified" role="img"[^>]*><title>Verified<\/title>.*<\/h1>/);
	assert.equal(verified.match(/Verified/g)?.length, 1, 'said once');
	assert.doesNotMatch(verified, /Remove verification|>Verify</, 'no admin button before the session says admin');
});

test('the creators list marks who is verified, in every language', () => {
	const all = catalogueOf(NEWEST);
	const creators = creatorsOf(all);
	assert.ok(creators.length > 1);
	for (const locale of LOCALES) {
		const d = getStoreDict(locale);
		const store = { d, asOf: ymd(AS_OF), categories: [], names: {} };
		const listed = creators.map((c, i) => ({ ...c, publisher: publisherOf({ ...RECORD, publisher: c.account, verified: i === 1 }) }));
		const html = renderToStaticMarkup(createElement(StoreProvider, store, createElement(CreatorList, { creators: listed })));
		const names = html.split('<h2>').slice(1);
		assert.equal(names.length, creators.length);
		names.forEach((name, i) => assert.equal(name.includes(`<title>${d.creators.verified}</title>`), i === 1, `${locale} ${i}`));
	}
});
