import assert from 'node:assert/strict';
import { test } from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { LocaleProvider } from '@/components/locale-provider';
import { StoreProvider } from '@/components/store/context';
import { CreditPanel } from '@/components/store/studio/credits';
import { getClientDict } from '@/lib/i18n/client';
import { getStoreDict } from '@/lib/i18n/store';
import type { Credit } from './credits';

const pending: Credit = {
	credit: 7,
	id: 'pillowferry',
	publisher: { provider: 'github', account_id: '1', login: 'publisher' },
	creator: { provider: 'github', account_id: '2', login: 'creator' },
	accepted: false,
};
const buttons = (html: string) => [...html.matchAll(/<button[^>]*>([^<]+)<\/button>/g)].map((m) => m[1]);

test('the publisher can invite, cancel a pending invitation and remove an accepted credit', () => {
	const accepted = { ...pending, credit: 8, creator: { ...pending.creator, account_id: '3', login: null }, accepted: true };
	const html = renderToStaticMarkup(<CreditPanel rows={[pending, accepted]} busy={false} invite={async () => true} remove={() => {}} />);
	assert.match(html, /<p>Only you can edit and publish\.<\/p>/);
	assert.match(html, /GitHub username<input required/);
	assert.match(html, /@creator<\/b><small[^>]*>Pending/);
	assert.match(html, />3<\/b><small[^>]*>Accepted/);
	assert.deepEqual(buttons(html), ['Invite', 'Cancel invitation', 'Remove credit']);
});

test('Studio uses the store’s name for developers in Norwegian and Swedish', () => {
	for (const locale of ['nb', 'sv'] as const) {
		const d = getStoreDict(locale);
		assert.equal(d.credits.heading, d.creators.title, locale);
	}
});

test('invitees see the plugin, the inviter and what accepting means, separate from their existing credits', () => {
	const accepted = { ...pending, credit: 9, id: 'kitewharf', accepted: true };
	const d = getStoreDict('nb');
	const html = renderToStaticMarkup(
		<LocaleProvider locale="nb" dict={getClientDict('nb')}>
			<StoreProvider d={d} categories={[]}>
				<CreditPanel rows={[accepted, pending]} busy={false} accept={() => {}} remove={() => {}} />
			</StoreProvider>
		</LocaleProvider>,
	);
	assert.ok(html.includes(d.credits.consent));
	assert.match(html, /href="\/nb\/plugins\/pillowferry">pillowferry<\/a><small>Invitert av @publisher/);
	assert.ok(html.includes(d.credits.credited));
	assert.match(html, /href="\/nb\/plugins\/kitewharf"/);
	assert.doesNotMatch(html, /<form|\/studio\/project/);
	assert.deepEqual(buttons(html), [d.credits.accept, d.credits.decline, d.credits.leave]);
});

test('an empty inbox is hidden and in-flight writes disable the invitation controls', () => {
	const inbox = (rows: Credit[]) => renderToStaticMarkup(<CreditPanel rows={rows} busy accept={() => {}} remove={() => {}} />);
	assert.equal(inbox([]), '');
	assert.equal(inbox([pending]).match(/<button[^>]* disabled/g)?.length, 2);
});
