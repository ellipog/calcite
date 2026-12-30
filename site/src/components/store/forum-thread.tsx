'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { api, ApiError } from '@/lib/store/admin';
import { FORUM_BASE } from '@/lib/store/config';
import { sameAccount } from '@/lib/store/creators';
import { forumError, postParts, postPath, threadPath, type Conversation, type Post, type Thread } from '@/lib/store/forum';
import { useStore, useStoreAccount } from './context';
import { Author, ReadStatus, SignIn, Topic, useForumRead } from './forum-common';
import { Editor } from './forum-editor';
import { DeletePost, Evidence, Moderation, ReportForm, type Change } from './forum-moderation';
import { Icon } from './icons';

function Copy({ path, code }: { path?: string; code?: string }) {
	const { forum: d, href } = useStore();
	const [status, setStatus] = useState<'copied' | 'failed'>();
	const [fallback, setFallback] = useState('');
	const copy = async () => {
		const text = code ?? new URL(href(path!), location.origin).href;
		try {
			await navigator.clipboard.writeText(text);
			setStatus('copied');
		} catch {
			setFallback(text);
			setStatus('failed');
		}
	};
	return (
		<>
			<button onClick={copy} aria-live="polite">{status === 'copied' ? (path ? d.copied : d.codeCopied) : (path ? d.copyLink : d.code)}</button>
			{status === 'failed' && <label>{d.copiedFailed} <textarea readOnly onFocus={(e) => e.target.select()} value={fallback} /></label>}
		</>
	);
}

/** Only paired, fenced code blocks have special meaning. Everything else stays plain text. */
export function PostText({ body }: { body: string }) {
	const parts = postParts(body);
	return (
		<div className="forum-text">
			{parts.map((text, i) => i % 2 === 0
				? text && <p key={i} dir="auto">{text}</p>
				: <div key={i}><pre><code>{text}</code></pre><Copy code={text} /></div>)}
		</div>
	);
}

function Message({ thread, post, writable, refresh }: { thread: Thread; post: Post; writable: boolean; refresh: () => void }) {
	const { forum: d, href, intl } = useStore();
	const router = useRouter();
	const account = useStoreAccount();
	const [reporting, setReporting] = useState(false);
	const [editing, setEditing] = useState(false);
	const [sent, setSent] = useState(false);
	const [pending, setPending] = useState(false);
	const [error, setError] = useState<unknown>();
	const root = thread.id === post.id;
	const solution = thread.solution === post.id;
	const mine = !!account && sameAccount(account.account, post.author);
	const visible = !thread.hidden && !thread.archived && !post.hidden && !post.deleted;
	const canPost = writable && visible && !thread.locked;
	const admin = writable && account?.admin;
	const maySolve = account && !root && thread.kind === 'question' && sameAccount(account.account, thread.author);
	const change = async (body: Change) => {
		if (pending || !account || !writable) return;
		setPending(true);
		setError(undefined);
		try {
			const result = await api<{ changed: boolean }>('POST', '/forum/' + thread.id, account.form_token, body);
			if (typeof result?.changed !== 'boolean') throw new Error();
			if (body.action === 'report') {
				setReporting(false);
				setSent(true);
				if (!admin) return;
			}
			if (body.action === 'dismiss' && post.deleted) {
				// The report may be the only reason the thread is still visible to an admin.
				router.replace(href(FORUM_BASE + '?filter=reported'));
				return;
			}
			if (body.action === 'delete' || body.action === 'erase_account') {
				setEditing(false);
				if (mine) {
					try { sessionStorage.removeItem(['calcite.forum', account.account.account_id, 'edit', post.id].join('.')); }
					catch { /* Storage can be disabled. */ }
				}
				// Erasing several posts can also remove the final reply to a deleted opener.
				if (body.action === 'erase_account' || (root && !thread.replies) || (thread.deleted && thread.replies === 1)) {
					router.replace(href(FORUM_BASE));
					return;
				}
				if (root) router.refresh();
			}
			refresh();
		} catch (e) { setError(e); }
		finally { setPending(false); }
	};
	return (
		<article className="forum-message" id={'post-' + post.id} data-solution={solution || undefined} data-hidden={post.hidden || undefined}>
			{solution && <strong className="forum-badge">{d.solution}</strong>}{' '}
			<Author post={post} />{' '}
			{post.deleted ? <p className="forum-text">{d.deletedBody}</p> : <PostText body={post.body} />}
			{account?.admin && <Evidence post={post} />}
			{editing && account && canPost && <Editor account={account} target={{ mode: 'edit', thread: thread.id, post }}
				cancel={() => setEditing(false)} done={() => { setEditing(false); refresh(); if (root) router.refresh(); }} />}
			<fieldset className="forum-actions" disabled={pending} aria-busy={pending}>
				{root && visible && (writable && account ? (
					<>
						<button aria-pressed={thread.voted} onClick={() => change({ action: 'vote', enabled: !thread.voted })}>
							<Icon name="up" /> {thread.votes} · {thread.voted ? d.unvote : d.vote}
						</button>
						<button aria-pressed={thread.following} onClick={() => change({ action: 'follow', enabled: !thread.following })}>
							<Icon name={thread.following ? 'saved' : 'save'} /> {thread.following ? d.unfollow : d.follow}
						</button>
					</>
				) : <span><Icon name="up" /> {thread.votes}</span>)}
				{canPost && account && <a href="#reply">{d.reply}</a>}
				{writable && visible && maySolve && <button onClick={() => change({ action: 'solve', post: post.id, enabled: !solution })}>{solution ? d.removeSolution : d.markSolution}</button>}
				{canPost && mine && !editing && <button onClick={() => setEditing(true)}>{d.edit}</button>}
				<Copy path={postPath(thread.id, post.id)} />
				{writable && visible && account && !mine && <button disabled={sent} aria-expanded={reporting}
					onClick={() => setReporting(!reporting)}>{sent ? d.reportSent : d.report}</button>}
				{writable && mine && !post.deleted && (visible || admin) && <DeletePost post={post} change={change} admin={!!admin} />}
			</fieldset>
			{reporting && writable && visible && <ReportForm post={post} pending={pending} cancel={() => setReporting(false)} change={change} />}
			{admin && <Moderation thread={thread} post={post} mine={mine} pending={pending} change={change} />}
			{root && thread.solution && <Link className="link" href={href(postPath(thread.id, thread.solution))}>{d.solution} ↓</Link>}
			{error != null && <p role="alert">{forumError(d, error, false, intl)} {error instanceof ApiError && error.status === 401 && <SignIn path={threadPath(thread.id)} />}</p>}
		</article>
	);
}

export function ThreadPage({ id, focus }: { id: number; focus: number }) {
	const { forum: d, href, forumMode } = useStore();
	const account = useStoreAccount();
	const [pages, setPages] = useState<string[]>([focus ? String(focus - 1) : '']);
	const [posted, setPosted] = useState(0);
	const cursor = pages.at(-1);
	const read = useForumRead<Conversation>('/forum/' + id + '?limit=30' + (cursor ? '&after=' + cursor : ''));
	const page = read.data;
	const notice = forumMode === 'read_only' ? d.readOnly : page?.viewer_blocked ? d.blockedNotice : '';
	const writable = forumMode === 'on' && !notice;
	const jump = posted || (pages.length === 1 ? focus : 0);
	useEffect(() => {
		if (!page || read.busy) return;
		if (jump) document.getElementById('post-' + jump)?.scrollIntoView({ block: 'center' });
		else if (pages.length > 1) document.getElementById('replies')?.scrollIntoView();
	}, [page, read.busy, pages, jump]);
	return (
		<div className="forum forum-thread">
			<Link className="forum-back" href={href(FORUM_BASE)}><Icon name="back" /> {d.back}</Link>{' '}
			{page && (
				<>
					<Topic thread={page.thread} />{' '}
					<h1>{page.thread.deleted ? d.deleted : page.thread.title || d.comment}</h1>
					{notice && <p className="forum-join" role="status">{notice}</p>}{' '}
					<Message thread={page.thread} post={page.thread} writable={writable} refresh={read.reload} />
					<div id="replies" className="forum-heading">
						<h2>{d.replies} · {page.thread.replies}</h2>
						{cursor && <Link className="link" href={href(threadPath(id))} onClick={() => { setPages(['']); setPosted(0); }}>{d.first}</Link>}
					</div>
					{jump > 0 && !read.busy && !page.replies.some((post) => post.id === jump) && <p role="status">{d.missing}</p>}
					{page.replies.map((post) => <Message key={post.id} thread={page.thread} post={post} writable={writable} refresh={read.reload} />)}
					<div className="forum-controls">
						{pages.length > 1 && <button className="btn" onClick={() => setPages(pages.slice(0, -1))}>{d.previous}</button>}
						{page.next && <button className="btn" onClick={() => { setPages([...pages, page.next!]); setPosted(0); }}>{d.next}</button>}
					</div>
					{writable && !page.thread.hidden && !page.thread.archived && !page.thread.locked && <div id="reply" tabIndex={-1}>
						{account ? <Editor account={account} target={{ mode: 'reply', thread: id }} done={(reply) => {
							setPosted(reply);
							if (page.next || page.replies.length >= 30) setPages([String(reply - 1)]);
							else read.reload();
						}} /> : account === null && <p className="forum-join">{d.signInHint} <SignIn path={threadPath(id)} /></p>}
					</div>}
				</>
			)}
			<ReadStatus {...read} />
		</div>
	);
}
