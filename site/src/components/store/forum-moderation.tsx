'use client';

import { useState } from 'react';
import { previewText, validLines, type Post, type Thread } from '@/lib/store/forum';
import { useStore } from './context';
import { Stamp } from './forum-common';
import { Prompt } from './prompt';

export type Change =
	| { action: 'vote' | 'follow' | 'lock'; enabled: boolean }
	| { action: 'moderate' | 'solve' | 'block'; post: number; enabled: boolean }
	| { action: 'dismiss' | 'delete' | 'hide_all' | 'erase_account'; post: number }
	| { action: 'report'; post: number; reason: string };

type Action = { post: Post; change: (body: Change) => void };

function Confirm({ post, label, question, act }: { post: Post; label: string; question: string; act: () => void }) {
	const { forum: d } = useStore();
	const [open, setOpen] = useState(false);
	return <>
		<button className="danger" onClick={() => setOpen(true)}>{label}</button>
		{open && <Prompt title={question} keep={d.cancel} act={d.confirm} onKeep={() => setOpen(false)}
			onAct={() => { setOpen(false); act(); }}>
			{(!post.deleted || post.reported) && <p className="forum-excerpt" dir="auto">
				<strong>{post.author.login || d.anonymous} · #{post.author.account_id}</strong><br />
				{previewText(post.deleted ? post.reports?.[0]?.body ?? '' : post.body)}
			</p>}
		</Prompt>}
	</>;
}

export function DeletePost({ post, change, admin }: Action & { admin: boolean }) {
	const { forum: d } = useStore();
	return <Confirm post={post} label={d.deletePost} question={admin ? d.confirmDelete : d.confirmAuthorDelete} act={() => change({ action: 'delete', post: post.id })} />;
}

export function ReportForm({ post, pending, cancel, change }: Action & { pending: boolean; cancel: () => void }) {
	const { forum: d } = useStore();
	const [reason, setReason] = useState('');
	const length = [...reason].length;
	const invalid = length > 300 || !validLines(reason);
	const send = () => {
		if (!pending && !invalid && reason.trim()) change({ action: 'report', post: post.id, reason: reason.trim() });
	};
	return <form className="forum-editor" onSubmit={(event) => { event.preventDefault(); send(); }}>
		<fieldset disabled={pending}>
			<label>{d.reportReason}
				<textarea required rows={3} value={reason} aria-invalid={invalid} onChange={(event) => setReason(event.target.value)} />
			</label>
			{invalid && <p role="alert">{length > 300 ? d.invalid : d.tooManyLines}</p>}
			<div className="forum-controls">
				<small className="forum-length">{length}/300</small>
				<button type="button" className="btn" onClick={cancel}>{d.cancel}</button>
				<button className="action" disabled={invalid || !reason.trim()}>{d.sendReport}</button>
			</div>
		</fieldset>
	</form>;
}

export function Evidence({ post }: { post: Post }) {
	const { forum: d } = useStore();
	if (!post.report_count) return null;
	return <details className="forum-evidence">
		<summary>{d.reportCount} · {post.report_count}</summary>
		{post.report_count > (post.reports?.length ?? 0) && <strong>{d.reportHistory} · {post.reports?.length}</strong>}
		{post.reports?.map((report, index) => <div key={index}>
			<Stamp time={report.at} />
			<p dir="auto"><strong>{d.reportReason}</strong> · {report.reason || d.postUnavailable}</p>
			<strong>{d.reportedText}</strong>
			<blockquote dir="auto">{report.title && <strong>{report.title}{'\n'}</strong>}{report.body || d.postUnavailable}</blockquote>
		</div>)}
	</details>;
}

export function Moderation({ thread, post, mine, pending, change }: Action & { thread: Thread; mine: boolean; pending: boolean }) {
	const { forum: d } = useStore();
	const id = post.id;
	return <details className="forum-moderation">
		<summary>{d.moderation}</summary>
		<fieldset className="forum-actions" disabled={pending}>
			{thread.id === id && (thread.locked
				? <button onClick={() => change({ action: 'lock', enabled: false })}>{d.unlock}</button>
				: <Confirm post={post} label={d.lock} question={d.confirmLock} act={() => change({ action: 'lock', enabled: true })} />)}
			{(!post.deleted || thread.id === id) && (post.hidden
				? <button onClick={() => change({ action: 'moderate', post: id, enabled: false })}>{d.restore}</button>
				: <Confirm post={post} label={d.hide} question={d.confirmHide} act={() => change({ action: 'moderate', post: id, enabled: true })} />)}
			{post.reported && <button onClick={() => change({ action: 'dismiss', post: id })}>{d.dismiss}</button>}
			{(!post.deleted || post.reported) && <>
				{!mine && !post.deleted && <DeletePost post={post} change={change} admin />}
				{!mine && !post.protected && <>
					{post.blocked
						? <button onClick={() => change({ action: 'block', post: id, enabled: false })}>{d.unblock}</button>
						: <Confirm post={post} label={d.block} question={d.confirmBlock} act={() => change({ action: 'block', post: id, enabled: true })} />}
					<Confirm post={post} label={d.hideAll} question={d.confirmHideAll} act={() => change({ action: 'hide_all', post: id })} />
					<Confirm post={post} label={d.eraseAccount} question={d.confirmErase} act={() => change({ action: 'erase_account', post: id })} />
				</>}
			</>}
		</fieldset>
	</details>;
}
