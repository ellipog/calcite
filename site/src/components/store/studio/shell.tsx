'use client';

// What every creator page shares: the session, the publisher's uploads and drafts as projects,
// the tabs, the status line, and one `run` that every write goes through, as the admin pages do.

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { stripLocale } from '@/lib/i18n/config';
import type { StoreDict } from '@/lib/i18n/store-en';
import { ApiError, session as loadSession, type Account, type Session } from '@/lib/store/admin';
import { ADMIN, STUDIO } from '@/lib/store/config';
import {
	draft as loadDraft,
	drafts as loadDrafts,
	emptyProfile,
	profile as loadProfile,
	projectsOf,
	publisherName,
	removeProject as deleteProject,
	takeOut as takeOutOfStore,
	saveDraft as putDraft,
	saveProfile as putProfile,
	uploads as loadUploads,
	withdrawUpload,
	type Draft,
	type ListedDraft,
	type Profile,
	type StudioProject,
	type Upload,
} from '@/lib/store/studio';
import { useStore } from '../context';
import { Problems } from '../admin/shell';
import { Gate, Workspace, WorkNav } from '../workspace';

/** `line`, with why the service refused when it said. */
export const because = (line: string, e: unknown) => (e instanceof ApiError && e.reason ? `${line}: ${e.reason}` : line);

function errorLines(d: StoreDict, e: unknown): string[] {
	if (e instanceof Problems) return e.lines;
	if (e instanceof ApiError) return [because(e.message || d.admin.failed, e)];
	if (e instanceof TypeError) return [d.admin.offline];
	return [d.admin.failed];
}

interface StudioValue {
	token: string;
	account: Account;
	/** What the store calls them: their profile's name, else their login, or empty with neither. */
	publisher: string;
	verified: boolean;
	uploads: Upload[] | null;
	projects: StudioProject[];
	drafts: ListedDraft[];
	/** The drafts opened or saved here by ID, whole. */
	opened: ReadonlyMap<string, Draft>;
	openDraft: (id: string) => Promise<void>;
	saveDraft: (d: Draft) => Promise<Draft>;
	/** Answers `draft` when a release is approved, so only the draft went. */
	removeProject: (id: string) => Promise<true | 'draft'>;
	withdraw: (u: Upload) => Promise<void>;
	/** Takes a release out of the store, or without one the whole plugin, and says whether the store's index shows it. */
	takeOut: (id: string, sha256?: string) => Promise<boolean>;
	profile: Profile;
	saveProfile: (p: Profile) => Promise<void>;
	reload: () => Promise<void>;
	/** Bumped by Refresh: pages load their data again when it changes. */
	version: number;
	run: (action: () => Promise<string | void>) => Promise<boolean>;
	fail: (e: unknown) => void;
	busy: boolean;
}

export const StudioContext = createContext<StudioValue | null>(null);

export function useStudio(): StudioValue {
	const value = useContext(StudioContext);
	if (!value) throw Error('useStudio outside StudioShell');
	return value;
}

type State = { kind: 'loading' } | { kind: 'out' } | { kind: 'in'; session: Session } | { kind: 'error'; lines: string[] };

export function StudioShell({ children }: { children: ReactNode }) {
	const { d, href } = useStore();
	const s = d.studio;
	const path = stripLocale(usePathname() ?? '').path.replace(/\/$/, '');
	const [state, setState] = useState<State>({ kind: 'loading' });
	const [version, setVersion] = useState(0);
	const [list, setList] = useState<Upload[] | null>(null);
	const [drafts, setDrafts] = useState<ListedDraft[]>([]);
	const [opened, setOpened] = useState<ReadonlyMap<string, Draft>>(() => new Map());
	const [profile, setProfile] = useState<Profile>(emptyProfile);
	const [status, setStatus] = useState<{ ok: boolean; lines: string[] } | null>(null);
	const [statusPath, setStatusPath] = useState(path);
	if (statusPath !== path) {
		setStatusPath(path);
		setStatus(null);
	}
	const [busy, setBusy] = useState(false);
	const running = useRef(false);
	const statusRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		let live = true;
		loadSession().then(
			(x) => live && setState(x ? { kind: 'in', session: x } : { kind: 'out' }),
			(e: unknown) => live && setState({ kind: 'error', lines: errorLines(d, e) }),
		);
		return () => {
			live = false;
		};
	}, [d]);

	const fail = useCallback(
		(e: unknown) => {
			if (e instanceof ApiError && e.status === 401) setState({ kind: 'out' });
			setStatus({ ok: false, lines: errorLines(d, e) });
		},
		[d],
	);

	const signedIn = state.kind === 'in';
	const reload = useCallback(async () => setList(await loadUploads()), []);
	useEffect(() => {
		if (!signedIn) return;
		let live = true;
		Promise.all([loadUploads(), loadDrafts(), loadProfile()]).then(
			([u, ds, p]) => {
				if (!live) return;
				setList(u);
				setDrafts(ds);
				setProfile(p);
			},
			(e: unknown) => live && fail(e),
		);
		return () => {
			live = false;
		};
	}, [signedIn, version, fail]);

	useEffect(() => {
		if (status) statusRef.current?.scrollIntoView({ block: 'nearest' });
	}, [status]);

	const run = useCallback(
		async (action: () => Promise<string | void>) => {
			if (running.current) return false;
			running.current = true;
			setBusy(true);
			setStatus(null);
			try {
				const message = await action();
				if (message) setStatus({ ok: true, lines: [message] });
				return true;
			} catch (e) {
				fail(e);
				return false;
			} finally {
				running.current = false;
				setBusy(false);
			}
		},
		[fail],
	);

	const token = state.kind === 'in' ? state.session.form_token : '';
	const openDraft = useCallback(async (id: string) => {
		const d = await loadDraft(id);
		setOpened((xs) => new Map(xs).set(d.id, d));
		// it may have been saved elsewhere since the list was read
		setDrafts((xs) => xs.map((x) => (x.id === d.id ? d : x)));
	}, []);
	const saveDraft = useCallback(
		async (d: Draft) => {
			const saved = await putDraft(token, d);
			setOpened((xs) => new Map(xs).set(saved.id, saved));
			setDrafts((xs) => [saved, ...xs.filter((x) => x.id !== saved.id)]);
			return saved;
		},
		[token],
	);
	/** Both lists again after a change, which an admin's decision can also have come before. When
	 *  they can't be read, what the change itself did still shows. */
	const reloadBoth = useCallback(async () => {
		const read = await Promise.all([loadUploads(), loadDrafts()]).catch(() => null);
		if (!read) return;
		setList(read[0]);
		setDrafts(read[1]);
	}, []);
	const removeProject = useCallback(
		async (id: string) => {
			try {
				const removed = await deleteProject(token, id);
				setDrafts((xs) => xs.filter((x) => x.id !== id));
				if (removed === true) setList((xs) => xs && xs.filter((x) => x.id !== id));
				return removed;
			} finally {
				await reloadBoth();
			}
		},
		[token, reloadBoth],
	);
	const withdraw = useCallback(
		async (u: Upload) => {
			try {
				await withdrawUpload(token, u.sha256);
				setList((xs) => xs && xs.filter((x) => x.sha256 !== u.sha256));
			} finally {
				await reloadBoth();
			}
		},
		[token, reloadBoth],
	);
	const takeOut = useCallback(
		async (id: string, sha256?: string) => {
			try {
				return (await takeOutOfStore(token, id, sha256)).served !== false;
			} finally {
				await reloadBoth();
			}
		},
		[token, reloadBoth],
	);
	const saveProfile = useCallback(async (p: Profile) => setProfile(await putProfile(token, p)), [token]);

	const projects = useMemo(() => projectsOf(list ?? [], drafts), [list, drafts]);

	const current = path.startsWith(`${STUDIO}/project`) || path === `${STUDIO}/new` ? STUDIO : path;

	if (state.kind === 'loading') return <div className="workspace" aria-busy />;
	if (state.kind === 'out') return <Gate title={s.publishFirst} next={href(path || STUDIO)} />;
	if (state.kind === 'error') return <Gate title={s.title} lines={state.lines} />;
	return (
		<Workspace
			title={s.title}
			nav={<StudioNav current={current} admin={state.session.admin === true} />}
			busy={busy}
			onRefresh={() => {
				setStatus(null);
				setVersion((v) => v + 1);
			}}
			outcome={status}
			outcomeRef={statusRef}
		>
			<StudioContext.Provider
				value={{ token, account: state.session.account, publisher: publisherName(profile.name, state.session.login), verified: state.session.verified === true, uploads: list, projects, drafts, opened, openDraft, saveDraft, removeProject, withdraw, takeOut, profile, saveProfile, reload, version, run, fail, busy }}
			>
				{children}
			</StudioContext.Provider>
		</Workspace>
	);
}

export function StudioNav({ current, admin }: { current: string; admin: boolean }) {
	const { d, href } = useStore();
	const s = d.studio;
	return (
		<WorkNav
			label={s.nav}
			current={current}
			pages={[
				[STUDIO, s.projects],
				[`${STUDIO}/performance`, s.performance],
				[`${STUDIO}/profile`, s.profile],
				[`${STUDIO}/publishing`, s.publishing],
			]}
		>
			{admin && <Link className="over" href={href(ADMIN)}>{d.admin.title}</Link>}
		</WorkNav>
	);
}
