import assert from 'node:assert/strict';
import { test } from 'node:test';
import { swipedTo } from './swipe';

test('a row the page scrolled itself is not taken for a swipe', () => {
	const phone = [0, 308, 615, 923, 1166];
	phone.forEach((left, i) => assert.equal(swipedTo(phone, i, left), null));
	assert.equal(swipedTo(phone, 1, 306.4), null);
	// On a wide row the last listings fit together, so they stop at the same place.
	const tablet = [0, 434, 868, 1302, 1400, 1400];
	assert.equal(swipedTo(tablet, 4, 1400), null);
	assert.equal(swipedTo(tablet, 5, 1400), null);
});

test('a swiped row goes on from the listing nearest to where it stopped', () => {
	const phone = [0, 308, 615, 923, 1166];
	assert.equal(swipedTo(phone, 0, 308), 1);
	assert.equal(swipedTo(phone, 3, 0), 0);
	assert.equal(swipedTo(phone, 0, 1166), 4);
	assert.equal(swipedTo(phone, 0, 500), 2);
});
