'use client';

import type { Project } from '@/lib/store/catalogue';
import { projectPath } from '@/lib/store/config';
import { fill } from '@/lib/i18n/store-en';
import { age, count, downloadCount, number } from '@/lib/store/format';
import { Emblem, Picture } from './art';
import { useStore } from './context';
import { DetailLink } from './detail-link';
import { Icon } from './icons';
import { SaveButton, StatusText, Tags, Worded } from './parts';
import { cameFrom, type Source } from '@/lib/store/visits';

/** A project in a list, with `source` where opening it counts its page view from. */
export function Card({ project, saved, onSave, onTag, source }: { project: Project; saved: boolean; onSave: () => void; onTag?: (tag: string) => void; source?: Source }) {
	const { d, intl, href, asOf } = useStore();
	const latest = project.releases[0];
	const when = latest.published && age(intl, latest.published, asOf);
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
				</h3>{' '}
				<p>{project.listing.directory.summary}</p>
			</DetailLink>{' '}
			<div className="facts">
				<span title={`${d.card.downloads}: ${number(intl, project.downloads)}`}>
					<Icon name="download" size={13} /> <Worded text={downloadCount(d, intl, project.downloads)} shown={count(intl, project.downloads)} />
				</span>{' '}
				{when && (
					<time dateTime={latest.published} title={`v${latest.version}`}>
						<Worded text={fill(d.card.updated, { when })} shown={when} />
					</time>
				)}{' '}
				{latest.entry.port && (
					<strong className="official">
						<StatusText project={project} />
					</strong>
				)}
			</div>{' '}
			<Tags project={project} limit={3} onTag={onTag} />{' '}
			<SaveButton project={project} saved={saved} onToggle={onSave} />
		</article>
	);
}
