import assert from 'node:assert/strict';
import { test } from 'node:test';
import sitemap from '@/app/sitemap';
import { LOCALES } from '@/lib/i18n/config';
import { STORE_EN } from '@/lib/i18n/store-en';
import { getStoreDict } from '@/lib/i18n/store';
import { bitsToPNG, rowsOf } from '@/lib/png';
import { catalogueOf, projectOf } from '@/lib/store/catalogue';
import { publisherOf } from '@/lib/store/creators';
import { NEWEST, releasesOf } from '@/lib/store/fixtures/listings';
import { collectionLd, creatorLd, projectLd } from '@/lib/store/ld';
import { avatarData, iconData, projectImage, shotData } from '@/lib/store/og';
import { indexed, PRIVATE, STORE_INDEXED, storePages, storeRobots } from '@/lib/store/seo';

const RECORD = {
	publisher: { provider: 'github', account_id: '4242' },
	login: 'some-one',
	profile: { name: 'Thimble Tram', bio: 'Ferries', website: 'https://tram.example.invalid/', x: 'tram_x' },
};

test('the Store is indexed only when STORE_INDEXABLE=1, and Studio and admin never are', () => {
	assert.equal(indexed('1'), true);
	for (const v of ['0', '', 'false', undefined]) assert.equal(indexed(v), false, String(v));
	assert.equal(STORE_INDEXED, process.env.STORE_INDEXABLE === '1');
	assert.deepEqual(storeRobots(false), { index: false, follow: false });
	assert.deepEqual(storeRobots(true), { index: true, follow: true });
	assert.deepEqual(storeRobots(), STORE_INDEXED ? storeRobots(true) : storeRobots(false));
	assert.deepEqual(PRIVATE, { index: false, follow: false });
});

test('the sitemap lists every Store page, and leaves the Store out while it is noindex', async (t) => {
	t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 503 }));
	const projects = catalogueOf(NEWEST);
	const pages = storePages(projects, 'on');
	const paths = pages.map(([p]) => p);
	assert.deepEqual(paths.slice(0, 2), ['/plugins', '/plugins/ports']);
	for (const p of projects) assert.ok(paths.includes(`/plugins/${p.id}`), p.id);
	assert.ok(!paths.some((p) => p.startsWith('/plugins/ports/')));
	assert.ok(paths.includes('/plugins/creators'));
	assert.ok(paths.some((p) => /^\/plugins\/creators\/github\/[1-9][0-9]*$/.test(p)));
	assert.equal(new Set(paths).size, paths.length);
	for (const [, at] of pages) if (at) assert.match(at, /^\d{4}-\d{2}-\d{2}$/);
	assert.ok(paths.includes('/forums'));
	assert.deepEqual(storePages(projects, 'read_only'), pages);
	assert.deepEqual(storePages(projects, 'off'), pages.filter(([path]) => path !== '/forums'));
	assert.deepEqual(storePages([]), [['/plugins', undefined], ['/plugins/ports', undefined], ['/plugins/creators', undefined]]);

	const urls = (await sitemap()).map((e) => e.url);
	assert.ok(!urls.some((u) => u.endsWith('/forums')));
	assert.equal(urls.some((u) => /^https:\/\/calcitemc\.com(?:\/[a-z]{2})?\/plugins(?:\/|$)/.test(u)), STORE_INDEXED);
	assert.ok(urls.includes('https://calcitemc.com/docs/plugins'));
	assert.ok(urls.includes('https://calcitemc.com') && urls.includes('https://calcitemc.com/zh') && urls.includes('https://calcitemc.com/pt/download'));
	for (const e of await sitemap()) {
		const languages: Record<string, unknown> = e.alternates?.languages ?? {};
		assert.equal(Object.keys(languages).length, LOCALES.length + 1, e.url);
		assert.equal(languages['x-default'], languages.en, e.url);
	}
});

test('the sitemap lists public forums in every language only when the Store is indexed', async (t) => {
	const base = process.env.CALCITE_DIRECTORY_URL;
	process.env.CALCITE_DIRECTORY_URL = 'https://directory.example.invalid';
	let mode = 'read_only';
	let reads = 0;
	t.mock.method(globalThis, 'fetch', async (url: string) => {
		if (String(url) !== 'https://directory.example.invalid/api/v1/forum/status') return new Response(null, { status: 404 });
		reads++;
		return Response.json({ mode });
	});
	try {
		const forums = async () => (await sitemap()).filter((e) => e.url.endsWith('/forums'));
		assert.equal((await forums()).length, STORE_INDEXED ? LOCALES.length : 0);
		mode = 'off';
		assert.equal((await forums()).length, 0);
		assert.equal(reads, STORE_INDEXED ? 2 : 0);
	} finally {
		if (base === undefined) delete process.env.CALCITE_DIRECTORY_URL;
		else process.env.CALCITE_DIRECTORY_URL = base;
	}
});

test('a plugin is a free SoftwareApplication at its canonical, localized address', () => {
	const p = catalogueOf(NEWEST, 'es')[0];
	const publisher = publisherOf({ ...RECORD, publisher: p.listing.publisher });
	const ld = projectLd(getStoreDict('es'), 'es', p, publisher);
	assert.equal(ld['@type'], 'SoftwareApplication');
	assert.equal(ld['@id'], `https://calcitemc.com/plugins/${p.id}#software`);
	assert.equal(ld.url, `https://calcitemc.com/es/plugins/${p.id}`);
	assert.equal(ld.name, p.name);
	assert.equal(ld.description, p.listing.directory.summary);
	assert.equal(ld.inLanguage, 'es');
	assert.equal(ld.applicationCategory, 'GameApplication');
	assert.equal(ld.softwareVersion, p.releases[0].version);
	assert.deepEqual(ld.offers, { '@type': 'Offer', price: '0', priceCurrency: 'USD' });
	const author = ld.author as Record<string, unknown>;
	assert.equal(author.name, 'Thimble Tram');
	assert.equal(author.alternateName, '@some-one');
	assert.deepEqual(author.sameAs, ['https://github.com/some-one', 'https://tram.example.invalid/', 'https://x.com/tram_x']);

	const anonymous = projectLd(STORE_EN, 'en', p, null);
	assert.equal((anonymous.author as Record<string, unknown>).name, 'Creator');
	assert.ok(!JSON.stringify(anonymous).includes(`"name":"${p.listing.publisher.account_id}"`));
	const licensed = projectLd(STORE_EN, 'en', { ...p, listing: { ...p.listing, license: 'MIT' } }, null);
	assert.equal(licensed.license, 'https://spdx.org/licenses/MIT.html');
	assert.equal(projectLd(STORE_EN, 'en', { ...p, listing: { ...p.listing, license: 'MIT OR Apache-2.0' } }, null).license, undefined);
});

test("a creator's page is a ProfilePage about them, with their projects", () => {
	const plugins = catalogueOf(NEWEST);
	const publisher = publisherOf(RECORD)!;
	const ld = creatorLd(STORE_EN, 'ja', publisher, plugins.slice(0, 2));
	assert.equal(ld['@type'], 'ProfilePage');
	assert.equal(ld.url, 'https://calcitemc.com/ja/plugins/creators/github/4242');
	const who = ld.mainEntity as Record<string, unknown>;
	assert.equal(who['@type'], 'Person');
	assert.equal(who.name, 'Thimble Tram');
	assert.equal(who.description, 'Ferries');
	assert.deepEqual(ld.hasPart, plugins.slice(0, 2).map((p) => ({ '@id': `https://calcitemc.com/plugins/${p.id}#software` })));
	assert.equal(creatorLd(STORE_EN, 'en', publisher, []).hasPart, undefined);
});

test('a browse page lists its items in order', () => {
	const ld = collectionLd('zh', 'Plugin store', '/plugins', [
		['A', '/plugins/a'],
		[undefined, '/plugins/creators/github/1'],
	]);
	assert.equal(ld.url, 'https://calcitemc.com/zh/plugins');
	assert.deepEqual((ld.mainEntity as Record<string, unknown>).itemListElement, [
		{ '@type': 'ListItem', position: 1, url: 'https://calcitemc.com/zh/plugins/a', name: 'A' },
		{ '@type': 'ListItem', position: 2, url: 'https://calcitemc.com/zh/plugins/creators/github/1' },
	]);
});

test('a card draws an icon only when it is an https PNG or JPEG of at most 2 MiB', async () => {
	const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);
	const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1]);
	const seen: string[] = [];
	const serve =
		(body: BodyInit, init: ResponseInit = {}): typeof fetch =>
		async (input) => {
			seen.push(String(input));
			return new Response(body, init);
		};
	assert.equal(await iconData('https://media.example.invalid/i.png', serve(PNG)), `data:image/png;base64,${Buffer.from(PNG).toString('base64')}`);
	assert.match((await iconData('https://media.example.invalid/i.jpg', serve(JPEG))) ?? '', /^data:image\/jpeg;base64,/);
	assert.equal(await iconData('https://media.example.invalid/i.svg', serve('<svg/>')), null);
	assert.equal(await iconData('https://media.example.invalid/i.png', serve(PNG, { status: 404 })), null);
	assert.equal(await iconData('https://media.example.invalid/i.png', serve(PNG, { headers: { 'content-length': String(3 * 1024 * 1024) } })), null);
	assert.equal(await iconData('https://media.example.invalid/i.png', serve(new Uint8Array([...PNG, ...new Uint8Array(2 * 1024 * 1024)]))), null);
	assert.equal(
		await iconData('https://media.example.invalid/i.png', async () => {
			throw new Error('offline');
		}),
		null,
	);
	const before = seen.length;
	assert.equal(await iconData('http://media.example.invalid/i.png', serve(PNG)), null);
	assert.equal(await iconData(undefined, serve(PNG)), null);
	assert.equal(seen.length, before, 'no request for an icon that is not https');
});

test('an image of no stated size is read no further than its limit', async () => {
	const part = new Uint8Array(256 * 1024);
	part.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
	for (const headers of [{}, { 'content-length': '11' }] as Record<string, string>[]) {
		let sent = 0;
		let stopped = false;
		const endless = new ReadableStream<Uint8Array>({
			pull(c) {
				sent++;
				c.enqueue(part);
			},
			cancel() {
				stopped = true;
			},
		});
		assert.equal(await iconData('https://media.example.invalid/i.png', async () => new Response(endless, { headers })), null);
		assert.ok(stopped, 'the rest is refused');
		assert.ok(sent <= 11, `${sent} parts of 256 KiB for a limit of 2 MiB`);
	}
});

/** A picture whose first third along its long side has ink on one side, its middle third in the
 *  middle and its last third on the other side, so a crop shows where it was taken. */
const steps = (cols: number, rows: number, k: number) => {
	const along = Math.max(cols, rows), across = Math.min(cols, rows);
	const third = (n: number, of: number) => Math.min(2, Math.floor((3 * n) / of));
	const bits = Array.from({ length: cols * rows }, (_, i) => {
		const x = i % cols, y = Math.floor(i / cols);
		return third(rows > cols ? y : x, along) === third(rows > cols ? x : y, across) ? 1 : 0;
	});
	return bitsToPNG(bits, cols, rows, k, '#1F3FD0', '#F8F8F5');
};
/** Such steps as the directory encodes a JPEG gallery image, 72 by 128 pixels. */
const STEPS_JPEG = Buffer.from(
	'/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAMCAgMCAgMDAwMEAwMEBQgFBQQEBQoHBwYIDAoMDAsKCwsNDhIQDQ4RDgsLEBYQERMUFRUVDA8XGBYUGBIUFRT/2wBDAQMEBAUEBQkFBQkUDQsNFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBT/wAARCACAAEgDASIAAhEBAxEB/8QAFgABAQEAAAAAAAAAAAAAAAAAAAkI/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/EABgBAQEBAQEAAAAAAAAAAAAAAAAHBggF/8QAOREBAAABAxEDDQAAAAAAAAAAABESFWMEBQcTF0NEYWSBgqGiwcLh4gEGQRQWISIjMTU3QlFikZL/2gAMAwEAAhEDEQA/AMyAO0E0F20JF20Usk4Jp8DTVmvmbeAIq0oAAACEgDtVNBdtCRdtFLJOCafA01Zr5m3gCKtKAAAAhILti1XSck2+hmpmpNXNCRdsQkPmFQWjTlS/4hCRjjHwh6Xwj8pWaEP3912xCQLm2V7HWTzR6+S7YCKtKAAAAISLtoSLVY2wvQ42arze8+4AWtmV2wHFSlgAAACEi7aEi1WNsL0ONmq83vPuAFrZldsBxUpYAAAAhIu2Nr3b7yeb1u9jbLZJ+qTCTHF2xjF5lW1F5ZJ9aEI+EffDGhILtja3Sck2+h5szUmrmCEgXNsr2Osnmj18l2xCQLm2V7HWTzR6+S7YCKtKAAAAhIA7VTQABdsBxUpYAAACEgDtVNAAH//Z',
	'base64',
);
const CROPS = { url: 'https://media.example.invalid/shot.png', alt: '', width: 1080, height: 1920 };
const ICON = { url: 'https://media.example.invalid/icon.png', alt: '', width: 16, height: 16 };

/** The preview of a plugin with this gallery, whose images are all `shot` and its icon `icon`. */
async function preview(gallery: (typeof CROPS & { focus?: number })[], shot: Uint8Array, icon: Uint8Array) {
	const p = projectOf(releasesOf('pillowferry'));
	const r = await projectImage({ ...p, listing: { ...p.listing, icon: ICON, gallery } }, async (input) => new Response(new Uint8Array(String(input) === ICON.url ? icon : shot)));
	assert.equal(r.headers.get('content-type'), 'image/png');
	assert.equal(r.headers.get('cache-control'), 'public, max-age=600');
	const png = Buffer.from(await r.arrayBuffer());
	assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200, 630]);
	return png;
}

/** The third of the card with ink in it: along each of three rows for a tall image, down each of
 *  three columns for a wide one. Mixed ones fail. */
function inked(png: Buffer, tall: boolean): number {
	const rows = rowsOf(png);
	const ink = (x: number, y: number) => rows[y][4 * x] < 128;
	const xs = [200, 600, 1000], ys = [105, 315, 525];
	const at = (tall ? [20, 315, 610] : [20, 600, 1180]).map((n) => (tall ? xs.map((x) => ink(x, n)) : ys.map((y) => ink(n, y))));
	for (const a of at) assert.deepEqual(a, at[0]);
	assert.equal(at[0].filter(Boolean).length, 1);
	return at[0].indexOf(true);
}

test("a preview's crop is the part of the image the banner shows, in PNG and JPEG", async () => {
	const icon = steps(2, 2, 8);
	for (const [name, image, tall] of [
		['a tall PNG', steps(9, 18, 60), true],
		['a tall JPEG', STEPS_JPEG, true],
		['a wide PNG', steps(54, 9, 40), false],
	] as const) {
		const shown = await Promise.all([0, undefined, 100].map((focus) => preview([{ ...CROPS, focus }], image, icon)));
		assert.deepEqual(shown.map((png) => inked(png, tall)), [0, 1, 2], name);
	}
});

/** Images that start as one but can't be drawn: a PNG's first bytes, half a PNG and a cut JPEG. */
const BROKEN = [steps(9, 18, 60).subarray(0, 8), steps(9, 18, 60).subarray(0, steps(9, 18, 60).length >> 1), STEPS_JPEG.subarray(0, 40)];

test('an image that starts as one but cannot be drawn leaves the card', async () => {
	const icon = steps(2, 2, 8);
	const card = await preview([], new Uint8Array(), icon);
	for (const b of BROKEN) assert.ok((await preview([CROPS], b, icon)).equals(card), `an image of ${b.length} bytes`);
});

test('an icon that starts as one but cannot be drawn leaves the crystal', async () => {
	const none = new Uint8Array();
	const bare = await preview([], none, none);
	assert.ok(!(await preview([], none, steps(2, 2, 8))).equals(bare), 'an icon that can be drawn is');
	for (const b of BROKEN) assert.ok((await preview([], none, b)).equals(bare), `an icon of ${b.length} bytes`);
});

test("a plugin's preview is its first gallery image, cropped as its banner, and the card with its icon without one", async () => {
	const p = projectOf(releasesOf('pillowferry'));
	const shot = CROPS;
	const icon = ICON;
	const tall = steps(9, 18, 60);
	const square = bitsToPNG([1, 0, 0, 1], 2, 2, 8, '#1F3FD0', '#F8F8F5');
	const draw = async (gallery: (typeof shot & { focus?: number })[], status = 200) => {
		const seen: string[] = [];
		const r = await projectImage({ ...p, listing: { ...p.listing, icon, gallery } }, async (input) => {
			seen.push(String(input));
			return String(input) === icon.url ? new Response(new Uint8Array(square)) : new Response(new Uint8Array(tall), { status });
		});
		const png = Buffer.from(await r.arrayBuffer());
		assert.equal(r.headers.get('content-type'), 'image/png');
		assert.equal(r.headers.get('cache-control'), 'public, max-age=600');
		assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200, 630]);
		return { png, seen };
	};
	const [middle, top, second, none, gone] = await Promise.all([
		draw([shot]),
		draw([{ ...shot, focus: 0 }]),
		draw([shot, { ...shot, url: 'https://media.example.invalid/second.png' }]),
		draw([]),
		draw([shot], 404),
	]);
	assert.deepEqual(middle.seen, [shot.url]);
	assert.deepEqual(second.seen, [shot.url], 'only the first image is read');
	assert.ok(!middle.png.equals(top.png), 'the crop follows the banner');
	assert.deepEqual(none.seen, [icon.url]);
	assert.ok(!middle.png.equals(none.png));
	assert.deepEqual(gone.seen, [shot.url, icon.url]);
	assert.ok(gone.png.equals(none.png), 'an image that cannot be read leaves the card');
});

test('a gallery image is drawn up to 8 MiB, past what an icon may have', async () => {
	const sized = (n: number) => async () => {
		const b = new Uint8Array(n);
		b.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
		return new Response(b);
	};
	const url = 'https://media.example.invalid/shot.png';
	assert.match((await shotData(url, sized(8 * 1024 * 1024))) ?? '', /^data:image\/png;base64,/);
	assert.equal(await shotData(url, sized(8 * 1024 * 1024 + 1)), null);
	assert.equal(await iconData(url, sized(3 * 1024 * 1024)), null);
});

test("a creator card's avatar is drawn in the page's ink", () => {
	const svg = Buffer.from(avatarData({ provider: 'github', account_id: '4242' }).split(',')[1], 'base64').toString();
	assert.match(svg, /^<svg xmlns="http:\/\/www.w3.org\/2000\/svg" viewBox="0 0 7 7"/);
	assert.match(svg, /<rect width="7" height="7" fill="#[0-9a-f]{6}"\/><path fill="#[0-9a-f]{6}" d="(M\d \dh1v1h-1z)*"\/>/);
});
