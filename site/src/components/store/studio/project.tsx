'use client';

// One project's creator page: its overview, releases, media, store preview and draft listing.
// The ID and tab are in the query, since IDs aren't known when the site is built.

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { fill } from '@/lib/i18n/store-en';
import { formatTimestamp } from '@/lib/store/admin';
import { projectPath, STUDIO, STUDIO_TABS, studioPath, type StudioTab } from '@/lib/store/config';
import { listedCapabilities } from '@/lib/store/directory';
import { size } from '@/lib/store/format';
import { directoryText } from '@/lib/store/safe';
import { emptyDraft, labelOf, maintained, ownedByAnother, readsMedia, removalOf, uploadBundle, wholeOf, type Draft, type Removal, type StudioProject, type Upload } from '@/lib/store/studio';
import { useStore } from '../context';
import { WorkHead } from '../workspace';
import { CopyField } from '../parts';
import { Credits } from './credits';
import { DraftForm, TableOut } from './draft';
import { MediaEditor, Preview } from './media';
import { Mark, Prompt, StatusMark, UploadForm } from './parts';
import { useStudio } from './shell';

export type ReleaseState = 'pending' | 'approved' | 'rejected' | 'published' | 'revoked' | 'taken_down' | 'taken_out';
export const releaseState = (u: Upload): ReleaseState =>
	u.state !== 'approved'
		? u.state
		: u.revoked_at !== null
			? u.taken_down
				? 'taken_down'
				: u.by_creator
					? 'taken_out'
					: 'revoked'
			: u.published_at !== null
				? 'published'
				: 'approved';

function Withdraw({ u }: { u: Upload }) {
	const { d } = useStore();
	const s = d.studio;
	const { run, withdraw, busy } = useStudio();
	const [asking, setAsking] = useState(false);
	const release = `v${u.version}`;
	return (
		<div className="row-actions">
			<button type="button" className="link" disabled={busy} onClick={() => setAsking(true)}>
				{s.withdraw}
			</button>
			{asking && (
				<Prompt
					title={fill(s.withdrawPrompt, { release })}
					keep={d.admin.cancel}
					act={s.withdraw}
					onKeep={() => setAsking(false)}
					onAct={() => {
						setAsking(false);
						run(async () => {
							await withdraw(u);
							return fill(s.withdrawn, { release });
						});
					}}
				/>
			)}
		</div>
	);
}

function RemoveProject({ id, name }: { id: string; name: string }) {
	const { d, href } = useStore();
	const s = d.studio;
	const router = useRouter();
	const { run, removeProject, busy } = useStudio();
	const [asking, setAsking] = useState(false);
	return (
		<>
			<button type="button" className="btn danger" disabled={busy} onClick={() => setAsking(true)}>
				{s.removeProject}
			</button>
			{asking && (
				<Prompt
					title={fill(s.removePrompt, { name })}
					keep={d.admin.cancel}
					act={s.removeProject}
					onKeep={() => setAsking(false)}
					onAct={() => {
						setAsking(false);
						run(async () => {
							if ((await removeProject(id)) === 'draft') {
								router.push(href(studioPath(id, 'overview')));
								return s.draftRemoved;
							}
							router.push(href(STUDIO));
						});
					}}
				/>
			)}
		</>
	);
}

/** What taking a release out of the store does, or the `whole` plugin, for the question before it. */
export function RemovalNotes({ r, whole }: { r: Removal; whole: boolean }) {
	const { d } = useStore();
	const s = d.studio;
	return (
		<>
			{r.needed_by.length > 0 && <p>{fill(s.takeOutNeeded, { names: r.needed_by.map((p) => directoryText(p.name)).join(', ') })}</p>}
			{!whole && <p>{r.offered ? fill(s.takeOutOffered, { version: `v${r.offered}` }) : s.takeOutNothing}</p>}
			{r.uploads.length > 0 && <p>{fill(s.takeOutUploads, { versions: r.uploads.map((v) => `v${v}`).join(', ') })}</p>}
			<p>{s.takeOutKept}</p>
		</>
	);
}

// Asks first, with what the directory says it would do. Without `sha256` it's the whole plugin.
function TakeOut({ id, sha256, what }: { id: string; sha256?: string; what: string }) {
	const { d } = useStore();
	const s = d.studio;
	const { run, takeOut, busy } = useStudio();
	const [asking, setAsking] = useState<Removal | null>(null);
	return (
		<>
			<button
				type="button"
				className={sha256 ? 'link' : 'btn danger'}
				disabled={busy}
				onClick={() =>
					run(async () => {
						setAsking(await removalOf(id, sha256));
					})
				}
			>
				{s.takeOut}
			</button>
			{asking && (
				<Prompt
					title={fill(s.takeOutPrompt, { what })}
					keep={d.admin.cancel}
					act={s.takeOut}
					onKeep={() => setAsking(null)}
					onAct={() => {
						setAsking(null);
						run(async () => {
							const served = await takeOut(id, sha256);
							return fill(served ? s.tookOut : s.tookOutLate, { what });
						});
					}}
				>
					<RemovalNotes r={asking} whole={!sha256} />
				</Prompt>
			)}
		</>
	);
}

/** A release, with its project's `name` where releases of several are listed. */
export function ReleaseRow({ u, name }: { u: Upload; name?: string }) {
	const { d, intl } = useStore();
	const s = d.studio;
	const state = releaseState(u);
	return (
		<li className="release-row">
			<div className="row-head">
				<b>
					{name && `${name} `}v{u.version}
				</b>
				<small className="state" data-state={state}>
					{s.releaseStates[state]}
				</small>
				<small className="when">{formatTimestamp(intl, u.published_at ?? u.decided_at ?? u.staged_at)}</small>
			</div>
			{u.release_notes && <p className="release-notes">{u.release_notes}</p>}
			{u.feedback && (
				<>
					<h3>{d.admin.reviewFeedback}</h3>
					<p className="feedback">{u.feedback}</p>
				</>
			)}
			{u.revoked_reason && (
				<>
					<h3>{d.admin.reason}</h3>
					<p className="feedback">{u.revoked_reason}</p>
				</>
			)}
			<small>
				<span>{size(intl, d, u.size)}</span> <span>{d.admin.routes[u.route]}</span>
				{u.tag && (
					<>
						{' '}
						<span>
							{s.gitTag} <code>{u.tag}</code>
						</span>
					</>
				)}
			</small>
			<details className="hash">
				<summary>
					<code>{u.sha256.slice(0, 12)}</code>
				</summary>
				<CopyField label="SHA-256" value={u.sha256} />
			</details>
			{state === 'pending' && <Withdraw u={u} />}
			{(state === 'published' || state === 'approved') && !u.another_owns && (
				<div className="row-actions">
					<TakeOut id={u.id} sha256={u.sha256} what={`v${u.version}`} />
				</div>
			)}
		</li>
	);
}

function Overview({ p, draft }: { p: StudioProject; draft: Draft | null }) {
	const { d, href } = useStore();
	const { publisher } = useStudio();
	const s = d.studio;
	const shown = p.live ?? p.releases[0];
	const targets = d.targets as Record<string, string>;
	return (
		<div className="work-columns">
			<div>
				<section>
					<div className="section-head">
						<h2>{s.releases}</h2>
						{!ownedByAnother(p) && (
							<Link className="link" href={href(studioPath(p.id, 'releases'))}>
								{s.uploadBundle}
							</Link>
						)}
					</div>
					{p.releases.length ? (
						<ul className="release-list">
							{p.releases.slice(0, 3).map((u) => (
								<ReleaseRow key={u.sha256} u={u} />
							))}
						</ul>
					) : (
						<p>{s.noReleases}</p>
					)}
				</section>
				{shown && (
					<section>
						<h2>{s.build}</h2>
						<dl>
							<dt>{d.admin.targets}</dt>
							<dd>{Object.keys(shown.entry.targets ?? {}).map((t) => targets[t] ?? t).join(', ') || s.none}</dd>
							<dt>{s.minecraft}</dt>
							<dd>{[...new Set((shown.entry.compatibility ?? []).map((r) => r.mc_version))].join(', ') || s.none}</dd>
							<dt>Calcite</dt>
							<dd>{[...new Set((shown.entry.compatibility ?? []).map((r) => r.server.calcite_version))].join(', ') || s.none}</dd>
							<dt>{d.admin.capabilities}</dt>
							<dd>{listedCapabilities(shown.entry).length}</dd>
						</dl>
					</section>
				)}
			</div>
			<div>
				{!ownedByAnother(p) && (
					<section>
						<div className="section-head">
							<h2>{s.storeCard}</h2>
							<Link className="link" href={href(studioPath(p.id, 'preview'))}>
								{s.tabs.preview}
							</Link>
						</div>
						<Preview p={p} card />
					</section>
				)}
				{p.live && !ownedByAnother(p) && <Credits key={p.id} id={p.id} />}
				{draft && <TableOut draft={maintained(draft, publisher)} />}
			</div>
		</div>
	);
}

function Releases({ p }: { p: StudioProject }) {
	const { d } = useStore();
	const s = d.studio;
	const { token } = useStudio();
	return (
		<div className="work-columns">
			{!ownedByAnother(p) && (
				<section>
					<h2>{s.uploadBundle}</h2>
					<UploadForm send={(file, said) => uploadBundle(token, file, said)} said tag={Boolean(p.draft?.source)} />
				</section>
			)}
			<section>
				<h2>{s.history}</h2>
				{p.releases.length ? (
					<ul className="release-list">
						{p.releases.map((u) => (
							<ReleaseRow key={u.sha256} u={u} />
						))}
					</ul>
				) : (
					<p>{s.noReleases}</p>
				)}
			</section>
		</div>
	);
}

const approved = (p: StudioProject) => p.releases.find((u) => u.state === 'approved');

/** The listing's form, once the draft it starts from is whole. It stays from then on, so a refresh takes nothing that's typed. */
function Listing({ p, draft }: { p: StudioProject; draft: Draft | null }) {
	const [initial, setInitial] = useState<Draft | null>(p.draft ? draft : { ...emptyDraft(), id: p.id, name: p.name, port: p.port });
	if (!initial && draft) setInitial(draft);
	const release = approved(p);
	return initial && <DraftForm fixedId approvedPort={release && !!release.entry.port} initial={initial} />;
}

export function ProjectStudio() {
	const { d, href } = useStore();
	const s = d.studio;
	const query = useSearchParams();
	const id = query.get('id') ?? '';
	const given = query.get('tab') ?? 'overview';
	const { projects, uploads, opened, openDraft, fail } = useStudio();
	const [edits, setEdits] = useState(0);
	const onEdit = useCallback(() => setEdits((n) => n + 1), []);
	const p = projects.find((x) => x.id === id);
	const listed = p?.draft ?? null;
	const draft = wholeOf(listed, opened);
	useEffect(() => {
		if (listed && !draft) openDraft(listed.id).catch(fail);
	}, [listed, draft, openDraft, fail]);
	if (!p) return uploads === null ? null : <p className="empty">{s.noProject}</p>;
	const owned = approved(p) !== undefined;
	const another = ownedByAnother(p);
	// Only the owner reads its media and changes its listing.
	const tabs = another ? STUDIO_TABS.filter((t) => t === 'overview' || t === 'releases') : STUDIO_TABS;
	const tab: StudioTab = tabs.find((t) => t === given) ?? 'overview';
	const name = labelOf(p.id, projects);
	return (
		<>
			<WorkHead title={name} back={[STUDIO, s.projects]} mark={<Mark id={p.id} owned={readsMedia(p)} edits={edits} />}>
				<StatusMark status={p.status} />
				{p.live && (
					<Link className="btn" href={href(projectPath(p.id))}>
						{s.viewInStore}
					</Link>
				)}
				{!owned && <RemoveProject id={p.id} name={name} />}
				{!another && p.releases.some((u) => u.state === 'approved' && u.revoked_at === null) && <TakeOut id={p.id} what={name} />}
			</WorkHead>
			{another && <p>{s.anotherOwns}</p>}
			<nav className="tabs sub-tabs" aria-label={fill(s.projectNav, { name })}>
				{tabs.map((t) => (
					<Link key={t} href={href(studioPath(p.id, t))} aria-current={t === tab ? 'page' : undefined}>
						{s.tabs[t]}
					</Link>
				))}
			</nav>
			{tab === 'overview' && <Overview p={p} draft={draft} />}
			{tab === 'releases' && <Releases p={p} />}
			{tab === 'media' && (owned ? <MediaEditor id={p.id} onEdit={onEdit} /> : <p className="empty">{s.mediaAfterApproval}</p>)}
			{tab === 'preview' && <h2 className="sr-only">{s.tabs.preview}</h2>}
			{tab === 'preview' && <Preview p={p} description={draft?.description} />}
			{tab === 'listing' && <Listing key={p.id} p={p} draft={draft} />}
		</>
	);
}
