'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { fill } from '@/lib/i18n/store-en';
import { ApiError } from '@/lib/store/admin';
import { projectPath } from '@/lib/store/config';
import { acceptCredit, creditError, credits, inviteCredit, removeCredit, type Credit } from '@/lib/store/credits';
import { Problems } from '../admin/shell';
import { useStore } from '../context';
import { useStudio } from './shell';

const handle = (account: Credit['creator']) => account.login ? `@${account.login}` : account.account_id;

type Actions = {
	rows: Credit[];
	busy: boolean;
	remove: (credit: number) => void;
} & ({ invite: (login: string) => Promise<boolean>; accept?: never } | { accept: (credit: number) => void; invite?: never });

export function CreditPanel({ rows, busy, remove, invite, accept }: Actions) {
	const { d, href } = useStore();
	const c = d.credits;
	const [login, setLogin] = useState('');
	const username = login.trim().replace(/^@/, '');

	const list = (items: Credit[]) => (
		<ul className="credit-list">
			{items.map((r) => (
				<li key={r.credit}>
					{invite ? (
						<>
							<b>{handle(r.creator)}</b>
							<small className="state" data-state={r.accepted ? 'approved' : 'pending'}>{r.accepted ? c.accepted : c.pending}</small>
						</>
					) : (
						<>
							<Link className="link" href={href(projectPath(r.id))}>{r.id}</Link>
							<small>{fill(c.invitedBy, { name: handle(r.publisher) })}</small>
						</>
					)}
					<div className="row-actions" role="group" aria-label={invite ? handle(r.creator) : r.id}>
						{accept && !r.accepted && (
							<button type="button" className="btn" disabled={busy} onClick={() => accept(r.credit)}>{c.accept}</button>
						)}
						<button type="button" className="link" disabled={busy} onClick={() => remove(r.credit)}>
							{invite ? (r.accepted ? c.remove : c.cancel) : (r.accepted ? c.leave : c.decline)}
						</button>
					</div>
				</li>
			))}
		</ul>
	);

	if (invite) {
		return (
			<section>
				<h2>{c.heading}</h2>
				<p>{c.intro}</p>
				<form
					className="credit-invite"
					onSubmit={async (e) => {
						e.preventDefault();
						if (username && (await invite(username))) setLogin('');
					}}
				>
					<label>
						{c.login}
						<input required autoComplete="off" autoCapitalize="none" spellCheck={false} value={login} disabled={busy} onChange={(e) => setLogin(e.target.value)} />
					</label>
					<button type="submit" className="action" disabled={busy || !username}>{c.invite}</button>
				</form>
				{rows.length > 0 && list(rows)}
			</section>
		);
	}

	const invitations = rows.filter((r) => !r.accepted);
	const accepted = rows.filter((r) => r.accepted);
	return (
		<>
			{invitations.length > 0 && (
				<section className="credit-inbox">
					<h2>{c.inbox}</h2>
					<p>{c.consent}</p>
					{list(invitations)}
				</section>
			)}
			{accepted.length > 0 && (
				<section className="credit-inbox">
					<h2>{c.credited}</h2>
					{list(accepted)}
				</section>
			)}
		</>
	);
}

/** A published project's outgoing invitations, or the signed-in account's inbox on the dashboard. */
export function Credits({ id }: { id?: string }) {
	const { d } = useStore();
	const c = d.credits;
	const { token, run, busy, fail, version } = useStudio();
	const [revision, setRevision] = useState(0);
	const [result, setResult] = useState<{ rows: Credit[] | 'error'; revision: number } | null>(null);

	useEffect(() => {
		let live = true;
		credits(id).then(
			(rows) => live && setResult({ rows, revision }),
			(e: unknown) => {
				if (!live) return;
				if (e instanceof ApiError && e.status === 401) fail(e);
				else setResult({ rows: 'error', revision });
			},
		);
		return () => {
			live = false;
		};
	}, [id, version, revision, fail]);

	const reload = () => setRevision((n) => n + 1);
	function change(action: () => Promise<void>, message = c.saved) {
		return run(async () => {
			try {
				await action();
			} catch (e) {
				const problem = creditError(e);
				if (problem === 'conflict') reload();
				if (problem) throw new Problems([c[problem]]);
				throw e;
			}
			reload();
			return message;
		});
	}

	if (!result) return null;
	const disabled = busy || revision !== result.revision;
	if (result.rows === 'error') {
		return (
			<p role="status">
				{c.loadError} <button type="button" className="link" disabled={disabled} onClick={reload}>{d.admin.retry}</button>
			</p>
		);
	}
	const remove = (credit: number) => change(() => removeCredit(token, credit));
	return id
		? <CreditPanel rows={result.rows} busy={disabled} remove={remove} invite={(login) => change(() => inviteCredit(token, id, login), c.sent)} />
		: <CreditPanel rows={result.rows} busy={disabled} remove={remove} accept={(credit) => change(() => acceptCredit(token, credit))} />;
}
