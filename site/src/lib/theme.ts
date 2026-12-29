// Light or dark: the system's setting, until a reader picks the other one. The pick is kept in
// this browser, and dropped when it's what the system says anyway.

import { useSyncExternalStore } from 'react';
import { live, onTheme, show, theme, type Theme } from './dither/ink';
import { DARK_PAPER, INK, PAPER } from './dither/math';

export const THEME_KEY = 'calcite-theme';
const DARK = '(prefers-color-scheme: dark)';

/** Runs in the head, before anything is painted. */
export const THEME_SCRIPT = `(function(){var t;try{t=localStorage.getItem('${THEME_KEY}')}catch(e){}document.documentElement.dataset.theme=t==='dark'||t==='light'?t:matchMedia('${DARK}').matches?'dark':'light'})()`;

const system = (): Theme => (matchMedia(DARK).matches ? 'dark' : 'light');
function chosen(): Theme | null {
	try {
		const t = localStorage.getItem(THEME_KEY);
		return t === 'dark' || t === 'light' ? t : null;
	} catch {
		return null;
	}
}

function apply(next: Theme) {
	show(next);
	// the browser's own bars: a tag React doesn't render, so a change of language leaves it alone or drops it whole
	let bar = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
	if (!bar) {
		bar = document.createElement('meta');
		bar.name = 'theme-color';
		document.head.append(bar);
	}
	bar.content = next === 'dark' ? DARK_PAPER : PAPER;
}

export function pickTheme(next: Theme) {
	try {
		if (next === system()) localStorage.removeItem(THEME_KEY);
		else localStorage.setItem(THEME_KEY, next);
	} catch {
		// no storage: the pick lasts as long as the page
	}
	apply(next);
}

/** Keeps the page on the right theme as the system or another tab changes it. */
export function watchTheme() {
	const sync = () => apply(chosen() ?? system());
	const stored = (e: StorageEvent) => (e.key === THEME_KEY || e.key === null) && sync();
	const mq = matchMedia(DARK);
	sync();
	mq.addEventListener('change', sync);
	addEventListener('storage', stored);
	return () => {
		mq.removeEventListener('change', sync);
		removeEventListener('storage', stored);
	};
}

export const useTheme = (): Theme => useSyncExternalStore(onTheme, theme, () => 'light');
/** The page's ink, for tiles made while rendering. */
export const useInk = (): string => useSyncExternalStore(onTheme, () => live().ink, () => INK);
