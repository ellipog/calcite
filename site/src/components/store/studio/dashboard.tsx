'use client';

// The creator dashboard: the publisher's projects, from their uploads and drafts,
// filtered by state.

import Link from 'next/link';
import { useState } from 'react';
import { utc } from '@/lib/store/admin';
import { STUDIO, studioPath } from '@/lib/store/config';
import { directoryText } from '@/lib/store/safe';
import { STATUSES, type ProjectStatus } from '@/lib/store/studio';
import { useStore } from '../context';
import { Icon } from '../icons';
import { Mark, StatusMark } from './parts';
import { useStudio } from './shell';

export function Dashboard() {
	const { d, intl, href } = useStore();
	const s = d.studio;
	const { projects, uploads } = useStudio();
	const [filter, setFilter] = useState<ProjectStatus | 'all'>('all');
	const counts = Object.fromEntries(STATUSES.map((st) => [st, projects.filter((p) => p.status === st).length])) as Record<ProjectStatus, number>;
	const shown = filter === 'all' ? projects : projects.filter((p) => p.status === filter);
	const filters: [ProjectStatus | 'all', string, number][] = [
		['all', s.all, projects.length],
		...STATUSES.filter((st) => counts[st]).map((st): [ProjectStatus, string, number] => [st, s.statuses[st], counts[st]]),
	];
	return (
		<section className="studio-projects">
			<div className="section-head">
				<div className="filter-row" role="group" aria-label={s.filter}>
					{filters.map(([key, label, n]) => (
						<button key={key} type="button" className="btn" aria-pressed={filter === key} onClick={() => setFilter(key)}>
							{label} <small>{n}</small>
						</button>
					))}
				</div>
				<Link className="action" href={href(`${STUDIO}/new`)}>
					{s.newProject} <Icon name="arrow" />
				</Link>
			</div>
			{uploads === null && !projects.length ? null : !shown.length ? (
				<p className="empty">{s.noProjects}</p>
			) : (
				<ul className="project-list">
					{shown.map((p) => {
						const latest = p.releases[0];
						return (
							<li key={p.id}>
								<Link href={href(studioPath(p.id))}>
									<Mark id={p.id} />
									<span>
										<b>{directoryText(p.name)}</b>
										<small>
											{p.port ? d.tabs.ports : d.tabs.plugins} · <code>{p.id}</code>
										</small>
									</span>
									<span className="project-version">{p.live ? `v${p.live.version}` : latest ? `v${latest.version}` : ''}</span>
									<StatusMark status={p.status} />
									<small className="when">{utc(intl, p.touched)}</small>
								</Link>
							</li>
						);
					})}
				</ul>
			)}
		</section>
	);
}
