'use client';

// What every creator page shares: the session, the publisher's uploads and drafts as projects,
// the tabs, the status line, and one `run` that every write goes through, as the admin pages do.

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { stripLocale } from '@/lib/i18n/config';
import type { StoreDict } from '@/lib/i18n/store-en';
import { ApiError, session as loadSession, signInTo, type Account, type Session } from '@/lib/store/admin';
import { ADMIN, STORE_BASE, STUDIO } from '@/lib/store/config';
import {
	drafts as loadDrafts,
	emptyProfile,
	profile as loadProfile,
	projectsOf,
	removeDraft as deleteDraft,
	saveDraft as putDraft,
	saveProfile as putProfile,
	uploads as loadUploads,
	type Draft,
	type Profile,
	type StudioProject,
	type Upload,
} from '@/lib/store/studio';
import { useStore } from '../context';
import { Problems } from '../admin/shell';
import { Icon } from '../icons';

function errorLines(d: StoreDict, e: unknown): string[] {
	if (e instanceof Problems) return e.lines;
	if (e instanceof ApiError) return [e.message || d.admin.failed];
	if (e instanceof TypeError) return [d.admin.offline];
	return [d.admin.failed];
}

interface StudioValue {
	token: string;
	account: Account;
	uploads: Upload[] | null;
	projects: StudioProject[];
	drafts: Draft[];
	saveDraft: (d: Draft) => Promise<Draft>;
	removeDraft: (id: string) => Promise<void>;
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
	const [drafts, setDrafts] = useState<Draft[]>([]);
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
	const saveDraft = useCallback(
		async (d: Draft) => {
			const saved = await putDraft(token, d);
			setDrafts((xs) => [saved, ...xs.filter((x) => x.id !== saved.id)]);
			return saved;
		},
		[token],
	);
	const removeDraft = useCallback(
		async (id: string) => {
			await deleteDraft(token, id);
			setDrafts((xs) => xs.filter((x) => x.id !== id));
		},
		[token],
	);
	const saveProfile = useCallback(async (p: Profile) => setProfile(await putProfile(token, p)), [token]);

	const projects = useMemo(() => projectsOf(list ?? [], drafts), [list, drafts]);

	const current = path.startsWith(`${STUDIO}/project`) || path === `${STUDIO}/new` ? STUDIO : path;

	return (
		<div className="admin studio" aria-busy={busy || undefined}>
			<div className="admin-nav">
				<Link className="back" href={href(STORE_BASE)}>
					<Icon name="back" /> {d.meta.title}
				</Link>
			</div>
			<div className="admin-heading">
				<h1>{s.title}</h1>
				{signedIn && (
					<button
						type="button"
						className="link"
						onClick={() => {
							setStatus(null);
							setVersion((v) => v + 1);
						}}
					>
						{d.admin.refresh}
					</button>
				)}
			</div>
			{state.kind === 'out' && (
				<div className="creator-entry">
					<h2>{s.publishFirst}</h2>
					<a className="action" href={signInTo(href(path || STUDIO))}>
						{s.signIn} <Icon name="arrow" />
					</a>
				</div>
			)}
			{state.kind === 'error' && (
				<div role="status" className="status">
					{state.lines.map((l) => (
						<p key={l}>{l}</p>
					))}
				</div>
			)}
			{state.kind === 'in' && (
				<>
					<StudioNav current={current} admin={state.session.admin === true} />
					<div role="status" className="status" ref={statusRef} data-success={status?.ok || undefined}>
						{status?.lines.map((l, n) => (
							<p key={n}>{l}</p>
						))}
					</div>
					<StudioContext.Provider
						value={{ token, account: state.session.account, uploads: list, projects, drafts, saveDraft, removeDraft, profile, saveProfile, reload, version, run, fail, busy }}
					>
						{children}
					</StudioContext.Provider>
				</>
			)}
		</div>
	);
}

export function StudioNav({ current, admin }: { current: string; admin: boolean }) {
	const { d, href } = useStore();
	const s = d.studio;
	const tabs = [
		[STUDIO, s.projects],
		[`${STUDIO}/performance`, s.performance],
		[`${STUDIO}/profile`, s.profile],
		[`${STUDIO}/publishing`, s.publishing],
	];
	return (
		<nav className="tabs" aria-label={s.nav}>
			{tabs.map(([to, label]) => (
				<Link key={to} href={href(to)} aria-current={current === to ? 'page' : undefined}>{label}</Link>
			))}
			{admin && <Link href={href(ADMIN)}>{d.admin.title}</Link>}
		</nav>
	);
}
