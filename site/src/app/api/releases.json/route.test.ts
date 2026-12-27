import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GET } from './route';

// GitHub's answers with `releases` published, each with its nightly.json from `metadata`.
async function indexOf(releases: object[] | null, metadata: Record<string, object>) {
	const original = globalThis.fetch;
	globalThis.fetch = async (input) => {
		const url = new URL(String(input));
		if (url.hostname === 'api.github.com') {
			const size = Number(url.searchParams.get('per_page'));
			const from = (Number(url.searchParams.get('page') ?? 1) - 1) * size;
			return releases ? Response.json(releases.slice(from, from + size)) : new Response(null, { status: 503 });
		}
		const parts = url.pathname.split('/');
		const meta = metadata[parts.at(-3) === 'latest' ? 'latest' : parts.at(-2)!];
		return meta ? Response.json(meta) : new Response(null, { status: 404 });
	};
	try {
		return await (await GET()).json();
	} finally {
		globalThis.fetch = original;
	}
}

const published = (tag_name: string, more = {}) => ({ tag_name, name: tag_name, draft: false, prerelease: false, published_at: '2026-12-26T12:00:00Z', assets: [{ name: 'nightly.json' }], ...more });
const release = (version: string, more = {}) => ({
	tag: `v${version}`,
	kind: 'release',
	minecraft: '26.4.1',
	commit: 'abc',
	committed: '2026-12-25T20:00:00Z',
	base: '2026-12-25T18:00:00Z',
	built: '2026-12-26T11:00:00Z',
	plugin_api: '1.0.0',
	protocol: 778,
	wasmtime_version: '45.0.0',
	changes: [{}, {}],
	assets: [],
	...more,
});
const nightly = { tag: 'nightly-2026-12-26', minecraft: '26.4.1', commit: 'def', committed: '2026-12-26T03:00:00Z', built: '2026-12-26T04:00:00Z', assets: [] };

test('releases are listed apart from the nightlies, which stay as they were', async () => {
	const before = await indexOf([published('nightly-2026-12-26', { prerelease: true })], { 'nightly-2026-12-26': nightly });
	assert.deepEqual(Object.keys(before), ['latest_version', 'lines']);

	const after = await indexOf(
		[
			published('v1.0.0'),
			published('v1.0.10'),
			published('v1.0.9'),
			published('nightly-2026-12-26', { prerelease: true }),
			published('v1.0.11', { draft: true }),
			published('v1.1.0', { prerelease: true }),
			published('v1.0.8', { assets: [] }),
			published('v1.0.7'),
			published('v1.0.6'),
			published('v0.9.0'),
			published('v1.0'),
			published('v01.0.0'),
		],
		{
			'nightly-2026-12-26': nightly,
			'v1.0.0': release('1.0.0'),
			'v0.9.0': release('0.9.0', { committed: undefined }),
			'v1.0.10': release('1.0.10'),
			'v1.0.9': release('1.0.9'),
			'v1.0.11': release('1.0.11'),
			'v1.1.0': release('1.1.0'),
			'v1.0.8': release('1.0.8'),
			// another build's
			'v1.0.7': release('1.0.0'),
		},
	);
	assert.deepEqual({ latest_version: after.latest_version, lines: after.lines }, before);
	assert.deepEqual(after.releases.map((r: { version: string }) => r.version), ['1.0.10', '1.0.9', '1.0.0', '0.9.0']);
	assert.deepEqual(after.releases[2], {
		version: '1.0.0',
		tag: 'v1.0.0',
		minecraft: '26.4.1',
		plugin_api: '1.0.0',
		protocol: 778,
		wasmtime_version: '45.0.0',
		base: '2026-12-25T18:00:00Z',
		commit: 'abc',
		built: '2026-12-26T11:00:00Z',
		changes: 2,
	});
});

test('nightlies never push a release out of the index, nor releases a nightly', async () => {
	const tags = Array.from({ length: 60 }, (_, i) => `nightly-2026-11-${String((i % 30) + 1).padStart(2, '0')}.${i + 1}`);
	const metadata = Object.fromEntries(tags.map((tag) => [tag, { ...nightly, tag }]));
	const all = tags.map((tag) => published(tag, { prerelease: true }));
	const before = await indexOf(all.slice(0, 50), metadata);
	const after = await indexOf([published('v1.0.1'), ...all, published('v1.0.0')], { ...metadata, 'v1.0.0': release('1.0.0'), 'v1.0.1': release('1.0.1') });
	assert.deepEqual(after.lines, before.lines);
	assert.deepEqual(after.releases.map((r: { tag: string }) => r.tag), ['v1.0.1', 'v1.0.0']);
});

test('without GitHub\'s list the newest release still comes from its own metadata', async () => {
	const old = { ...nightly, tag: 'nightly-26.3', minecraft: '26.3' };
	assert.ok(!('releases' in (await indexOf(null, { 'nightly-26.3': old }))));
	const index = await indexOf(null, { 'nightly-26.3': old, latest: release('1.0.0') });
	assert.deepEqual(index.releases.map((r: { tag: string }) => r.tag), ['v1.0.0']);
	assert.ok(!('releases' in (await indexOf(null, { 'nightly-26.3': old, latest: { ...nightly } }))));
});

test('plugin API belongs only to the build named by nightly.json', async () => {
	const metadata = new Map<string, object | null>([
		['nightly-2026-12-12', { tag: 'nightly-2026-12-12', plugin_api: '2.7.0' }],
		['nightly-2026-12-11', { tag: 'nightly-2026-12-11', plugin_api: '1.9.0' }],
		['nightly-2026-12-10', { tag: 'nightly-2026-12-10' }],
		['nightly-2026-12-09', { plugin_api: '2.7.0' }],
		['nightly-2026-12-08', { tag: 'nightly-2026-12-08', plugin_api: ['1.2.0'] }],
		['nightly-2026-12-07', { tag: 'nightly-2026-12-07', plugin_api: '65536.1.0' }],
		['nightly-2026-12-06', { tag: 'nightly-2026-12-06', plugin_api: '1.02.0' }],
		['nightly-2026-12-05', null],
		['26.3-2026-12-12', { tag: '26.3-2026-12-11', plugin_api: '1.4.0' }],
		['26.3-2026-12-11', { tag: '26.3-2026-12-11', plugin_api: '1.4.0' }],
	]);
	const releases = [...metadata.keys()].map((tag_name) => ({
		tag_name,
		name: tag_name.startsWith('nightly') ? 'Minecraft 26.4' : 'Minecraft 26.3',
		published_at: tag_name.slice(-10),
		assets: [{ name: 'nightly.json' }],
	}));
	const original = globalThis.fetch;
	globalThis.fetch = async (input) => {
		const url = new URL(String(input));
		if (url.hostname === 'api.github.com') return Response.json(releases);
		const meta = metadata.get(url.pathname.split('/').at(-2)!);
		return meta ? Response.json(meta) : new Response(null, { status: 404 });
	};
	try {
		const response = await GET();
		const { lines: [nightly, maintenance] } = await response.json();
		assert.equal(nightly.plugin_api, '2.7.0');
		assert.equal(nightly.builds.length, 8);
		assert.equal(nightly.builds[0].plugin_api, '2.7.0');
		assert.equal(nightly.builds[1].plugin_api, '1.9.0');
		for (const build of nightly.builds.slice(2)) assert.ok(!('plugin_api' in build));
		assert.ok(!('plugin_api' in maintenance));
		assert.ok(!('plugin_api' in maintenance.builds[0]));
		assert.equal(maintenance.builds[1].plugin_api, '1.4.0');
	} finally {
		globalThis.fetch = original;
	}
});

test('protocol belongs only to the build named by nightly.json and must be a positive 32-bit integer', async () => {
	const metadata = new Map<string, object | null>([
		['nightly-2026-12-12', { tag: 'nightly-2026-12-12', plugin_api: '2.7.0', protocol: 778 }],
		['nightly-2026-12-11', { tag: 'nightly-2026-12-11', protocol: 2147483647 }],
		['nightly-2026-12-10', { tag: 'nightly-2026-12-10', plugin_api: '2.6.0' }],
		['nightly-2026-12-09', { protocol: 778 }],
		['nightly-2026-12-08', { tag: 'nightly-2026-12-08', protocol: '778' }],
		['nightly-2026-12-07', { tag: 'nightly-2026-12-07', protocol: 0 }],
		['nightly-2026-12-06', { tag: 'nightly-2026-12-06', protocol: -778 }],
		['nightly-2026-12-05', { tag: 'nightly-2026-12-05', protocol: 2147483648 }],
		['nightly-2026-12-04', { tag: 'nightly-2026-12-04', protocol: 778.5 }],
		['26.3-2026-12-12', { tag: '26.3-2026-12-12', plugin_api: '1.4.0' }],
	]);
	const releases = [...metadata.keys()].map((tag_name) => ({
		tag_name,
		name: tag_name.startsWith('nightly') ? 'Minecraft 26.4' : 'Minecraft 26.3',
		published_at: tag_name.slice(-10),
		assets: [{ name: 'nightly.json' }],
	}));
	const original = globalThis.fetch;
	globalThis.fetch = async (input) => {
		const url = new URL(String(input));
		if (url.hostname === 'api.github.com') return Response.json(releases);
		const meta = metadata.get(url.pathname.split('/').at(-2)!);
		return meta ? Response.json(meta) : new Response(null, { status: 404 });
	};
	try {
		const response = await GET();
		const { lines: [nightly, maintenance] } = await response.json();
		assert.equal(nightly.protocol, 778);
		assert.equal(nightly.builds[0].protocol, 778);
		assert.equal(nightly.builds[1].protocol, 2147483647);
		for (const build of nightly.builds.slice(2)) assert.ok(!('protocol' in build));
		assert.equal(maintenance.plugin_api, '1.4.0');
		assert.ok(!('protocol' in maintenance));
		assert.ok(!('protocol' in maintenance.builds[0]));
	} finally {
		globalThis.fetch = original;
	}
});
