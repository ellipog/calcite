import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Rich } from '@/components/store/rich';
import { STORE_EN } from '@/lib/i18n/store-en';
import { catalogue } from '@/lib/store/catalogue';
import { buildFor, loadedBadges, projects, runsOn, weakestBadge, type DirectoryIndex, type Entry } from '@/lib/store/directory';
import { INDEX } from '@/lib/store/fixtures/index';
import { allListings, problems, shelves } from '@/lib/store/listing';
import { mediaUrl } from '@/lib/store/media';
import { hostOf, httpsUrl } from '@/lib/store/safe';
import { matches, rank } from '@/lib/store/search';
import { tagLabel } from '@/lib/store/format';

const entry = (id: string, version: string, targets: Entry['targets']): Entry => ({
	...INDEX.releases[0].entry,
	approval: { decision: 'manually_approved', id, version, sha256: `${id}@${version}`.padEnd(64, '0'), size: 1 },
	targets,
});

test('a listing shows the weakest badge of any build', () => {
	assert.equal(weakestBadge(entry('a', '1.0.0', { 'plugin.wasm': 'WASM Sandboxed' })), 'WASM Sandboxed');
	assert.equal(weakestBadge(entry('a', '1.0.0', { 'plugin.wasm': 'WASM Sandboxed', 'linux-x64': 'Safe Native Calx' })), 'Safe Native Calx');
	assert.equal(weakestBadge(entry('a', '1.0.0', { 'linux-x64': 'Safe Native Calx', 'windows-x64': 'Trusted Native' })), 'Trusted Native');
});

test('WASM Sandboxed shows only for systems with no native build beside it', () => {
	const both = entry('a', '1.0.0', { 'plugin.wasm': 'WASM Sandboxed', 'linux-x64': 'Trusted Native' });
	assert.equal(buildFor(both, 'linux-x64'), 'Trusted Native');
	assert.equal(buildFor(both, 'windows-x64'), 'WASM Sandboxed');
	assert.deepEqual(runsOn(both, 'Trusted Native'), ['linux-x64']);
	assert.deepEqual(runsOn(both, 'WASM Sandboxed'), ['linux-arm64', 'windows-x64', 'windows-arm64', 'macos-arm64', 'macos-x64']);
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
	assert.deepEqual(loadedBadges(everywhere), ['Safe Native Calx', 'Trusted Native']);
	assert.deepEqual(runsOn(everywhere, 'WASM Sandboxed'), []);

	const { plugins } = catalogue();
	const latest = plugins[0].releases[0];
	const project = { ...plugins[0], releases: [{ ...latest, entry: everywhere }, ...plugins[0].releases.slice(1)] };
	const none = new Set<string>();
	assert.ok(!matches(project, { trust: 'WASM Sandboxed' }, none), 'a WASM build no server loads');
	assert.ok(matches(project, { trust: 'Trusted Native', target: 'macos-x64' }, none));
	assert.ok(!matches(project, { trust: 'WASM Sandboxed', target: 'linux-x64' }, none));
	assert.ok(!matches(project, { target: 'plugin.wasm' }, none), 'the WASM filter, with a native build on every platform');
	assert.ok(!matches(project, { trust: 'WASM Sandboxed', target: 'plugin.wasm' }, none));
	const mixed = { ...project, releases: [{ ...latest, entry: both }] };
	assert.ok(matches(mixed, { trust: 'WASM Sandboxed', target: 'windows-x64' }, none));
	assert.ok(!matches(mixed, { trust: 'WASM Sandboxed', target: 'linux-x64' }, none));
	assert.ok(matches(mixed, { trust: 'WASM Sandboxed', target: 'plugin.wasm' }, none));
	assert.ok(!matches({ ...project, releases: [{ ...latest, entry: entry('a', '1.0.0', { 'linux-x64': 'Safe Native Calx' }) }] }, { target: 'plugin.wasm' }, none));
});

test('withdrawn releases leave the catalogue, the rest stay newest first', () => {
	const a1 = entry('a', '1.0.0', { 'plugin.wasm': 'WASM Sandboxed' });
	const a2 = entry('a', '2.0.0', { 'plugin.wasm': 'WASM Sandboxed' });
	const index: DirectoryIndex = {
		...INDEX,
		releases: [
			{ order: 1, entry: a1 },
			{ order: 2, entry: a2 },
		],
		withdrawn: [{ order: 3, id: 'a', version: '2.0.0', sha256: a2.approval.sha256 }],
	};
	assert.deepEqual(
		projects(index)
			.get('a')
			?.map((r) => r.entry.approval.version),
		['1.0.0'],
	);
	const kept: DirectoryIndex = { ...index, withdrawn: [] };
	assert.deepEqual(
		projects(kept)
			.get('a')
			?.map((r) => r.entry.approval.version),
		['2.0.0', '1.0.0'],
	);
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

test('every fixture listing keeps to the [directory] limits', () => {
	for (const l of allListings()) assert.deepEqual(problems(l), [], l.id);
});

test('every project in the index has a listing, and every shelf names projects in its tab', () => {
	const all = catalogue();
	const ids = new Set(projects(INDEX).keys());
	assert.equal(all.plugins.length + all.ports.length, ids.size);
	for (const tab of ['plugins', 'ports'] as const) {
		for (const shelf of shelves(tab)) {
			for (const id of shelf.items) assert.ok(all[tab].some((p) => p.id === id), `${shelf.id} names ${id}`);
		}
	}
});

test('fixture media are on disk at their hash and size', () => {
	for (const l of allListings()) {
		for (const m of [l.icon, l.trailer, ...l.gallery.map((g) => g.media)]) {
			if (!m) continue;
			const file = join(process.cwd(), 'public', mediaUrl(m));
			assert.ok(existsSync(file), file);
			assert.equal(statSync(file).size, m.size, file);
			assert.equal(createHash('sha256').update(readFileSync(file)).digest('hex'), m.sha256, file);
		}
	}
});

test('filters and search', () => {
	const { plugins, ports } = catalogue();
	const none = new Set<string>();
	const words = () => [];
	assert.ok(plugins.every((p) => matches(p, {}, none)));
	assert.deepEqual(
		plugins.filter((p) => matches(p, { saved: true }, new Set(['snailpress']))).map((p) => p.id),
		['snailpress'],
	);
	const wasm = plugins.filter((p) => matches(p, { trust: 'WASM Sandboxed' }, none));
	assert.ok(wasm.every((p) => Object.values(p.releases[0].entry.targets).includes('WASM Sandboxed')));
	assert.equal(rank(plugins, 'snailpress', 'auto', words)[0].id, 'snailpress');
	assert.deepEqual(rank(plugins, 'zzzz-nothing', 'auto', words), []);
	assert.ok(ports.every((p) => p.releases[0].entry.port));
	assert.equal(tagLabel(STORE_EN, 'client:vanilla'), 'Vanilla client');
	assert.equal(tagLabel(STORE_EN, 'client:Fabric'), 'Fabric');
});
