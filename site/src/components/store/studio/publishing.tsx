'use client';

// Publishing & MCP: what an automated publisher, a CI job or an MCP client, can do, and the same
// calls from this page. Every call goes through the one seam in publishing.ts: the publishing
// server (CAL-1956) once MCP_ENDPOINT is set, and until then the directory's session routes.
// Nothing here approves a release.

import { useMemo } from 'react';
import { mcpUrl, sessionTools, TOOLS, type ToolName } from '@/lib/store/publishing';
import type { Staged } from '@/lib/store/studio';
import { useStore } from '../context';
import { UploadForm } from './parts';
import { ReleaseRow } from './project';
import { useStudio } from './shell';

export function Publishing() {
	const { d } = useStore();
	const s = d.studio;
	const p = s.publishingTab;
	const { token, uploads } = useStudio();
	const tools = useMemo(() => sessionTools(token), [token]);
	const endpoint = mcpUrl();
	const recent = [...(uploads ?? [])].sort((a, b) => b.staged_at - a.staged_at).slice(0, 12);
	return (
		<div className="admin-columns publishing">
			<div>
				<section>
					<h2>{p.connection}</h2>
					<dl>
						<dt>{p.endpoint}</dt>
						<dd>{endpoint ? <code>{endpoint}</code> : p.noEndpoint}</dd>
						<dt>{p.role}</dt>
						<dd>{p.publisher}</dd>
					</dl>
				</section>
				<section>
					<h2>{p.tools}</h2>
					<ul className="tool-list">
						{(Object.keys(TOOLS) as ToolName[]).map((name) => (
							<li key={name}>
								<code>{name}</code>
								<small data-ready={TOOLS[name] || undefined}>{TOOLS[name] ? p.ready : p.later}</small>
							</li>
						))}
					</ul>
				</section>
			</div>
			<div>
				<section>
					<h2>{s.uploadBundle}</h2>
					<UploadForm send={async (file) => ((await tools({ name: 'upload_bundle', arguments: { bundle: file } })) as { upload: Staged }).upload} />
				</section>
				<section>
					<h2>{p.history}</h2>
					{recent.length ? (
						<ul className="release-list">
							{recent.map((u) => (
								<ReleaseRow key={u.sha256} u={u} id />
							))}
						</ul>
					) : (
						<p>{s.noReleases}</p>
					)}
				</section>
			</div>
		</div>
	);
}
