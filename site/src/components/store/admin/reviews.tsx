'use client';

// The review queue: pending releases with the approve and reject form, then recent decisions.
// Every field is publisher or server text, shown as text.

import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { fill } from '@/lib/i18n/store-en';
import { decide, decideMedia, decisions, pendingMedia, publish, REASON_MAX, revoke, takeDown, formatTimestamp, type Named, type PendingMedia, type ReleaseDetails } from '@/lib/store/admin';
import { listedCapabilities } from '@/lib/store/directory';
import { number, size } from '@/lib/store/format';
import { directoryText, httpsUrl, imageSrc } from '@/lib/store/safe';
import { Crystal } from '../art';
import { useStore } from '../context';
import { CreatorName } from '../creator-name';
import { Icon } from '../icons';
import { SharpImage } from '../sharp-image';
import { Requirement, useAdmin } from './shell';

const named = (n: Named, fallback: string) => <CreatorName name={n.login ? `@${n.login}` : fallback} verified={n.verified} />;

function Rows({ rows }: { rows: [string, ReactNode][] }) {
	if (!rows.length) return null;
	return (
		<dl>
			{rows.map(([dt, dd]) => (
				<Pair key={dt} dt={dt} dd={dd} />
			))}
		</dl>
	);
}

function Pair({ dt, dd }: { dt: string; dd: ReactNode }) {
	return (
		<>
			<dt>{dt}</dt>
			<dd>{dd}</dd>
		</>
	);
}

export function Bundle({ r }: { r: Pick<ReleaseDetails, 'ci' | 'entry' | 'route' | 'sha256' | 'size' | 'translations'> }) {
	const { d, intl } = useStore();
	const a = d.admin;
	const targets = d.targets as Record<string, string>;
	const badges = d.badges as Record<string, string>;
	const capabilities = d.capabilities as Record<string, string>;
	const listed = listedCapabilities(r.entry);
	const ci = r.ci;
	const yes = (v: boolean) => (v ? a.yes : a.no);
	return (
		<details>
			<summary>
				{a.bundle} <small>{size(intl, d, r.size)}</small>
			</summary>
			<Rows
				rows={[
					[a.size, fill(d.units.b, { n: number(intl, r.size) })],
					[a.sha256, <code key="sha">{r.sha256}</code>],
					[a.route, a.routes[r.route] ?? r.route],
				]}
			/>
			{ci && (
				<>
					<h3>{a.ci.heading}</h3>
					<Rows
						rows={[
							[a.ci.repository, ci.repository_id],
							[a.ci.owner, ci.repository_owner_id],
							[a.ci.commit, <code key="c">{ci.commit}</code>],
							[a.ci.workflow, <code key="w">{ci.workflow_ref}</code>],
							[a.ci.run, ci.run_id],
							[a.ci.verified, yes(ci.verified_build)],
							[a.ci.workflowCommit, <code key="wc">{ci.workflow_commit}</code>],
							[a.ci.event, ci.event_name],
							[a.ci.refType, ci.ref_type],
							[a.ci.protected, yes(ci.ref_protected)],
						]}
					/>
				</>
			)}
			<h3>{a.targets}</h3>
			<ul>
				{Object.entries(r.entry.targets ?? {}).map(([t, b]) => (
					<li key={t}>
						{targets[t] ?? t}: {badges[b as string] ?? b}
					</li>
				))}
				{r.entry.provenance_badge && <li>{badges[r.entry.provenance_badge] ?? directoryText(r.entry.provenance_badge)}</li>}
			</ul>
			<h3>{a.capabilities}</h3>
			{listed.length ? (
				<ul>
					{listed.map((c) => (
						<li key={c}>
							{capabilities[c] ?? c} <code>{c}</code>
						</li>
					))}
				</ul>
			) : (
				<p>{d.page.none}</p>
			)}
			<h3>{a.entry}</h3>
			<pre>{JSON.stringify(r.entry, (key, value) => (key === 'name' || key === 'provenance_badge') && typeof value === 'string' ? directoryText(value) : value, 2)}</pre>
			{r.translations && (
				<>
					<h3>{d.studio.translations}</h3>
					<pre>{JSON.stringify(r.translations, null, 2)}</pre>
				</>
			)}
		</details>
	);
}

function ReviewForm({ r, onDone }: { r: ReleaseDetails; onDone: () => Promise<void> }) {
	const { d } = useStore();
	const { token, run } = useAdmin();
	const a = d.admin;
	const submit = (e: FormEvent<HTMLFormElement>) => {
		e.preventDefault();
		const form = e.currentTarget;
		const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
		const decision = submitter?.value === 'reject' ? 'reject' : 'approve';
		const data = new FormData(form);
		const feedback = String(data.get('feedback') ?? '').trim();
		void run(async () => {
			await decide(token, r, {
				decision,
				...(r.entry.port ? { official: data.get('official') === 'on' } : {}),
				...(feedback ? { feedback } : {}),
			});
			await onDone();
			return fill(decision === 'approve' ? a.approved : a.rejected, { name: directoryText(r.entry.name), version: r.version });
		});
	};
	return (
		<form onSubmit={submit}>
			<label>
				{a.feedback} <Requirement required={false} />
				<textarea name="feedback" maxLength={4096} />
			</label>
			{r.entry.port && (
				<label className="check">
					<input type="checkbox" name="official" defaultChecked={r.official} /> {a.official}
				</label>
			)}
			<div className="form-actions">
				<button className="action" value="approve">
					{a.approve}
				</button>
				<button className="btn" value="reject">
					{a.reject}
				</button>
			</div>
		</form>
	);
}

// Publish, Revoke and Take down for an approved release. Both withdrawals are final, so each asks
// once more, with the reason to keep: a takedown needs one, and also deletes the bundle.
function ReleaseActions({ r, onDone }: { r: ReleaseDetails; onDone: () => Promise<void> }) {
	const { d } = useStore();
	const { token, run } = useAdmin();
	const [withdrawing, setWithdrawing] = useState<'revoke' | 'take_down' | null>(null);
	const a = d.admin;
	const names = { name: directoryText(r.entry.name), version: r.version };
	const live = r.revoked_at === null;
	const submit = (e: FormEvent<HTMLFormElement>) => {
		e.preventDefault();
		const reason = String(new FormData(e.currentTarget).get('reason') ?? '').trim();
		const kind = withdrawing;
		void run(async () => {
			if (kind === 'take_down') await takeDown(token, r.sha256, reason);
			else await revoke(token, r.sha256, reason || undefined);
			setWithdrawing(null);
			await onDone();
			return fill(kind === 'take_down' ? a.takenDownNow : a.revokedNow, names);
		});
	};
	if (withdrawing) {
		const required = withdrawing === 'take_down';
		return (
			<form onSubmit={submit}>
				<label>
					{a.reason} <Requirement required={required} />
					<input name="reason" required={required} maxLength={REASON_MAX} autoComplete="off" />
				</label>
				<div className="form-actions">
					<button className="btn danger">{required ? a.confirmTakeDown : a.confirmRevoke}</button>
					<button type="button" className="link" onClick={() => setWithdrawing(null)}>
						{a.cancel}
					</button>
				</div>
			</form>
		);
	}
	return (
		<div className="row-actions">
			{live && r.published_at === null && (
				<button
					type="button"
					className="action"
					onClick={() =>
						run(async () => {
							await publish(token, r.sha256);
							await onDone();
							return fill(a.publishedNow, names);
						})
					}
				>
					{a.publish}
				</button>
			)}
			{(live || r.by_creator) && (
				<button type="button" className="link" onClick={() => setWithdrawing('revoke')}>
					{a.revoke}
				</button>
			)}
			<button type="button" className="link" onClick={() => setWithdrawing('take_down')}>
				{a.takeDown}
			</button>
		</div>
	);
}

export function Release({ r, onDone }: { r: ReleaseDetails; onDone: () => Promise<void> }) {
	const { d, intl } = useStore();
	const a = d.admin;
	const port = r.entry.port;
	const page = port && httpsUrl(port.project_page);
	return (
		<details className="submission">
			<summary>
				<Crystal icon seed={r.id} className="emblem" />
				<span className="what">
					<b>
						{directoryText(r.entry.name)} v{r.version}
					</b>
					<small>
						<span>{named(r.publisher, d.creators.unnamed)}</span> <span>{formatTimestamp(intl, r.staged_at)}</span>
					</small>
				</span>
				{r.state !== 'pending' && (
					<small className="state" data-state={r.by_creator ? 'taken_out' : r.revoked_at !== null ? 'revoked' : r.published_at !== null ? 'published' : r.state}>
						{r.by_creator ? d.studio.releaseStates.taken_out : r.revoked_at !== null ? (r.taken_down ? a.takenDown : a.revoked) : r.published_at !== null ? a.published : (a.states[r.state] ?? r.state)}
					</small>
				)}
				<Icon name="down" size={14} />
			</summary>
			{port && (
				<Rows
					rows={[
						[
							a.original,
							page ? (
								<a key="o" className="link" href={page} target="_blank" rel="noopener noreferrer nofollow">
									{port.upstream}
								</a>
							) : (
								port.upstream
							),
						],
						[a.authors, port.authors.join(', ')],
						[a.permission, port.license_or_permission],
						[a.status, port.status === 'confirmed_official' ? d.port.confirmed : d.port.unofficial],
					]}
				/>
			)}
			{r.state !== 'pending' && (
				<Rows
					rows={[
						...(r.decided_by ? [[a.decidedBy, named(r.decided_by, a.anAdmin)] as [string, ReactNode]] : []),
						...(r.decided_at !== null ? [[a.decided, formatTimestamp(intl, r.decided_at)] as [string, ReactNode]] : []),
						...(r.official ? [[a.official, a.yes] as [string, ReactNode]] : []),
						...(r.published_at !== null ? [[a.published, formatTimestamp(intl, r.published_at)] as [string, ReactNode]] : []),
						...(r.revoked_at !== null ? [[r.by_creator ? a.takenOut : r.taken_down ? a.takenDown : a.revoked, formatTimestamp(intl, r.revoked_at)] as [string, ReactNode]] : []),
						...(r.revoked_by ? [[a.withdrawnBy, named(r.revoked_by, r.by_creator ? d.creators.unnamed : a.anAdmin)] as [string, ReactNode]] : []),
						...(r.revoked_reason ? [[a.reason, r.revoked_reason] as [string, ReactNode]] : []),
					]}
				/>
			)}
			{r.tag && <Rows rows={[[d.studio.gitTag, <code key="tag">{r.tag}</code>]]} />}
			{r.release_notes && (
				<>
					<h3>{d.studio.releaseNotes}</h3>
					<p className="release-notes">{r.release_notes}</p>
				</>
			)}
			{r.notes.length > 0 && (
				<>
					<h3>{a.notes}</h3>
					<ul>
						{r.notes.map((n, i) => (
							<li key={i}>{n}</li>
						))}
					</ul>
				</>
			)}
			{r.feedback && (
				<>
					<h3>{a.reviewFeedback}</h3>
					<p>{r.feedback}</p>
				</>
			)}
			<Bundle r={r} />
			{r.state === 'pending' && <ReviewForm r={r} onDone={onDone} />}
			{r.state === 'approved' && !r.taken_down && <ReleaseActions r={r} onDone={onDone} />}
		</details>
	);
}

function MediaReview({ media, onDone }: { media: PendingMedia; onDone: () => Promise<void> }) {
	const { d } = useStore();
	const { token, run } = useAdmin();
	const [reason, setReason] = useState('');
	const a = d.admin;
	const src = imageSrc(media.url);
	const kind = d.studio[media.kind];
	const submit = (e: FormEvent<HTMLFormElement>) => {
		e.preventDefault();
		const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
		const decision = submitter?.value === 'reject' ? 'reject' : 'approve';
		void run(async () => {
			await decideMedia(token, media, decision, decision === 'reject' ? reason.trim() : undefined);
			await onDone();
			return a.states[decision === 'reject' ? 'rejected' : 'approved'];
		});
	};
	return (
		<article className="media-review">
			<h3>
				{media.id} <small>{kind}</small>
			</h3>
			{src && (media.kind === 'trailer' ? (
				<video className="review-media" src={src} controls preload="metadata" aria-label={kind} />
			) : (
				<SharpImage className="review-media" src={src} alt={media.alt || kind} width={media.width} height={media.height} pixels={media.pixels} />
			))}
			{media.alt && <p>{directoryText(media.alt)}</p>}
			<form onSubmit={submit}>
				<label>
					{a.reason}
					<textarea value={reason} maxLength={REASON_MAX} onChange={(e) => setReason(e.target.value)} />
				</label>
				<div className="form-actions">
					<button className="action" value="approve">{a.approve}</button>
					<button className="btn" value="reject" disabled={!reason.trim()}>{a.reject}</button>
				</div>
			</form>
		</article>
	);
}

export function Reviews() {
	const { d } = useStore();
	const { pending, reloadPending, version, fail } = useAdmin();
	const [decided, setDecided] = useState<ReleaseDetails[] | null>(null);
	const [media, setMedia] = useState<PendingMedia[] | null>(null);
	const a = d.admin;

	useEffect(() => {
		let live = true;
		decisions().then(
			(x) => live && setDecided(x),
			(e: unknown) => live && fail(e),
		);
		pendingMedia().then(
			(x) => live && setMedia(x),
			(e: unknown) => live && fail(e),
		);
		return () => {
			live = false;
		};
	}, [version, fail]);

	const onDone = async () => {
		const [, x] = await Promise.all([reloadPending(), decisions()]);
		setDecided(x);
	};
	const onMediaDone = async () => setMedia(await pendingMedia());

	return (
		<>
			<section>
				<h2>{a.awaiting}</h2>
				{pending &&
					(pending.length ? pending.map((r) => <Release key={r.sha256} r={r} onDone={onDone} />) : <p>{a.noPending}</p>)}
			</section>
			<section>
				<h2>{a.mediaReview}</h2>
				{media &&
					(media.length ? (
						<div className="media-queue">
							{media.map((m) => (
								<MediaReview key={`${m.id}/${m.sha256}`} media={m} onDone={onMediaDone} />
							))}
						</div>
					) : (
						<p>{a.noMedia}</p>
					))}
			</section>
			<section>
				<h2>{a.recent}</h2>
				{decided && (decided.length ? decided.map((r) => <Release key={r.sha256} r={r} onDone={onDone} />) : <p>{a.noReleases}</p>)}
			</section>
		</>
	);
}
