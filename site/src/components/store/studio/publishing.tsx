'use client';

// Publishing & MCP: the directory's MCP endpoint, the creator keys MCP clients send to it, its
// tools, and the same upload the project pages have. Nothing here approves a release.

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { formatTimestamp } from '@/lib/store/admin';
import { ownUploads } from '@/lib/store/analytics';
import { AGENT_BUILD, creatorKeys, issueCreatorKey, KEYS_MAX, MCP_TOOLS, mcpUrl, revokeCreatorKey, type CreatorKey } from '@/lib/store/publishing';
import { labelOf, uploadBundle } from '@/lib/store/studio';
import { useStore } from '../context';
import { CopyField } from '../parts';
import { UploadForm } from './parts';
import { ReleaseRow } from './project';
import { WorkHead } from '../workspace';
import { useStudio } from './shell';

const noChange = () => () => {};

export function IssuedKey({ value }: { value: string }) {
	const { d } = useStore();
	const p = d.studio.publishingTab;
	const [visible, setVisible] = useState(false);
	const [status, setStatus] = useState<boolean | null>(null);
	const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
	useEffect(() => () => clearTimeout(timer.current), []);

	async function copy() {
		try {
			await navigator.clipboard.writeText(value);
			setStatus(true);
		} catch {
			setStatus(false);
		}
		clearTimeout(timer.current);
		timer.current = setTimeout(() => setStatus(null), 2000);
	}

	return (
		<div className="secret issued-key">
			<label>
				{p.token}
				<input readOnly value={visible ? value : '••••••••••••••••'} autoComplete="off" spellCheck={false} />
			</label>
			<button type="button" className="btn" onClick={() => setVisible((shown) => !shown)}>
				{visible ? p.hideKey : p.revealKey}
			</button>
			<button type="button" className="btn" onClick={copy} aria-live="polite">
				{status === null ? d.admin.copy : status ? d.admin.copied : d.admin.copyFailed}
			</button>
		</div>
	);
}

export function KeyRow({ k, reload }: { k: CreatorKey; reload: () => Promise<void> }) {
	const { d, intl } = useStore();
	const p = d.studio.publishingTab;
	const { token, run } = useStudio();
	const [confirming, setConfirming] = useState(false);
	return (
		<li>
			<span>
				{p.created} {formatTimestamp(intl, k.created)}
			</span>
			<div className="row-actions">
				{confirming ? (
					<>
						<button
							type="button"
							className="btn danger"
							onClick={() =>
								run(async () => {
									await revokeCreatorKey(token, k.id);
									await reload();
									return p.keyRevoked;
								})
							}
						>
							{p.confirmRevoke}
						</button>
						<button type="button" className="link" onClick={() => setConfirming(false)}>
							{d.admin.cancel}
						</button>
					</>
				) : (
					<button type="button" className="link" onClick={() => setConfirming(true)}>
						{p.revoke}
					</button>
				)}
			</div>
		</li>
	);
}

export function Publishing() {
	const { d } = useStore();
	const s = d.studio;
	const p = s.publishingTab;
	const { token, uploads, projects, run, fail, version } = useStudio();
	const origin = useSyncExternalStore(noChange, () => window.location.origin, () => '');
	const [keys, setKeys] = useState<CreatorKey[] | null>(null);
	const [issued, setIssued] = useState<{ key: CreatorKey; token: string } | null>(null);
	const recent = [...ownUploads(uploads ?? [])].sort((a, b) => b.staged_at - a.staged_at).slice(0, 12);

	useEffect(() => {
		let live = true;
		creatorKeys().then(
			(x) => live && setKeys(x),
			(e: unknown) => live && fail(e),
		);
		return () => {
			live = false;
		};
	}, [version, fail]);

	const reload = async () => setKeys(await creatorKeys());

	return (
		<>
			<WorkHead title={s.publishing} />
			<div className="work-columns publishing">
				<div>
					<section>
						<h2>{p.connection}</h2>
						{origin && <CopyField label={p.endpoint} value={mcpUrl(origin)} />}
						<CopyField label={p.agent} value={AGENT_BUILD} />
					</section>
					<section>
						<h2>{p.keys}</h2>
						{issued && <IssuedKey key={issued.key.id} value={issued.token} />}
						{keys &&
							(keys.length ? (
								<ul className="key-list">
									{keys.map((k) => (
										<KeyRow key={k.id} k={k} reload={reload} />
									))}
								</ul>
							) : (
								<p>{p.noKeys}</p>
							))}
						<button
							type="button"
							className="action"
							disabled={!keys || keys.length >= KEYS_MAX}
							onClick={() =>
								run(async () => {
									const made = await issueCreatorKey(token);
									setIssued(made);
									await reload();
									return p.keyIssued;
								})
							}
						>
							{p.newKey}
						</button>
					</section>
					<section>
						<table className="tool-table">
							<thead>
								<tr>
									<th scope="col">{p.tools}</th>
									<th scope="col">{p.required}</th>
								</tr>
							</thead>
							<tbody>
								{MCP_TOOLS.map((t) => (
									<tr key={t.name}>
										<td>
											<code>{t.name}</code>
											{t.stdio && <small> {p.stdioOnly}</small>}
										</td>
										<td>
											<code>{t.required.join(', ')}</code>
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</section>
				</div>
				<div>
					<section>
						<h2>{s.uploadBundle}</h2>
						<UploadForm send={(file) => uploadBundle(token, file)} />
					</section>
					<section>
						<h2>{p.history}</h2>
						{recent.length ? (
							<ul className="release-list">
								{recent.map((u) => (
									<ReleaseRow key={u.sha256} u={u} name={labelOf(u.id, projects)} />
								))}
							</ul>
						) : (
							<p>{s.noReleases}</p>
						)}
					</section>
				</div>
			</div>
		</>
	);
}
