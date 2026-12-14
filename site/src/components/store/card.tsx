'use client';

import Link from 'next/link';
import type { Project } from '@/lib/store/catalogue';
import { projectPath } from '@/lib/store/config';
import { age, count, number } from '@/lib/store/format';
import { Banner, Byline } from './art';
import { useStore } from './context';
import { Icon } from './icons';
import { SaveButton, StatusText, Tags } from './parts';

export function Card({ project, saved, onSave, onTag }: { project: Project; saved: boolean; onSave: () => void; onTag: (tag: string) => void }) {
	const { d, intl, href, asOf } = useStore();
	const latest = project.releases[0];
	return (
		<div className="product">
			<Link href={href(projectPath(project.tab, project.id))} className="item">
				<Banner listing={project.listing} />
				<div className="product-title">
					<h2 title={project.name}>{project.name}</h2>
					<small title={`${d.card.downloads}: ${number(intl, project.downloads)}`}>
						<Icon name="download" size={14} />
						{count(intl, project.downloads)}
					</small>
				</div>
				{latest.entry.port && (
					<strong className="official">
						<StatusText project={project} />
					</strong>
				)}
				<p>{project.listing.directory.summary}</p>
			</Link>
			<div className="card-footer">
				<Byline publisher={project.listing.publisher} />
				<Tags project={project} limit={3} onTag={onTag} />
			</div>
			<SaveButton project={project} saved={saved} onToggle={onSave} />
			<div className="listing-info">
				<b>v{latest.version}</b>
				{latest.published && <time dateTime={latest.published}>{age(intl, latest.published, asOf)}</time>}
			</div>
		</div>
	);
}
