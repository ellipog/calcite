'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api, ApiError } from '@/lib/store/admin';
import { FORUM_BASE } from '@/lib/store/config';
import { sameAccount } from '@/lib/store/creators';
import { forumError, postPath, threadPath, type Conversation, type Post, type Thread } from '@/lib/store/forum';
import { useStore, useStoreAccount } from './context';
import { Author, ReadStatus, SignIn, Topic, useForumRead } from './forum-common';
import { Editor } from './forum-editor';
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
	const parts = body.split('```');
	if (parts.length % 2 === 0) {
		const tail = parts.pop();
		parts[parts.length - 1] += '```' + tail;
	}
	return (
		<div className="forum-text">
			{parts.map((text, i) => i % 2 === 0
				? text && <p key={i} dir="auto">{text}</p>
				: <div key={i}><pre><code>{text}</code></pre><Copy code={text} /></div>)}
		</div>
	);
}

type Change =
	| { action: 'vote' | 'follow'; enabled: boolean }
	| { action: 'moderate' | 'solve'; post: number; enabled: boolean }
	| { action: 'report' | 'dismiss'; post: number };

function Message({ thread, post, refresh }: { thread: Thread; post: Post; refresh: () => void }) {
	const { forum: d, href } = useStore();
	const account = useStoreAccount();
	const [editing, setEditing] = useState(false);
	const [sent, setSent] = useState(false);
	const [pending, setPending] = useState(false);
	const [error, setError] = useState<unknown>();
	const root = thread.id === post.id;
	const solution = thread.solution === post.id;
	const mine = account && sameAccount(account.account, post.author);
	const visible = !thread.hidden && !post.hidden;
	const maySolve = account && !root && thread.kind === 'question' && sameAccount(account.account, thread.author);
	const change = async (body: Change) => {
		if (pending || !account) return;
		setPending(true);
		setError(undefined);
		try {
			const result = await api<{ changed: boolean }>('POST', '/forum/' + thread.id, account.form_token, body);
			if (typeof result?.changed !== 'boolean') throw new Error();
			if (body.action === 'report') setSent(true);
			else refresh();
		} catch (e) { setError(e); }
		finally { setPending(false); }
	};
	return (
		<article className="forum-message" id={'post-' + post.id} data-solution={solution || undefined} data-hidden={post.hidden || undefined}>
			{solution && <strong className="forum-badge">{d.solution}</strong>}{' '}
			<Author post={post} />{' '}
			<PostText body={post.body} />
			{editing && account && visible && <Editor account={account} target={{ mode: 'edit', thread: thread.id, post }}
				cancel={() => setEditing(false)} done={() => { setEditing(false); refresh(); }} />}
			<fieldset className="forum-actions" disabled={pending} aria-busy={pending}>
				{root && visible && (account ? (
					<>
						<button aria-pressed={thread.voted} onClick={() => change({ action: 'vote', enabled: !thread.voted })}>
							<Icon name="up" /> {thread.votes} · {thread.voted ? d.unvote : d.vote}
						</button>
						<button aria-pressed={thread.following} onClick={() => change({ action: 'follow', enabled: !thread.following })}>
							<Icon name={thread.following ? 'saved' : 'save'} /> {thread.following ? d.unfollow : d.follow}
						</button>
					</>
				) : <span><Icon name="up" /> {thread.votes}</span>)}
				{visible && account && <a href="#reply">{d.reply}</a>}
				{visible && maySolve && <button onClick={() => change({ action: 'solve', post: post.id, enabled: !solution })}>{solution ? d.removeSolution : d.markSolution}</button>}
				{visible && mine && !editing && <button onClick={() => setEditing(true)}>{d.edit}</button>}
				<Copy path={postPath(thread.id, post.id)} />
				{visible && account && !mine && <button disabled={sent} onClick={() => change({ action: 'report', post: post.id })}>{sent ? d.reportSent : d.report}</button>}
				{account?.admin && (
					<>
						{post.reported && <button onClick={() => change({ action: 'dismiss', post: post.id })}>{d.dismiss}</button>}
						<button className="danger" onClick={() => change({ action: 'moderate', post: post.id, enabled: !post.hidden })}>{post.hidden ? d.restore : d.hide}</button>
					</>
				)}
			</fieldset>
			{root && thread.solution && <Link className="link" href={href(postPath(thread.id, thread.solution))}>{d.solution} ↓</Link>}
			{error != null && <p role="alert">{forumError(d, error)} {error instanceof ApiError && error.status === 401 && <SignIn path={threadPath(thread.id)} />}</p>}
		</article>
	);
}

export function ThreadPage({ id, focus }: { id: number; focus: number }) {
	const { forum: d, href } = useStore();
	const account = useStoreAccount();
	const [pages, setPages] = useState<string[]>([focus ? String(focus - 1) : '']);
	const [posted, setPosted] = useState(0);
	const cursor = pages.at(-1);
	const read = useForumRead<Conversation>('/forum/' + id + '?limit=30' + (cursor ? '&after=' + cursor : ''));
	const page = read.data;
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
					<h1>{page.thread.title || d.comment}</h1>{' '}
					<Message thread={page.thread} post={page.thread} refresh={read.reload} />
					<div id="replies" className="forum-heading">
						<h2>{d.replies} · {page.thread.replies}</h2>
						{cursor && <Link className="link" href={href(threadPath(id))} onClick={() => { setPages(['']); setPosted(0); }}>{d.first}</Link>}
					</div>
					{jump > 0 && !read.busy && !page.replies.some((post) => post.id === jump) && <p role="status">{d.missing}</p>}
					{page.replies.map((post) => <Message key={post.id} thread={page.thread} post={post} refresh={read.reload} />)}
					<div className="forum-controls">
						{pages.length > 1 && <button className="btn" onClick={() => setPages(pages.slice(0, -1))}>{d.previous}</button>}
						{page.next && <button className="btn" onClick={() => { setPages([...pages, page.next!]); setPosted(0); }}>{d.next}</button>}
					</div>
					{!page.thread.hidden && <div id="reply" tabIndex={-1}>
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
