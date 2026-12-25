'use client';

// The creator dashboard: the publisher's projects, from their uploads and drafts,
// filtered by state.

import Link from 'next/link';
import { useState } from 'react';
import { formatTimestamp } from '@/lib/store/admin';
import { STUDIO, studioPath } from '@/lib/store/config';
import { labelOf, STATUSES, type ProjectStatus } from '@/lib/store/studio';
import { useStore } from '../context';
import { Gate, WorkHead } from '../workspace';
import { Mark, StatusMark } from './parts';
import { useStudio } from './shell';

export function Dashboard() {
	const { d, intl, href } = useStore();
	const s = d.studio;
	const { projects, uploads } = useStudio();
	const [picked, setFilter] = useState<ProjectStatus | 'all'>('all');
	const counts = Object.fromEntries(STATUSES.map((st) => [st, projects.filter((p) => p.status === st).length])) as Record<ProjectStatus, number>;
	// A refresh can leave no project in the picked state.
	const filter = picked !== 'all' && counts[picked] ? picked : 'all';
	const shown = filter === 'all' ? projects : projects.filter((p) => p.status === filter);
	const filters: [ProjectStatus | 'all', string, number][] = [
		['all', s.all, projects.length],
		...STATUSES.filter((st) => counts[st]).map((st): [ProjectStatus, string, number] => [st, s.statuses[st], counts[st]]),
	];
	const create = (
		<Link className="action" href={href(`${STUDIO}/new`)}>
			{s.newProject}
		</Link>
	);
	if (uploads === null && !projects.length) return <WorkHead title={s.projects} />;
	if (!projects.length) {
		return (
			<>
				<WorkHead title={s.projects} />
				<Gate as="h2" title={s.publishFirst}>
					{create}
				</Gate>
			</>
		);
	}
	return (
		<>
			<WorkHead title={s.projects}>{create}</WorkHead>
			{filters.length > 2 && (
				<div className="filter-row" role="group" aria-label={s.filter}>
					{filters.map(([key, label, n]) => (
						<button key={key} type="button" className="toggle" aria-pressed={filter === key} onClick={() => setFilter(key)}>
							{label} <span className="n">{n}</span>
						</button>
					))}
				</div>
			)}
			<ul className="project-list">
				{shown.map((p) => {
					const version = (p.live ?? p.releases[0])?.version;
					return (
						<li key={p.id}>
							<Link href={href(studioPath(p.id))}>
								<Mark id={p.id} owned={p.releases.some((u) => u.state === 'approved')} />
								<span className="what">
									<b>{labelOf(p.id, projects)}</b>
									<small>
										{version && `v${version} `}
										{p.port && d.tabs.ports}
									</small>
								</span>
								<StatusMark status={p.status} />
								<small className="when">{formatTimestamp(intl, p.touched)}</small>
							</Link>
						</li>
					);
				})}
			</ul>
		</>
	);
}
