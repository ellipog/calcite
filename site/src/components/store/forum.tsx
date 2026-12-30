'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { api, ApiError, signInTo, type Session } from '@/lib/store/admin';
import { FORUM_BASE, projectPath } from '@/lib/store/config';
import { isAccount } from '@/lib/store/creators';
import { KINDS, appendPage, filtersFrom, forumError, postPath, previewText, queryFor, threadPath, threadTitle, type Filter, type Filters, type Kind, type Listing, type Plugin, type Thread } from '@/lib/store/forum';
import { useStore, useStoreAccount } from './context';
import { Author, ReadStatus, SignIn, Stamp, Topic, useForumRead } from './forum-common';
import { Destination, Editor, Versions } from './forum-editor';
import { Icon } from './icons';
import { Select } from './parts';
import { Prompt } from './prompt';

export function ThreadRow({ thread, name }: { thread: Thread; name?: string }) {
	const { forum: d, href } = useStore();
	const path = href(postPath(thread.id, thread.moderation_post || thread.id));
	return (
		<li className="forum-row">
			<div>
				<Topic thread={thread} name={name} />
				<h3><Link href={path} prefetch={false}>{threadTitle(thread, d)}</Link></h3>{' '}
				{thread.title && !thread.deleted && <p>{previewText(thread.body)}</p>}
				<Author post={thread} />
			</div>
			<div className="forum-counts">
				<span title={d.vote}><Icon name="up" /> {thread.votes}</span>{' '}
				<Link href={path} prefetch={false} aria-label={d.replies + ' · ' + thread.replies}><Icon name="reply" /> {thread.replies}</Link>{' '}
				{thread.updated_at > thread.created_at && <Stamp time={thread.updated_at} />}
			</div>
		</li>
	);
}

type Viewer = { onBlocked: (blocked: boolean) => void };

/** Keep the editor mounted across searches and page changes once the viewer is known. */
function useListing(params: URLSearchParams, onBlocked: Viewer['onBlocked']) {
	const read = useForumRead<Listing>('/forum?' + params);
	useEffect(() => {
		if (read.data) onBlocked(!!read.data.viewer_blocked);
	}, [read.data, onBlocked]);
	return read;
}

/** Remount the list on filter changes so cursors are never shared across searches. */
function ThreadList({ query, compact, plugins, reset, onBlocked }: Viewer & {
	query: string; compact?: boolean; plugins: Plugin[]; reset?: () => void;
}) {
	const { forum: d } = useStore();
	const [page, setPage] = useState<{ previous: Thread[]; after: string }>({ previous: [], after: '' });
	const params = new URLSearchParams(query);
	params.set('limit', compact ? '5' : '20');
	if (page.after) params.set('after', page.after);
	const read = useListing(params, onBlocked);
	const threads = appendPage(page.previous, read.data?.threads ?? []);
	const next = read.data?.next;
	const names = new Map(plugins.map(({ id, name }) => [id, name]));
	return (
		<div className="forum-results" aria-busy={read.busy}>
			{threads.length > 0 && <ul>{threads.map((t) => <ThreadRow key={t.id} thread={t} name={names.get(t.plugin)} />)}</ul>}
			{read.data && !threads.length && (
				<p className="forum-status" role="status">
					{reset ? d.noMatches : d.empty}{' '}
					{reset && <button className="link" onClick={reset}>{d.reset}</button>}
				</p>
			)}
			<ReadStatus {...read} />
			{next && <button className="btn" onClick={() => setPage({ previous: threads, after: next })}>{d.loadMore}</button>}
		</div>
	);
}

type BlockedAccount = NonNullable<Listing['blocked_accounts']>[number];

// A reader may have submitted votes or reports but have no surviving post.
export function ModerateAccount({ account, reload }: { account: Session; reload: () => void }) {
	const { forum: d } = useStore();
	const [id, setId] = useState('');
	const [action, setAction] = useState<'block' | 'erase_account'>();
	const [pending, setPending] = useState(false);
	const [status, setStatus] = useState('');
	const [error, setError] = useState<unknown>();
	const valid = isAccount('github', id) && id !== account.account.account_id;
	const submit = async () => {
		if (pending || !action || !valid) return;
		setAction(undefined);
		setPending(true);
		setError(undefined);
		setStatus('');
		try {
			const result = await api<{ changed: boolean }>('POST', '/forum', account.form_token,
				{ action, provider: 'github', account_id: id });
			if (typeof result?.changed !== 'boolean') throw new Error();
			if (action === 'block') {
				setStatus(result.changed ? d.blockedDone : d.alreadyBlocked);
				reload();
			} else setStatus(result.changed ? d.erased : d.nothingToErase);
			setId('');
		} catch (e) { setError(e); }
		finally { setPending(false); }
	};
	return <details className="forum-erase">
		<summary>{d.manageAccount}</summary>
		<div className="forum-editor">
			<fieldset disabled={pending}>
				<label>{d.accountId}
					<input inputMode="numeric" required maxLength={20} value={id} aria-invalid={!!id && !valid}
						onChange={(event) => { setId(event.target.value.trim()); setError(undefined); setStatus(''); }} />
				</label>
				{valid && <div className="forum-controls">
					<button className="btn" onClick={() => setAction('block')}>{d.block}</button>
					<button className="btn" onClick={() => setAction('erase_account')}>{d.eraseAccount}</button>
				</div>}
			</fieldset>
			{error != null && <p role="alert">{forumError(d, error)}</p>}
			{pending && <p role="status">{d.loading}</p>}
			{status && <p role="status">{status}</p>}
		</div>
		{action && <Prompt title={action === 'block' ? d.confirmBlock : d.confirmErase}
			keep={d.cancel} act={d.confirm} onKeep={() => setAction(undefined)} onAct={submit}>
			<p>{d.accountId} <strong>#{id}</strong></p>
		</Prompt>}
	</details>;
}

/** An account can still be unblocked after all of its posts have been erased. */
function BlockedAccounts({ account, onBlocked }: Viewer & { account: Session }) {
	const { forum: d, forumMode } = useStore();
	const [page, setPage] = useState<{ previous: BlockedAccount[]; after: string }>({ previous: [], after: '' });
	const [pending, setPending] = useState('');
	const [error, setError] = useState<unknown>();
	const params = new URLSearchParams({ filter: 'blocked', limit: '20' });
	if (page.after) params.set('after', page.after);
	const read = useListing(params, onBlocked);
	const accounts = [...page.previous, ...(read.data?.blocked_accounts ?? [])];
	const next = read.data?.next;
	const writable = forumMode === 'on' && read.data && !read.data.viewer_blocked;
	const unblock = async ({ provider, account_id }: BlockedAccount) => {
		if (!writable || pending || read.busy) return;
		setPending(account_id);
		setError(undefined);
		try {
			const result = await api<{ changed: boolean }>('POST', '/forum', account.form_token, { action: 'unblock', provider, account_id });
			if (typeof result?.changed !== 'boolean') throw new Error();
			setPage({ ...page, previous: page.previous.filter((a) => a.account_id !== account_id) });
			read.reload();
		} catch (e) { setError(e); }
		finally { setPending(''); }
	};
	return (
		<div className="forum-results" aria-busy={read.busy || !!pending}>
			<h2 className="forum-heading">{d.blocked}{read.data && !accounts.length && ' · 0'}</h2>
			<ul>{accounts.map((a) => (
				<li key={a.account_id} className="forum-row">
					<strong>{a.login && a.login + ' · '}GitHub #{a.account_id}</strong>{' '}
					{writable && <button className="btn" disabled={!!pending || read.busy} onClick={() => unblock(a)}>
						{pending === a.account_id ? d.loading : d.unblock}
					</button>}
				</li>
			))}</ul>
			{error != null && <p role="alert">{forumError(d, error)} {error instanceof ApiError && error.status === 401 && <SignIn path={FORUM_BASE + '?filter=blocked'} />}</p>}
			<ReadStatus {...read} />
			{next && <button className="btn" disabled={!!pending || read.busy} onClick={() => setPage({ previous: accounts, after: next })}>{d.loadMore}</button>}
			{writable && <ModerateAccount account={account} reload={() => {
				setPage({ previous: [], after: '' });
				read.reload();
			}} />}
		</div>
	);
}

function useFilters(plugins: Plugin[]) {
	const { href } = useStore();
	const params = useSearchParams();
	const filters = filtersFrom(params, plugins);
	const base = href(FORUM_BASE);
	const search = useRef<HTMLInputElement>(null);
	const pending = useRef<{ timer: number; url: string }>(undefined);
	const cancel = () => {
		window.clearTimeout(pending.current?.timer);
		pending.current = undefined;
	};
	useEffect(() => {
		const restore = () => {
			cancel();
			if (search.current) search.current.value = filtersFrom(new URLSearchParams(location.search), []).q;
		};
		window.addEventListener('popstate', restore);
		return () => { window.removeEventListener('popstate', restore); cancel(); };
	}, []);
	// A router update for an earlier search can land after the next keystroke.
	useEffect(() => {
		if (pending.current?.url === location.href) return;
		cancel();
		const field = search.current;
		if (field && field.value.trim() !== filters.q && filtersFrom(new URLSearchParams(location.search), plugins).q === filters.q) {
			field.value = filters.q;
		}
	}, [params, filters.q, plugins]);
	const update = (changes: Partial<Filters>) => {
		const latest = filtersFrom(new URLSearchParams(location.search), plugins);
		if (pending.current?.url === location.href && search.current) latest.q = search.current.value;
		cancel();
		const path = base + queryFor(changes.filter === 'blocked' ? changes : { ...latest, ...changes });
		if (location.pathname + location.search !== path) window.history.replaceState(null, '', path);
	};
	const type = (field: HTMLInputElement) => {
		cancel();
		const q = [...field.value].slice(0, 200).join('');
		if (field.value !== q) field.value = q;
		const url = location.href;
		const timer = window.setTimeout(() => {
			if (location.href === url) update({ q });
			else cancel();
		}, 300);
		pending.current = { timer, url };
	};
	const reset = () => {
		cancel();
		if (search.current) search.current.value = '';
		window.history.replaceState(null, '', base);
	};
	return { search, filters, type, update, reset };
}

export function Forum({ plugins }: { plugins: Plugin[] }) {
	const { forum: d, forumMode, href } = useStore();
	const account = useStoreAccount();
	const router = useRouter();
	const { search, filters, type, update, reset } = useFilters(plugins);
	const [writing, setWriting] = useState(false);
	const [blocked, setBlocked] = useState<boolean>();
	if (forumMode === 'off') return null;
	const notice = forumMode === 'read_only' ? d.readOnly : blocked ? d.blockedNotice : '';
	const query = queryFor(filters);
	const length = [...filters.q.trim()].length;
	const short = length > 0 && length < 3;
	const showAccounts = filters.filter === 'blocked';
	const tabs: [Filter | '', string][] = [['', d.all], ['unanswered', d.unanswered], ['solved', d.solved]];
	if (account) tabs.push(['mine', d.mine], ['following', d.following]);
	if (account?.admin) tabs.push(['reported', d.reported], ['hidden', d.hiddenPosts], ['blocked', d.blocked]);
	return (
		<div className="forum">
			<header className="forum-hero">
				<h1>{d.title}</h1>{' '}
				{notice ? <p role="status">{notice}</p> : account
					? <button className="action" disabled={blocked === undefined} aria-expanded={writing} onClick={() => setWriting(!writing)}><Icon name={writing ? 'close' : 'add'} /> {writing ? d.close : d.newThread}</button>
					: <a className="action" href={signInTo(href(FORUM_BASE))} data-pending={account === undefined ? '' : undefined}>{d.signIn}</a>}
			</header>
			{writing && !notice && account && <Editor account={account} target={{ mode: 'new', plugins, filters }} cancel={() => setWriting(false)} done={(id) => router.push(href(threadPath(id)))} />}
			<div className="forum-grid">
				<aside>
					<div className="forum-filters" role="group" aria-label={d.discussions}>
						{tabs.map(([filter, text]) => (
							<button key={filter} aria-pressed={filters.filter === filter} onClick={() => update({ filter })}>{text}</button>
						))}
					</div>
					{!showAccounts && <>
						<Destination all plugins={plugins} {...filters} onChange={update} />
						{filters.plugin && <Versions plugin={filters.plugin} value={filters.version} onChange={(version) => update({ version })} />}
						<Select label={d.type} value={filters.kind} options={[['', d.allTypes], ...KINDS.map((k): [string, string] => [k, d[k]])]} onChange={(kind) => update({ kind: kind as Kind | '' })} />
					</>}
					{query && <button className="link" onClick={reset}>{d.reset}</button>}
				</aside>
				{showAccounts && account?.admin && <BlockedAccounts account={account} onBlocked={setBlocked} />}
				{showAccounts && account !== undefined && !account?.admin && <p role="alert">{d.forbidden}</p>}
				{!showAccounts && <div>
					<div className="forum-search">
						<Icon name="search" size={22} />
						<input type="search" ref={search} aria-label={d.search} placeholder={d.search} defaultValue={filters.q} onChange={(e) => type(e.currentTarget)} />
						{filters.q && <button aria-label={d.clearSearch} onClick={() => { update({ q: '' }); search.current?.focus(); }}><Icon name="close" /></button>}
					</div>
					{short ? <p className="forum-status" role="status">{d.searchMin}</p>
						: <ThreadList key={query} query={query} plugins={plugins} reset={query ? reset : undefined} onBlocked={setBlocked} />}
				</div>}
			</div>
		</div>
	);
}

export function PluginDiscussions({ plugin, versions, selected }: { plugin: string; versions: string[]; selected: string }) {
	const { forum: d, forumMode, href } = useStore();
	const account = useStoreAccount();
	const [posted, setPosted] = useState(0);
	const [blocked, setBlocked] = useState<boolean>();
	if (forumMode === 'off') return null;
	const notice = forumMode === 'read_only' ? d.readOnly : blocked ? d.blockedNotice : '';
	const query = queryFor({ plugin });
	return (
		<section id="discussions" className="forum forum-inline">
			<div className="forum-heading">
				<h2>{d.discussions}</h2>{' '}
				<Link className="link" href={href(FORUM_BASE + query)}>{d.seeAll}</Link>
			</div>{' '}
			{notice ? <p className="forum-join" role="status">{notice}</p> : account
				? blocked === false && <Editor account={account} target={{ mode: 'comment', plugin, versions, selected }} done={setPosted} />
				: account === null && <p className="forum-join">{d.signInHint} <SignIn path={projectPath(plugin)} /></p>}
			{posted > 0 && <p role="status">{d.commentPosted} · <Link className="link" href={href(threadPath(posted))}>{d.reply}</Link></p>}
			<ThreadList key={posted} compact query={query} plugins={[]} onBlocked={setBlocked} />
		</section>
	);
}
