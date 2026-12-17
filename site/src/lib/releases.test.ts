import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { GET as releaseIndex } from '@/app/api/releases.json/route';
import { GET as archive } from '@/app/download/archive/[...path]/route';
import { releaseArchives, targetAvailability, TARGETS } from '@/lib/downloads';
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

test('an empty GitHub catalog confirms there is no release', async () => {
	globalThis.fetch = async (input) => {
		assert.match(String(input), /^https:\/\/api\.github\.com\//);
		return Response.json([]);
	};

	assert.deepEqual(await fetchReleaseCatalog(), []);
	assert.equal((await requestLatestArchive()).status, 404);
});
