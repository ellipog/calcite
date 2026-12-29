import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { afterEach, test } from 'node:test';
import { keep, live, onTheme, show, theme } from './dither/ink';
import { contrast, DARK_INK, DARK_PAPER, INK, PAPER } from './dither/math';
import { THEME_KEY, THEME_SCRIPT } from './theme';

const css = readFileSync(new URL('../app/globals.css', import.meta.url), 'utf8');
const tiles = readFileSync(new URL('../styles/tiles.css', import.meta.url), 'utf8');
const dark = /:root\[data-theme='dark'\] \{([^}]*)\}/.exec(css)![1];
const value = (block: string, name: string) => new RegExp(`--${name}: (#[0-9a-f]{6});`).exec(block)![1];

const original = Object.getOwnPropertyDescriptor(globalThis, 'document');
const page = (canvases: unknown[] = []) => {
	const root = { dataset: {} as Record<string, string> };
	Object.defineProperty(globalThis, 'document', { configurable: true, value: { documentElement: root, querySelectorAll: () => canvases } });
	return root;
};
afterEach(() => {
	page();
	show('light');
	if (original) Object.defineProperty(globalThis, 'document', original);
	else Reflect.deleteProperty(globalThis, 'document');
});

test('the stylesheet, the tiles and the drawings agree on the dark colours', () => {
	assert.equal(value(dark, 'color-ink'), DARK_INK.toLowerCase());
	assert.equal(value(dark, 'color-paper'), DARK_PAPER.toLowerCase());
	const [light, night] = tiles.split(":root[data-theme='dark'] {");
	const block = night.slice(0, night.indexOf('\n}'));
	assert.ok(block.includes(DARK_INK.slice(1)) && block.includes(DARK_PAPER.slice(1)));
	assert.ok(!block.includes(INK.slice(1)) && !block.includes(PAPER.slice(1)));
	assert.equal(block.match(/--[\w-]+:/g)!.length, light.slice(light.indexOf('.light {')).match(/^\t--[\w-]+: url/gm)!.length);
});

test('every dark text colour has at least 4.5:1 on the dark paper', () => {
	for (const name of ['color-ink', ...['deep', 'soft', 'faint', 'ice', 'sky', 'indigo'].map((n) => `text-color-${n}`)]) {
		assert.ok(contrast(value(dark, name), DARK_PAPER) >= 4.5, name);
	}
});

test('a change of theme recolours canvases and kept pixels, and tells the listeners', () => {
	const { ink32, paper32 } = live();
	const drawn = new Uint32Array([ink32, 0, paper32]), kept = drawn.slice();
	const context = { getImageData: () => ({ data: { buffer: drawn.buffer } }), putImageData: () => {} };
	const handedOver = { width: 1, height: 1, getContext: () => { throw new Error('InvalidStateError'); } };
	const root = page([handedOver, { width: 3, height: 1, getContext: () => context }]);
	keep(kept);
	let told = 0;
	const stop = onTheme(() => told++);
	show('dark');
	stop();
	assert.equal(root.dataset.theme, 'dark');
	assert.equal(theme(), 'dark');
	assert.equal(live().ink, DARK_INK);
	assert.deepEqual([...drawn], [live().ink32, 0, live().paper32]);
	assert.deepEqual([...kept], [...drawn]);
	assert.equal(told, 1);
});

test('the script before the first paint takes the pick, else the system setting', () => {
	const run = (stored: string | null | Error, system: boolean) => {
		const root = { dataset: {} as Record<string, string> };
		const storage = { getItem: (key: string) => { assert.equal(key, THEME_KEY); if (stored instanceof Error) throw stored; return stored; } };
		new Function('document', 'localStorage', 'matchMedia', THEME_SCRIPT)({ documentElement: root }, storage, () => ({ matches: system }));
		return root.dataset.theme;
	};
	assert.equal(run(null, true), 'dark');
	assert.equal(run(null, false), 'light');
	assert.equal(run('light', true), 'light');
	assert.equal(run('dark', false), 'dark');
	assert.equal(run('other', true), 'dark');
	assert.equal(run(new Error('blocked'), true), 'dark');
});
