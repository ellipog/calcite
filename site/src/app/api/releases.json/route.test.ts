import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GET } from './route';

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
