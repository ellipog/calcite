'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api, ApiError, signInTo } from '@/lib/store/admin';
import { FORUM_BASE, projectPath } from '@/lib/store/config';
import { creatorPath } from '@/lib/store/creators';
import { forumError, queryFor, type Post, type Thread } from '@/lib/store/forum';
import { Avatar } from './avatar';
import { useStore } from './context';

/** Session-specific responses stay in the browser. Ignore a slow answer to an earlier search. */
export function useForumRead<T>(path: string, delay = 0) {
	const [revision, setRevision] = useState(0);
	const [answer, setAnswer] = useState<{ path: string; revision: number; data?: T; error?: unknown }>();
	useEffect(() => {
		let live = true;
		const timer = setTimeout(() => {
			api<T>('GET', path).then((data) => {
				if (!data || typeof data !== 'object' || !('threads' in data ? Array.isArray(data.threads)
					: 'thread' in data && data.thread && 'replies' in data && Array.isArray(data.replies))) throw new Error();
				if (live) setAnswer({ path, revision, data });
			}).catch((error) => {
				if (live) setAnswer({ path, revision, error });
			});
		}, delay);
		return () => { clearTimeout(timer); live = false; };
	}, [path, delay, revision]);
	const current = answer?.path === path ? answer : undefined;
	return {
		data: current?.data,
		error: current?.error,
		busy: current?.revision !== revision,
		reload: () => setRevision((n) => n + 1),
	};
}

export function ReadStatus({ busy, error, reload }: ReturnType<typeof useForumRead>) {
	const { forum: d } = useStore();
	if (busy) return <p className="forum-status" role="status">{d.loading}</p>;
	if (!error) return null;
	return <p className="forum-status" role="alert">{forumError(d, error, true)} {error instanceof ApiError && error.status === 401
		? <SignIn path={FORUM_BASE} />
		: <button className="link" onClick={reload}>{d.retry}</button>}</p>;
}

export function SignIn({ path }: { path: string }) {
	const { forum: d, href } = useStore();
	return <a className="btn" href={signInTo(href(path))}>{d.signIn}</a>;
}

export function Stamp({ time }: { time: number }) {
	const { intl } = useStore();
	const date = new Date(time * 1000);
	return <time dateTime={date.toISOString()} title={date.toLocaleString(intl)}>{date.toLocaleString(intl, { dateStyle: 'medium', timeStyle: 'short' })}</time>;
}

export function Author({ post }: { post: Post }) {
	const { forum: d, href } = useStore();
	if (post.deleted) return (
		<div className="forum-author">
			{d.deleted} <Stamp time={post.created_at} />{' '}
			{post.hidden && <b className="danger">{d.hidden}</b>}{' '}
			{post.reported && <><b className="danger">{d.reportedBadge}</b> <strong>{post.author.login} #{post.author.account_id}</strong></>}
		</div>
	);
	const label = post.author.login || d.anonymous;
	return (
		<div className="forum-author">
			<Avatar account={post.author} />{' '}
			{post.developer ? <Link href={href(creatorPath(post.author))}>{label}</Link> : <strong>{label}</strong>}{' '}
			{post.developer && <b className="forum-badge">{d.developer}</b>}{' '}
			<Stamp time={post.created_at} />{' '}
			{post.edited_at && <small>{d.edited}</small>}{' '}
			{post.hidden && <b className="danger">{d.hidden}</b>}{' '}
			{post.reported && <b className="danger">{d.reportedBadge}</b>}
		</div>
	);
}

export function Topic({ thread, name }: { thread: Thread; name?: string }) {
	const { forum: d, href } = useStore();
	const { plugin, version, area } = thread;
	return (
		<div className="forum-topic">
			{thread.solution && <b className="forum-badge">{d.solvedBadge}</b>}{' '}
			{thread.locked && <span>{d.locked}</span>}{' '}
			{thread.archived && <span>{d.archived}</span>}{' '}
			<span>{d[thread.kind]}</span>{' '}
			{thread.archived ? <span>{name || plugin}</span> : plugin
				? <Link href={href(projectPath(plugin))}>{name || plugin}</Link>
				: <Link href={href(FORUM_BASE + queryFor({ area }))}>{d[area || 'general']}</Link>}{' '}
			{version && (thread.archived ? <span>v{version}</span> : <Link href={href(FORUM_BASE + queryFor({ plugin, version }))}>v{version}</Link>)}
		</div>
	);
}
