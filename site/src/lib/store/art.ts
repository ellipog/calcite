// The picture a listing without screenshots gets: a pattern seen through a piece of calcite. The
// crystal splits light in two, so what lies behind it shows twice, each image at half strength.
// The pattern, the crystal's pose and its size all come from the listing's ID, so a listing keeps
// its picture everywhere.

import { threshold, type Bits } from '@/lib/dither/bayer';
import { crystal } from '@/lib/dither/crystal';
import { clamp01, lerp, rng } from '@/lib/dither/math';

const hash = (text: string) => [...text].reduce((n, c) => Math.imul(n ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);

type Ground = (x: number, y: number) => number;

const frac = (v: number) => v - Math.floor(v);

/** What lies behind the crystal: 1 where it's inked. Distances are in the picture's half height. */
function groundOf(rand: () => number): Ground {
	const kind = Math.floor(rand() * 5);
	const angle = rand() * Math.PI;
	const c = Math.cos(angle), s = Math.sin(angle);
	const pitch = lerp(0.17, 0.3, rand());
	const duty = lerp(0.3, 0.5, rand());
	const cx = lerp(-1.6, 1.6, rand()), cy = lerp(-1.1, 1.1, rand());
	if (kind === 0) return (x, y) => (frac((x * c + y * s) / pitch) < duty ? 1 : 0);
	if (kind === 1) return (x, y) => (frac(Math.hypot(x - cx, y - cy) / pitch) < duty ? 1 : 0);
	if (kind === 2) return (x, y) => (frac((y + 0.13 * Math.sin(x * 4.2 + cx * 3)) / pitch) < duty ? 1 : 0);
	if (kind === 3) return (x, y) => {
		const u = frac((x * c + y * s) / pitch) - 0.5, v = frac((y * c - x * s) / pitch) - 0.5;
		return Math.hypot(u, v) < duty * 0.72 ? 1 : 0;
	};
	return (x, y) => ((Math.floor(x / (pitch * 1.25)) + Math.floor(y / (pitch * 1.25))) & 1 ? 1 : 0);
}

/** The scene for `seed`, `cols` by `rows` cells: 1 is ink. */
export function sceneBits(seed: string, cols: number, rows: number): Bits {
	const rand = rng(hash(seed));
	for (let i = 0; i < 4; i++) rand();
	const ground = groundOf(rand);
	const dark = rand() < 0.4;
	const stone = crystal(rand() * Math.PI * 2, lerp(0.75, 1.25, rand()), lerp(-0.6, 0.6, rand()));
	const scale = lerp(0.72, 1.02, rand()) / stone.R;
	const ox = lerp(-0.5, 0.5, rand()), oy = lerp(-0.12, 0.12, rand());
	const split = rand() * Math.PI * 2, by = lerp(0.07, 0.12, rand());
	const sx = Math.cos(split) * by, sy = Math.sin(split) * by;
	const half = rows / 2, line = Math.max(1.1 / (half * scale), 0.016);
	const out = new Uint8Array(cols * rows);
	for (let row = 0; row < rows; row++)
		for (let col = 0; col < cols; col++) {
			const x = (col + 0.5 - cols / 2) / half, y = (row + 0.5) / half - 1;
			const hit = stone.at((x - ox) / scale, (y - oy) / scale);
			let tone: number;
			if (!hit) tone = ground(x, y) * (dark ? 1 : 0.5) + (dark ? 0 : 0.02);
			else if (hit.edge < line) tone = dark ? 0 : 1;
			else {
				const twice = (ground(x - sx, y - sy) + ground(x + sx, y + sy)) / 2;
				const shade = 0.62 * (1 - clamp01(hit.lit));
				tone = dark ? clamp01(0.06 + twice * 0.42 + shade * 0.5) : clamp01(shade * 0.9 + twice * 0.4);
			}
			out[row * cols + col] = tone > threshold(col, row) ? 1 : 0;
		}
	return out;
}

/** The icon for `seed`: the same crystal alone, on a square of `n` cells. */
export function iconBits(seed: string, n: number): Bits {
	const rand = rng(hash(seed));
	for (let i = 0; i < 4; i++) rand();
	const stone = crystal(rand() * Math.PI * 2, lerp(0.75, 1.25, rand()), lerp(-0.6, 0.6, rand()));
	const scale = 0.92 / stone.R;
	const out = new Uint8Array(n * n);
	for (let row = 0; row < n; row++)
		for (let col = 0; col < n; col++) {
			const hit = stone.at(((col + 0.5) * 2 / n - 1) / scale, ((row + 0.5) * 2 / n - 1) / scale);
			const tone = !hit ? 0.1 : hit.edge < 1.3 / (n * scale) ? 1 : clamp01(0.92 - hit.lit);
			out[row * n + col] = tone > threshold(col, row, n >= 40 ? 8 : 4) ? 1 : 0;
		}
	return out;
}
