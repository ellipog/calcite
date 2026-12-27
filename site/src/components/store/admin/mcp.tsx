'use client';

// The admin MCP: the endpoint, the signed-in admin's keys for it, and its tools. An admin key is
// a bearer token to the same POST /mcp creator keys use; the service checks the admin role on
// every call, so a key stops working when its account stops being an admin.

import { useEffect, useState, useSyncExternalStore } from 'react';
import { ADMIN_KEYS_MAX, ADMIN_MCP_TOOLS, adminKeys, issueAdminKey, revokeAdminKey, formatTimestamp, type AdminKey } from '@/lib/store/admin';
import { mcpUrl } from '@/lib/store/publishing';
import { useStore } from '../context';
import { CopyField } from '../parts';
import { IssuedKey } from '../studio/publishing';
import { useAdmin } from './shell';

const noChange = () => () => {};

function KeyRow({ k, reload }: { k: AdminKey; reload: () => Promise<void> }) {
	const { d, intl } = useStore();
	const p = d.studio.publishingTab;
	const { token, run } = useAdmin();
	const [confirming, setConfirming] = useState(false);
	return (
		<li>
			<span>
				{p.created} {formatTimestamp(intl, k.created)}
			</span>
			<span>
				{d.admin.expires} {formatTimestamp(intl, k.expires)}
			</span>
			<div className="row-actions">
				{confirming ? (
					<>
						<button
							type="button"
							className="btn danger"
							onClick={() =>
								run(async () => {
									await revokeAdminKey(token, k.id);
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

export function AdminMcp() {
	const { d } = useStore();
	const p = d.studio.publishingTab;
	const { token, run, fail, version } = useAdmin();
	const origin = useSyncExternalStore(noChange, () => window.location.origin, () => '');
	const [keys, setKeys] = useState<AdminKey[] | null>(null);
	const [issued, setIssued] = useState<{ key: AdminKey; token: string } | null>(null);

	useEffect(() => {
		let live = true;
		adminKeys().then(
			(x) => live && setKeys(x),
			(e: unknown) => live && fail(e),
		);
		return () => {
			live = false;
		};
	}, [version, fail]);

	const reload = async () => setKeys(await adminKeys());

	return (
		<div className="work-columns">
			<div>
				<section>
					<h2>{p.connection}</h2>
					{origin && <CopyField label={p.endpoint} value={mcpUrl(origin)} />}
				</section>
				<section>
					<h2>{d.admin.adminKeys}</h2>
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
						disabled={!keys || keys.length >= ADMIN_KEYS_MAX}
						onClick={() =>
							run(async () => {
								const made = await issueAdminKey(token);
								setIssued(made);
								await reload();
								return p.keyIssued;
							})
						}
					>
						{p.newKey}
					</button>
				</section>
			</div>
			<div>
				<section>
					<table className="tool-table">
						<thead>
							<tr>
								<th scope="col">{p.tools}</th>
								<th scope="col">{p.required}</th>
							</tr>
						</thead>
						<tbody>
							{ADMIN_MCP_TOOLS.map((t) => (
								<tr key={t.name}>
									<td>
										<code>{t.name}</code>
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
		</div>
	);
}
