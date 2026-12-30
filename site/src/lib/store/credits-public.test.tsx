import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime';
import { renderToStaticMarkup } from 'react-dom/server';
import { LocaleProvider } from '@/components/locale-provider';
import { StoreProvider } from '@/components/store/context';
import { creatorOf, projectPage } from '@/components/store/routes';
import { getClientDict } from '@/lib/i18n/client';
import { getStoreDict } from '@/lib/i18n/store';
import { projectOf } from './catalogue';
import { creatorsOf } from './creators';
import { releasesOf } from './fixtures/listings';
import { apiListingOf } from './listing';

const account = (account_id: string) => ({ provider: 'github', account_id });
const ferry = releasesOf('pillowferry')[0];
const d = getStoreDict('nb');

test('accepted credits keep up to eight distinct, valid accounts without changing project ownership or totals', () => {
	const accounts = Array.from({ length: 9 }, (_, i) => account(String(i + 1)));
	const invalid = [null, ferry.publisher, account('../admin'), { provider: 'other', account_id: '8' }, { provider: 'github', account_id: 7 }];
	const listing = apiListingOf({ ...ferry, co_creators: [...invalid, account('1'), ...accounts] });
	assert.ok(listing);
	const project = projectOf([listing]);
	assert.deepEqual(listing.co_creators, accounts.slice(0, 8));
	// Cached projects are sent to the browser. Even the account IDs must come from a live read.
	assert.equal('coCreators' in project.listing, false);
	assert.deepEqual(creatorsOf([project]), [{ account: ferry.publisher, projects: [project], downloads: ferry.downloads }]);
});

async function byline(co_creators?: unknown, id = ferry.id, live: 'ok' | 'offline' | 'transferred' = 'ok') {
	const releases = releasesOf(id);
	const { publisher } = releases[0];
	const base = process.env.CALCITE_DIRECTORY_URL;
	const fetch = globalThis.fetch;
	const asked: string[] = [];
	const reads: (number | false | undefined)[] = [];
	process.env.CALCITE_DIRECTORY_URL = 'https://directory.example.invalid';
	globalThis.fetch = (async (url, init) => {
		const path = new URL(String(url)).pathname;
		if (path === '/api/v1/listings') {
			assert.equal(init?.next?.revalidate, 60);
			return Response.json({ listings: [releases[0]] });
		}
		if (path === `/api/v1/listings/${id}`) {
			reads.push(init?.next?.revalidate);
			if (init?.next?.revalidate === 60) {
				return Response.json({ releases: releases.map((r) => ({ ...r, co_creators: [account('3')], downloads: 99 })) });
			}
			if (live === 'offline') throw new TypeError('directory unavailable');
			const owner = live === 'transferred' ? account('6') : publisher;
			return Response.json({ releases: [{ ...releases[0], publisher: owner, co_creators, downloads: 123 }] });
		}
		asked.push(path);
		if (path.endsWith('/' + publisher.account_id)) return Response.json({ publisher, profile: { name: 'Thimble Tram' } });
		if (path.endsWith('/2')) return Response.json({ publisher: account('2'), profile: { name: 'Fern Clerk' }, verified: true });
		if (path.endsWith('/3')) return Response.json({ publisher: account('3'), profile: {}, login: 'kitewharf' });
		return new Response(null, { status: path.endsWith('/4') ? 500 : 404 });
	}) as typeof fetch;
	try {
		const page = await projectPage({ params: Promise.resolve({ locale: 'nb', id }) });
		assert.deepEqual(reads, live === 'offline' ? [60, 0, 0] : [60, 0]);
		const html = renderToStaticMarkup(
			<LocaleProvider locale="nb" dict={getClientDict('nb')}>
				<StoreProvider d={d} categories={[]}>
					<AppRouterContext.Provider value={{} as never}>{page}</AppRouterContext.Provider>
				</StoreProvider>
			</LocaleProvider>,
		);
		const line = html.match(/<div class="byline">(.*?)<\/div>/)?.[1];
		assert.ok(line);
		return { line, asked };
	} finally {
		globalThis.fetch = fetch;
		if (base === undefined) delete process.env.CALCITE_DIRECTORY_URL;
		else process.env.CALCITE_DIRECTORY_URL = base;
	}
}

test('the project byline labels the publisher and links each available creator once across releases', async () => {
	const { publisher } = ferry;
	const { line, asked } = await byline([account('2'), publisher, account('4'), account('2'), account('3'), account('5')]);
	assert.deepEqual(asked, [publisher.account_id, '2', '4', '3', '5'].map((id) => `/api/v1/publishers/github/${id}`));
	const links = line.match(/<a class="creator".*?<\/a>/g) ?? [];
	assert.equal(links.length, 3);
	for (const [i, id] of [publisher.account_id, '2', '3'].entries()) {
		assert.ok(links[i].includes(`href="/nb/plugins/creators/github/${id}"`));
		assert.ok(links[i].includes(`src="https://avatars.githubusercontent.com/u/${id}?`));
		assert.equal(links[i].includes(`<title>${d.creators.verified}</title>`), i === 1);
	}
	const text = line.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
	assert.ok(text.startsWith(`Thimble Tram (${d.credits.publisher}) Fern Clerk ${d.creators.verified} kitewharf 99 nedlastinger`), text);
	assert.equal(text.match(/99 nedlastinger/g)?.length, 1);
});

test('a port credits its creators separately from the original authors', async () => {
	const { line } = await byline([account('2')], 'frostfolio');
	assert.match(line, /Fern Clerk.*class="port-tag".*Frostfolio.*Flakebinder Guild/);
});

test('absent, malformed and unavailable credits keep the original solo byline', async () => {
	const solo = await byline();
	assert.match(solo.line, /^<a class="creator".*?>Thimble Tram<\/span><\/a> <span>99 nedlastinger<\/span>/);
	assert.deepEqual(await byline('2'), solo);
	assert.equal((await byline([account('4'), account('5')])).line, solo.line);
});

test('a failed live read or a transfer shows the cached plugin without old or unrelated credits', async () => {
	const solo = await byline();
	assert.deepEqual(await byline([account('2')], ferry.id, 'offline'), solo);
	assert.deepEqual(await byline([account('2')], ferry.id, 'transferred'), solo);
});

test('only listed owners can fall back to a saved profile, and a live 404 always wins', async () => {
	const base = process.env.CALCITE_DIRECTORY_URL;
	const fetch = globalThis.fetch;
	process.env.CALCITE_DIRECTORY_URL = 'https://directory.example.invalid';
	let status = 200;
	let listings = [ferry];
	const cached: string[] = [];
	globalThis.fetch = (async (url, init) => {
		const path = new URL(String(url)).pathname;
		if (path === '/api/v1/listings') return Response.json({ listings });
		const id = path.split('/').at(-1)!;
		if (init?.next?.revalidate === 60) {
			cached.push(id);
			return Response.json({ publisher: account(id), profile: {}, login: 'Saved' });
		}
		return status === 200 ? Response.json({ publisher: account(id), profile: {}, login: 'Current' }) : new Response(null, { status });
	}) as typeof fetch;
	try {
		const owner = () => creatorOf('github', ferry.publisher.account_id, 'en');
		const guest = () => creatorOf('github', '2', 'en');
		assert.equal((await owner())?.publisher.login, 'Current');
		assert.equal((await guest())?.publisher.login, 'Current');
		assert.deepEqual(cached, [ferry.publisher.account_id]);
		status = 404;
		assert.equal(await owner(), null);
		assert.equal(await guest(), null);
		status = 503;
		const fallback = await owner();
		assert.equal(fallback?.publisher.login, 'Saved');
		assert.deepEqual(fallback?.projects.map((p) => p.id), [ferry.id]);
		assert.equal(await guest(), null);
		assert.ok(cached.every((id) => id === ferry.publisher.account_id));
		// Even a previously cached owner loses the fallback with their last listing.
		listings = [];
		assert.equal(await owner(), null);
	} finally {
		globalThis.fetch = fetch;
		if (base === undefined) delete process.env.CALCITE_DIRECTORY_URL;
		else process.env.CALCITE_DIRECTORY_URL = base;
	}
});
