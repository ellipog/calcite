'use client';

// What the creator pages keep in this browser: draft listings, until their [directory] table goes
// into a bundle, and the publisher profile, until the service keeps profiles (CAL-1930). Storage
// can be blocked or full, so a failed write still updates the page for this visit.

import { useCallback, useSyncExternalStore } from 'react';
import { emptyProfile, type Draft, type Profile } from '@/lib/store/studio';

const DRAFTS = 'calcite.studio.drafts';
const PROFILE = 'calcite.studio.profile';

const memory = new Map<string, string>();
const listeners = new Set<() => void>();

function read(key: string): string {
	if (memory.has(key)) return memory.get(key) ?? '';
	try {
		return window.localStorage.getItem(key) ?? '';
	} catch {
		return '';
	}
}

function write(key: string, value: string) {
	memory.set(key, value);
	try {
		window.localStorage.setItem(key, value);
		memory.delete(key);
	} catch {}
	for (const l of listeners) l();
}

function subscribe(listener: () => void) {
	listeners.add(listener);
	const onStorage = (e: StorageEvent) => {
		if (e.key === DRAFTS || e.key === PROFILE) listener();
	};
	window.addEventListener('storage', onStorage);
	return () => {
		listeners.delete(listener);
		window.removeEventListener('storage', onStorage);
	};
}

function parsed<T>(raw: string, fallback: T): T {
	if (!raw) return fallback;
	try {
		return JSON.parse(raw) as T;
	} catch {
		return fallback;
	}
}

const NO_DRAFTS: Draft[] = [];
let draftsRaw = '';
let draftsValue: Draft[] = NO_DRAFTS;
function draftsSnapshot(): Draft[] {
	const raw = read(DRAFTS);
	if (raw !== draftsRaw) {
		draftsRaw = raw;
		const value = parsed<unknown>(raw, []);
		draftsValue = Array.isArray(value) ? (value as Draft[]) : NO_DRAFTS;
	}
	return draftsValue;
}

/** The drafts, and saving or deleting one by ID. */
export function useDrafts(): [Draft[], (d: Draft) => void, (id: string) => void] {
	const drafts = useSyncExternalStore(subscribe, draftsSnapshot, () => NO_DRAFTS);
	const save = useCallback((d: Draft) => {
		const rest = draftsSnapshot().filter((x) => x.id !== d.id);
		write(DRAFTS, JSON.stringify([{ ...d, updated: Date.now() }, ...rest]));
	}, []);
	const remove = useCallback((id: string) => write(DRAFTS, JSON.stringify(draftsSnapshot().filter((x) => x.id !== id))), []);
	return [drafts, save, remove];
}

const NO_PROFILE = emptyProfile();
let profileRaw = '';
let profileValue: Profile = NO_PROFILE;
function profileSnapshot(): Profile {
	const raw = read(PROFILE);
	if (raw !== profileRaw) {
		profileRaw = raw;
		profileValue = { ...NO_PROFILE, ...parsed<Partial<Profile>>(raw, {}) };
	}
	return profileValue;
}

export function useProfile(): [Profile, (p: Profile) => void] {
	const profile = useSyncExternalStore(subscribe, profileSnapshot, () => NO_PROFILE);
	return [profile, useCallback((p: Profile) => write(PROFILE, JSON.stringify(p)), [])];
}
