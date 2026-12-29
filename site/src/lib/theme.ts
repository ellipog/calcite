// Light, until a reader picks dark, whatever the system's setting. The pick is kept in this browser.

import { useSyncExternalStore } from 'react';
import { live, onTheme, show, theme, type Theme } from './dither/ink';
import { DARK_PAPER, INK, PAPER } from './dither/math';

export const THEME_KEY = 'calcite-theme';

/** Runs in the head, before anything is painted. */
export const THEME_SCRIPT = `(function(){var t;try{t=localStorage.getItem('${THEME_KEY}')}catch(e){}document.documentElement.dataset.theme=t==='dark'?'dark':'light'})()`;

function chosen(): Theme {
	try {
		return localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light';
	} catch {
		// no storage: what the page shows already
		return theme();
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
		if (next === 'dark') localStorage.setItem(THEME_KEY, next);
		else localStorage.removeItem(THEME_KEY);
	} catch {
		// no storage: the pick lasts as long as the page
	}
	apply(next);
}

/** Keeps the page on the right theme as another tab changes it. */
export function watchTheme() {
	const sync = () => apply(chosen());
	const stored = (e: StorageEvent) => (e.key === THEME_KEY || e.key === null) && sync();
	sync();
	addEventListener('storage', stored);
	return () => removeEventListener('storage', stored);
}

export const useTheme = (): Theme => useSyncExternalStore(onTheme, theme, () => 'light');
/** The page's ink, for tiles made while rendering. */
export const useInk = (): string => useSyncExternalStore(onTheme, () => live().ink, () => INK);
