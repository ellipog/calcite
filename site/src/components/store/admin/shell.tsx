'use client';

// What every admin page shares: the session, the tabs with the pending count, the status line,
// and one `run` that every write goes through, so only one runs at a time and its outcome or the
// server's refusal shows in the status line.

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { stripLocale } from '@/lib/i18n/config';
import type { StoreDict } from '@/lib/i18n/store-en';
import { ApiError, pending as loadPending, session as loadSession, signInTo, type ReleaseDetails, type Session } from '@/lib/store/admin';
import { ADMIN, STORE_BASE } from '@/lib/store/config';
import { useStore } from '../context';
import { Icon } from '../icons';

/** A refusal the page itself found, one line per problem. */
export class Problems extends Error {
	constructor(readonly lines: string[]) {
		super(lines.join('\n'));
	}
}

function errorLines(d: StoreDict, e: unknown): string[] {
	if (e instanceof Problems) return e.lines;
	if (e instanceof ApiError) return [e.message || d.admin.failed];
	if (e instanceof TypeError) return [d.admin.offline];
	return [d.admin.failed];
}

interface AdminValue {
	/** The session's form token, which every write sends. */
	token: string;
	/** Bumped by Refresh: pages load their data again when it changes. */
	version: number;
	pending: ReleaseDetails[] | null;
	reloadPending: () => Promise<void>;
	/** Run one write or load; a returned string shows as its outcome. False if another is running. */
	run: (action: () => Promise<string | void>) => Promise<boolean>;
	/** Show a failed load in the status line. */
	fail: (e: unknown) => void;
	busy: boolean;
}

export const AdminContext = createContext<AdminValue | null>(null);

export function useAdmin(): AdminValue {
	const value = useContext(AdminContext);
	if (!value) throw Error('useAdmin outside AdminShell');
	return value;
}

type State = { kind: 'loading' } | { kind: 'out' } | { kind: 'in'; session: Session } | { kind: 'error'; lines: string[] };

export function AdminShell({ children }: { children: ReactNode }) {
	const { d, href } = useStore();
	const path = stripLocale(usePathname() ?? '').path.replace(/\/$/, '');
	const [state, setState] = useState<State>({ kind: 'loading' });
	const [version, setVersion] = useState(0);
	const [pending, setPending] = useState<ReleaseDetails[] | null>(null);
	const [status, setStatus] = useState<{ ok: boolean; lines: string[] } | null>(null);
	// A tab's outcome belongs to that tab: switching tabs clears it.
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
			(s) => live && setState(s ? { kind: 'in', session: s } : { kind: 'out' }),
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

	const admin = state.kind === 'in' && state.session.admin;
	const reloadPending = useCallback(async () => setPending(await loadPending()), []);
	useEffect(() => {
		if (!admin) return;
		let live = true;
		loadPending().then(
			(p) => live && setPending(p),
			(e: unknown) => live && fail(e),
		);
		return () => {
			live = false;
		};
	}, [admin, version, fail]);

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

	const tabs: [string, string, ReactNode][] = [
		[ADMIN, d.admin.reviews, pending && <small>{pending.length}</small>],
		[`${ADMIN}/webhooks`, d.admin.webhooks, null],
		[`${ADMIN}/featured`, d.admin.featured, null],
		[`${ADMIN}/verified`, d.admin.verified, null],
		[`${ADMIN}/mcp`, d.admin.mcp, null],
	];

	return (
		<div className="admin" aria-busy={busy || undefined}>
			<div className="admin-nav">
				<Link className="back" href={href(STORE_BASE)}>
					<Icon name="back" /> {d.meta.title}
				</Link>
			</div>
			<div className="admin-heading">
				<h1>{d.admin.title}</h1>
				{admin && (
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
				<div className="connect">
					<a className="action" href={signInTo(href(path || ADMIN))}>
						{d.studio.signIn} <Icon name="arrow" />
					</a>
				</div>
			)}
			{state.kind === 'in' && !state.session.admin && <p className="connect">{d.admin.notAdmin}</p>}
			{state.kind === 'error' && (
				<div role="status" className="status">
					{state.lines.map((l) => (
						<p key={l}>{l}</p>
					))}
				</div>
			)}
			{admin && (
				<>
					<nav className="tabs" aria-label={d.admin.nav}>
						{tabs.map(([to, label, extra]) => (
							<Link key={to} href={href(to)} aria-current={path === to ? 'page' : undefined}>
								{label} {extra}
							</Link>
						))}
					</nav>
					<div role="status" className="status" ref={statusRef} data-success={status?.ok || undefined}>
						{status?.lines.map((l, n) => (
							<p key={n}>{l}</p>
						))}
					</div>
					<AdminContext.Provider value={{ token: state.session.form_token, version, pending, reloadPending, run, fail, busy }}>{children}</AdminContext.Provider>
				</>
			)}
		</div>
	);
}

/** A "Required" or "Optional" mark after a field's name. */
export function Requirement({ required }: { required: boolean }) {
	const { d } = useStore();
	return <small className="requirement">{required ? d.admin.required : d.admin.optional}</small>;
}
