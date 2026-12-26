'use client';

import type { Project } from '@/lib/store/catalogue';
import { projectPath } from '@/lib/store/config';
import { age, count, number } from '@/lib/store/format';
import { Emblem, Picture } from './art';
import { useStore } from './context';
import { DetailLink } from './detail-link';
import { Icon } from './icons';
import { SaveButton, StatusText, Tags } from './parts';
import { cameFrom, type Source } from '@/lib/store/visits';

/** A project in a list, with `source` where opening it counts its page view from. */
export function Card({ project, saved, onSave, onTag, source }: { project: Project; saved: boolean; onSave: () => void; onTag?: (tag: string) => void; source?: Source }) {
	const { d, intl, href, asOf } = useStore();
	const latest = project.releases[0];
	return (
		<article className="product">
			<DetailLink href={href(projectPath(project.id))} className="item" onNavigate={source ? () => cameFrom(source) : undefined}>
				<Picture listing={project.listing} />
				<Emblem listing={project.listing} />
				<h3>
					{project.name}
					{latest.entry.port && (
						<>
							<span className="port-gap"> </span>
							<span className="port-tag">{d.port.tag}</span>
						</>
					)}
				</h3>
				<p>{project.listing.directory.summary}</p>
			</DetailLink>
			<div className="facts">
				<span title={`${d.card.downloads}: ${number(intl, project.downloads)}`}>
					<Icon name="download" size={13} /> {count(intl, project.downloads)}
				</span>
				{latest.published && <time dateTime={latest.published} title={`v${latest.version}`}>{age(intl, latest.published, asOf)}</time>}
				{latest.entry.port && (
					<strong className="official">
						<StatusText project={project} />
					</strong>
				)}
			</div>
			<Tags project={project} limit={3} onTag={onTag} />
			<SaveButton project={project} saved={saved} onToggle={onSave} />
		</article>
	);
}
