import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { GET as releaseIndex } from '@/app/api/releases.json/route';
import { GET as archive } from '@/app/download/archive/[...path]/route';
import { downloadVersionOptions, releaseArchives, targetAvailability, TARGETS } from '@/lib/downloads';
import { fetchReleaseCatalog } from '@/lib/releases';

const originalFetch = globalThis.fetch;
const file = TARGETS['linux-x64'].file;

afterEach(() => {
	globalThis.fetch = originalFetch;
});

function requestLatestArchive() {
	return archive(new Request('https://calcitemc.com/download/archive/' + file), { params: Promise.resolve({ path: [file] }) });
}

test('an unavailable catalog and metadata leave all archives unverified', async () => {
	const requested: string[] = [];
	globalThis.fetch = async (input) => {
		const url = String(input);
		requested.push(url);
		if (url.startsWith('https://api.github.com/')) return new Response(null, { status: 503 });
		throw new Error('metadata unavailable');
	};

	const lines = await fetchReleaseCatalog();
	assert.ok(lines.length > 0);
	for (const line of lines) {
		assert.deepEqual(line.builds, []);
		const archives = releaseArchives(line.builds[0] ?? null);
		assert.equal(targetAvailability(TARGETS['linux-x64'], archives), 'unknown');
		assert.equal(targetAvailability(TARGETS['linux-x64-v2'], archives), 'unknown');
	}
	assert.equal((await releaseIndex()).status, 502);
	assert.equal((await requestLatestArchive()).status, 502);
	assert.ok(requested.some((url) => url.endsWith('/nightly-26.3/nightly.json')));
	assert.ok(requested.every((url) => !url.includes('/releases/download/nightly/')));
});

test('fallback metadata verifies its listed assets, but not other targets', async () => {
	globalThis.fetch = async (input) => String(input).startsWith('https://api.github.com/')
		? new Response(null, { status: 503 })
		: Response.json({ committed: '2026-12-16T00:00:00Z', assets: [{ name: file }] });

	const lines = await fetchReleaseCatalog();
	const maintenance = lines.find((line) => line.tag === 'nightly-26.3');
	const archives = releaseArchives(maintenance?.builds[0] ?? null);
	assert.equal(targetAvailability(TARGETS['linux-x64'], archives), 'available');
	assert.equal(targetAvailability(TARGETS['linux-x64-v2'], archives), 'absent');
	const index = await releaseIndex();
	assert.equal(index.status, 200);
	assert.deepEqual((await index.json()).lines.map((line: { tag: string }) => line.tag), ['nightly-26.3']);
});

test('each archive address serves its own kind of build', async () => {
	const release = (tag_name: string, day: string) => ({
		tag_name,
		prerelease: !tag_name.startsWith('v'),
		published_at: `2026-12-${day}T00:00:00Z`,
		assets: [{ name: 'nightly.json' }],
	});
	let listed: object[] | null = [release('nightly-2026-12-30', '30'), release('v1.0.1', '29'), release('nightly-2026-12-28', '28'), release('v1.1.0', '27'), release('v1.0.0', '26')];
	let served = '';
	globalThis.fetch = async (input) => {
		const url = String(input);
		if (url.startsWith('https://api.github.com/')) return listed ? Response.json(listed) : new Response(null, { status: 503 });
		if (url.endsWith('/releases/latest/download/nightly.json')) return Response.json({ tag: 'v1.1.0' });
		served = url.split('/').slice(-2).join('/');
		return new Response('archive');
	};
	const get = async (...path: string[]) => {
		served = '';
		const r = await archive(new Request('https://calcitemc.com/'), { params: Promise.resolve({ path: [...path, file] }) });
		return r.status === 200 ? served : r.status;
	};

	assert.equal(await get(), `nightly-2026-12-30/${file}`);
	assert.equal(await get('latest'), `nightly-2026-12-30/${file}`);
	assert.equal(await get('nightly'), `nightly-2026-12-30/${file}`);
	assert.equal(await get('release'), `v1.1.0/${file}`);
	assert.equal(await get('v1.0.0'), `v1.0.0/${file}`);
	for (const tag of ['v1.0', 'v1.0.0-rc1', 'v01.0.0', 'release-1.0']) assert.equal(await get(tag), 404, tag);
	listed = null;
	assert.equal(await get('release'), `v1.1.0/${file}`);
	listed = [release('nightly-2026-12-24', '24')];
	assert.equal(await get('release'), 404);
	assert.equal(await get(), `nightly-2026-12-24/${file}`);
});

test('an empty GitHub catalog confirms there is no release', async () => {
	globalThis.fetch = async (input) => {
		assert.match(String(input), /^https:\/\/api\.github\.com\//);
		return Response.json([]);
	};

	assert.deepEqual(await fetchReleaseCatalog(), []);
	assert.equal((await requestLatestArchive()).status, 404);
});

test('download versions show the newest build date and explicit support status', async () => {
	globalThis.fetch = async (input) => {
		const url = String(input);
		if (url.endsWith('/nightly.json')) {
			return Response.json({ built: '2026-12-16T12:00:00Z', committed: '2026-12-15T00:00:00Z' });
		}
		return Response.json([
			{ tag_name: '26.4-2026-12-16', published_at: '2026-12-18T00:00:00Z', assets: [{ name: 'nightly.json' }] },
			{ tag_name: '26.3-2026-12-16', published_at: '2026-12-16T00:00:00Z', assets: [] },
			{ tag_name: 'nightly-2026-12-17', name: 'Minecraft 26.4.1', published_at: '2026-12-17T00:00:00Z', assets: [] },
			{ tag_name: 'nightly-2026-12-16', name: 'Minecraft 26.2', published_at: '2026-12-16T00:00:00Z', assets: [] },
		]);
	};

	const lines = await fetchReleaseCatalog();
	assert.deepEqual(downloadVersionOptions(lines).map(({ version, updatedAt, support }) => [version, updatedAt, support]), [
		['26.4.1', '2026-12-17T00:00:00Z', 'current'],
		['26.4', '2026-12-16T12:00:00Z', 'maintenance'],
		['26.3', '2026-12-16T00:00:00Z', 'unsupported'],
		['26.2', '2026-12-16T00:00:00Z', 'unsupported'],
	]);
});

test('the newest version is current even before any support table update', async () => {
	globalThis.fetch = async () => Response.json([
		{ tag_name: 'nightly-2026-12-17', name: 'Minecraft 26.4.1', published_at: '2026-12-17T00:00:00Z', assets: [] },
		{ tag_name: '26.5-2026-12-18', published_at: '2026-12-18T00:00:00Z', assets: [] },
	]);
	const lines = await fetchReleaseCatalog();
	assert.deepEqual(downloadVersionOptions(lines).map(({ version, support }) => [version, support]), [
		['26.5', 'current'],
		['26.4.1', 'unsupported'],
	]);
});
