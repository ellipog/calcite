import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isSharp, pendingPixels } from '@/lib/store/sharp';

test('pixel art has hard edges once one of its pixels covers one of the screen', () => {
	const icon = { width: 512, height: 512, pixels: 32 };
	const square = (side: number) => ({ width: side, height: side });
	assert.equal(isSharp(icon, square(115), true, 1), true);
	assert.equal(isSharp(icon, square(32), true, 1), true);
	assert.equal(isSharp(icon, square(28), true, 1), false);
	assert.equal(isSharp(icon, square(28), true, 2), true, 'a 2x screen has two pixels for each');

	const scene = { width: 1920, height: 1080, pixels: 1920 };
	assert.equal(isSharp(scene, { width: 1200, height: 675 }, false, 1), false);
	assert.equal(isSharp(scene, { width: 1200, height: 675 }, false, 2), true);

	// Cropped to a tall box, the art is as tall as the box. Fitted inside it, as wide.
	const box = { width: 480, height: 1200 };
	assert.equal(isSharp(scene, box, true, 1), true);
	assert.equal(isSharp(scene, box, false, 1), false);
});

test('an image waiting to be uploaded is taken as pixel art when it is a small PNG', () => {
	assert.equal(pendingPixels('image/png', 24, 32), 24);
	assert.equal(pendingPixels('image/png', 256, 256), 256);
	assert.equal(pendingPixels('image/png', 100, 257), null);
	assert.equal(pendingPixels('image/jpeg', 24, 24), null);
	assert.equal(pendingPixels('image/png', 0, 0), null);
});
