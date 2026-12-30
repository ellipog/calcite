// The ink and paper the page is showing, for drawings that need them as numbers. INK and PAPER in
// math.ts are the light theme's, and stay what files and share pictures are made in.

import { DARK_INK, DARK_PAPER, INK, PAPER, rgb, type RGB } from './math';

export type Theme = 'light' | 'dark';

const word = (hex: string) => {
	const [r, g, b] = rgb(hex);
	return ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
};
const colours = (ink: string, paper: string) => ({ ink, paper, rgb: rgb(ink) as RGB, ink32: word(ink), paper32: word(paper) });
const THEMES = { light: colours(INK, PAPER), dark: colours(DARK_INK, DARK_PAPER) };

const shown = (): Theme => (typeof document !== 'undefined' && document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');
let now = shown();

export const theme = () => now;
/** The page's colours now: as hex, as RGB, and as little-endian RGBA words. */
export const live = () => THEMES[now];

const listeners = new Set<() => void>();
export function onTheme(f: () => void) {
	listeners.add(f);
	return () => void listeners.delete(f);
}

// Pixels that are kept between draws, so they change colour with the page.
const kept = new Set<WeakRef<Uint32Array>>();
export const keep = (px: Uint32Array) => void kept.add(new WeakRef(px));

/** Shows a theme. Every drawing is ink on nothing or on paper, so the ones on the page change
 *  colour where they are, without being drawn again. */
export function show(next: Theme) {
	document.documentElement.dataset.theme = next;
	if (next === now) return;
	const from = THEMES[now], to = THEMES[next];
	now = next;
	const swap = (px: Uint32Array) => {
		for (let i = 0; i < px.length; i++) {
			if (px[i] === from.ink32) px[i] = to.ink32;
			else if (px[i] === from.paper32) px[i] = to.paper32;
		}
	};
	for (const ref of kept) {
		const px = ref.deref();
		if (px) swap(px);
		else kept.delete(ref);
	}
	for (const c of document.querySelectorAll('canvas')) {
		try {
			const g = c.getContext('2d');
			if (!g || !c.width || !c.height) continue;
			const img = g.getImageData(0, 0, c.width, c.height);
			swap(new Uint32Array(img.data.buffer));
			g.putImageData(img, 0, 0);
		} catch {
			// the hero's canvas belongs to its worker, which is told the ink instead
		}
	}
	for (const f of listeners) f();
}
