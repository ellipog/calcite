'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { signInTo } from '@/lib/store/admin';
import { FORUM_BASE, projectPath } from '@/lib/store/config';
import { KINDS, appendPage, filtersFrom, queryFor, threadPath, type Filter, type Filters, type Kind, type Listing, type Plugin, type Thread } from '@/lib/store/forum';
import { useStore, useStoreAccount } from './context';
import { Author, ReadStatus, SignIn, Stamp, Topic, useForumRead } from './forum-common';
import { Destination, Editor, Versions } from './forum-editor';
import { Icon } from './icons';
import { Select } from './parts';

export function ThreadRow({ thread, name }: { thread: Thread; name?: string }) {
	const { forum: d, href } = useStore();
	const path = href(threadPath(thread.id));
	return (
		<li className="forum-row">
			<div>
				<Topic thread={thread} name={name} />
				<h3><Link href={path} prefetch={false}>{thread.title || thread.body}</Link></h3>{' '}
				{thread.title && <p>{thread.body}</p>}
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

/** Remount the list on filter changes so cursors are never shared across searches. */
function ThreadList({ query, compact, plugins, reset }: { query: string; compact?: boolean; plugins: Plugin[]; reset?: () => void }) {
	const { forum: d } = useStore();
	const [page, setPage] = useState<{ previous: Thread[]; after: string }>({ previous: [], after: '' });
	const params = new URLSearchParams(query);
	params.set('limit', compact ? '5' : '20');
	if (page.after) params.set('after', page.after);
	const read = useForumRead<Listing>('/forum?' + params, params.has('q') ? 240 : 0);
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

export function Forum({ plugins }: { plugins: Plugin[] }) {
	const { forum: d, href } = useStore();
	const account = useStoreAccount();
	const router = useRouter();
	const params = useSearchParams();
	const filters = filtersFrom(params, plugins);
	// The router can finish an old navigation after another keystroke. Let the browser own
	// the field while typing, and sync it on back, forward and links to other areas.
	const search = useRef<HTMLInputElement>(null);
	useEffect(() => {
		const field = search.current;
		if (field && field.value.trim() !== filters.q && filtersFrom(new URLSearchParams(location.search), plugins).q === filters.q) {
			field.value = filters.q;
		}
	}, [filters.q, plugins]);
	const [writing, setWriting] = useState(false);
	const query = queryFor(filters);
	const update = (changes: Partial<Filters>) => {
		const path = href(FORUM_BASE + queryFor({ ...filters, ...changes }));
		window.history.replaceState(null, '', path);
	};
	const reset = () => {
		if (search.current) search.current.value = '';
		window.history.replaceState(null, '', href(FORUM_BASE));
	};
	const tabs: [Filter | '', string][] = [['', d.all], ['unanswered', d.unanswered], ['solved', d.solved]];
	if (account) tabs.push(['mine', d.mine], ['following', d.following]);
	if (account?.admin) tabs.push(['reported', d.reported], ['hidden', d.hiddenPosts]);
	return (
		<div className="forum">
			<header className="forum-hero">
				<h1>{d.title}</h1>{' '}
				<p>{d.description}</p>
				{account
					? <button className="action" aria-expanded={writing} onClick={() => setWriting(!writing)}><Icon name={writing ? 'close' : 'add'} /> {writing ? d.close : d.newThread}</button>
					: <a className="action" href={signInTo(href(FORUM_BASE))} data-pending={account === undefined ? '' : undefined}>{d.signIn}</a>}
			</header>
			{writing && account && <Editor account={account} target={{ mode: 'new', plugins, filters }} cancel={() => setWriting(false)} done={(id) => router.push(href(threadPath(id)))} />}
			<div className="forum-grid">
				<aside>
					<div className="forum-filters" role="group" aria-label={d.discussions}>
						{tabs.map(([filter, text]) => (
							<button key={filter} aria-pressed={filters.filter === filter} onClick={() => update({ filter })}>{text}</button>
						))}
					</div>
					<Destination all plugins={plugins} {...filters} onChange={update} />
					{filters.plugin && <Versions plugin={filters.plugin} value={filters.version} onChange={(version) => update({ version })} />}
					<Select label={d.type} value={filters.kind} options={[['', d.allTypes], ...KINDS.map((k): [string, string] => [k, d[k]])]} onChange={(kind) => update({ kind: kind as Kind | '' })} />
					{query && <button className="link" onClick={reset}>{d.reset}</button>}
				</aside>
				<div>
					<div className="forum-search">
						<Icon name="search" size={22} />
						<input type="search" ref={search} aria-label={d.search} placeholder={d.search} defaultValue={filters.q} onChange={(e) => {
							const q = [...e.target.value].slice(0, 200).join('');
							if (q !== e.target.value) e.target.value = q;
							update({ q });
						}} />
						{filters.q && <button aria-label={d.clearSearch} onClick={() => { update({ q: '' }); search.current?.focus(); }}><Icon name="close" /></button>}
					</div>
					<ThreadList key={query} query={query} plugins={plugins} reset={query ? reset : undefined} />
				</div>
			</div>
		</div>
	);
}

export function PluginDiscussions({ plugin, versions, selected }: { plugin: string; versions: string[]; selected: string }) {
	const { forum: d, href } = useStore();
	const account = useStoreAccount();
	const [posted, setPosted] = useState(0);
	const query = queryFor({ plugin });
	return (
		<section id="discussions" className="forum forum-inline">
			<div className="forum-heading">
				<h2>{d.discussions}</h2>{' '}
				<Link className="link" href={href(FORUM_BASE + query)}>{d.seeAll}</Link>
			</div>{' '}
			{account
				? <Editor account={account} target={{ mode: 'comment', plugin, versions, selected }} done={setPosted} />
				: account === null && <p className="forum-join">{d.signInHint} <SignIn path={projectPath(plugin)} /></p>}
			{posted > 0 && <p role="status">{d.commentPosted} · <Link className="link" href={href(threadPath(posted))}>{d.reply}</Link></p>}
			<ThreadList key={posted} compact query={query} plugins={[]} />
		</section>
	);
}
