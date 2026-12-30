import assert from 'node:assert/strict';
import { test } from 'node:test';
import { drawSlab, Slab, Step } from './slab';

test('caves and deep stone are darker than the ground in either theme', () => {
	const chunks = 7, cols = 720, rows = 160, w = new Slab(chunks, 23, false);
	const ink = (night: boolean) => {
		const bits = new Uint8Array(cols * rows);
		drawSlab(w, { cols, rows, s: 8, ox: -88, oy: rows, cut: { deep: 4 }, night }, bits, new Int8Array(chunks).fill(Step.Light), new Float32Array(chunks).fill(1));
		const share = (from: number, to: number) => bits.subarray(from * cols, to * cols).reduce((a, b) => a + b, 0) / ((to - from) * cols);
		return { ground: share(80, 104), deep: share(120, 144) };
	};
	const day = ink(false), night = ink(true);
	assert.ok(day.deep > day.ground, JSON.stringify(day));
	assert.ok(night.deep < night.ground, JSON.stringify(night));
});
