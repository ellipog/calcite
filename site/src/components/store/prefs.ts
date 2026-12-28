'use client';

// What a reader keeps in this browser: the projects they saved, the grid they like and whether they
// want texts as their creators wrote them. Storage can
// be blocked, full or missing (private windows, previews), so every read and write is guarded and a
// failed write still updates the page for this visit. A save is also counted by the directory,
// with nothing about who saved it (CAL-2310); unsaving takes nothing off.

import { useCallback, useSyncExternalStore } from 'react';
import { countSave } from '@/lib/store/visits';

const SAVED = 'calcite.store.saved';
// Named for the four grid sizes it once held; any of them but the list is the grid now.
const LAYOUT = 'calcite.store.density';
const ORIGINALS = 'calcite.store.originals';

export const LAYOUTS = ['grid', 'list'] as const;
export type Layout = (typeof LAYOUTS)[number];

const memory = new Map<string, string>();
// Keys whose last write did not reach storage: storage may still hold an older value for them.
const unsaved = new Set<string>();
const listeners = new Set<() => void>();

function read(key: string): string | null {
	if (!unsaved.has(key)) {
		try {
			const value = window.localStorage.getItem(key);
			if (value !== null) return value;
		} catch {}
	}
	return memory.get(key) ?? null;
}

function write(key: string, value: string) {
	memory.set(key, value);
	try {
		window.localStorage.setItem(key, value);
		unsaved.delete(key);
	} catch {
		unsaved.add(key);
	}
	for (const l of listeners) l();
}

// The last browse address per language in this visit, so a project's back link returns to it.
const browse = new Map<string, string>();
export const rememberBrowse = (path: string, url: string) => void browse.set(path, url);
export const browseUrl = (path: string): string | undefined => browse.get(path);

// The Plugins link on the browse page itself: the router stays where it is, so the page takes its own
// filters off.
const BROWSE_ALL = 'calcite:browse-all';
export const browseAll = () => void window.dispatchEvent(new Event(BROWSE_ALL));
export function onBrowseAll(listener: () => void) {
	window.addEventListener(BROWSE_ALL, listener);
	return () => window.removeEventListener(BROWSE_ALL, listener);
}

function subscribe(listener: () => void) {
	listeners.add(listener);
	const onStorage = (e: StorageEvent) => {
		if (e.key === SAVED || e.key === LAYOUT || e.key === ORIGINALS) listener();
	};
	window.addEventListener('storage', onStorage);
	return () => {
		listeners.delete(listener);
		window.removeEventListener('storage', onStorage);
	};
}

/** The saved project IDs, as stored: a stable string, so the snapshot compares by value. */
const savedRaw = () => read(SAVED) ?? '';
const noneSaved = () => '';

export function useSaved(): [ReadonlySet<string>, (id: string) => void] {
	const raw = useSyncExternalStore(subscribe, savedRaw, noneSaved);
	const set = new Set(raw.split(',').filter(Boolean));
	const toggle = useCallback((id: string) => {
		const next = new Set(savedRaw().split(',').filter(Boolean));
		if (next.has(id)) next.delete(id);
		else {
			next.add(id);
			countSave(id);
		}
		write(SAVED, [...next].join(','));
	}, []);
	return [set, toggle];
}

const layoutNow = (): Layout => (read(LAYOUT) === 'list' ? 'list' : 'grid');
const layoutFirst = (): Layout => 'grid';

export function useLayout(): [Layout, (layout: Layout) => void] {
	const layout = useSyncExternalStore(subscribe, layoutNow, layoutFirst);
	return [layout, useCallback((next: Layout) => write(LAYOUT, next), [])];
}

const originalsNow = () => read(ORIGINALS) === '1';
const originalsFirst = () => false;

/** Whether the reader wants texts as written rather than translated by their browser. */
export function useOriginals(): [boolean, (originals: boolean) => void] {
	const originals = useSyncExternalStore(subscribe, originalsNow, originalsFirst);
	return [originals, useCallback((next: boolean) => write(ORIGINALS, next ? '1' : ''), [])];
}
