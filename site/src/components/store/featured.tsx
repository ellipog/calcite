'use client';

// The featured shelves an admin sets (CAL-1955): one shelf's listings beside the picture of the one
// under the pointer or focus. Narrow screens show the shelf as a row of pictures to swipe.

import { useState } from 'react';
import type { Project } from '@/lib/store/catalogue';
import { projectPath } from '@/lib/store/config';
import type { Shelf } from '@/lib/store/listing';
import { Emblem, Picture } from './art';
import { useStore } from './context';
import { DetailLink } from './detail-link';
import { StatusText } from './parts';
import { cameFrom } from '@/lib/store/visits';

function Row({ shelf, entries }: { shelf: Shelf; entries: Project[] }) {
	const { d, href } = useStore();
	const [[active, last], setActive] = useState<[number, number]>([0, 0]);
	const show = (n: number) => setActive(([now, before]) => (n === now ? [now, before] : [n, now]));
	const visit = () => cameFrom('featured');
	return (
		<div className="shelf-row">
			<div className="stage" aria-hidden="true">
				{entries.map((p, i) => (
					<DetailLink key={p.id} href={href(projectPath(p.id))} tabIndex={-1} data-state={i === active ? 'on' : i === last ? 'last' : undefined} onNavigate={visit}>
						<Picture listing={p.listing} large priority={i === 0} />
					</DetailLink>
				))}
			</div>
			<ol data-ranked={shelf.ranked ? '' : undefined}>
				{entries.map((p, i) => (
					<li key={p.id} data-on={i === active ? '' : undefined} onPointerEnter={(e) => e.pointerType === 'mouse' && show(i)} onFocus={() => show(i)}>
						<DetailLink href={href(projectPath(p.id))} onNavigate={visit}>
							<Picture listing={p.listing} large />
							{shelf.ranked && <span className="place">{i + 1}</span>}
							<Emblem listing={p.listing} />
							<span className="what">
								<span className="named">
									<span>
										<b>{p.name}</b>
										{p.releases[0].entry.port && <span className="port-tag">{d.port.tag}</span>}
									</span>
									{p.releases[0].entry.port && (
										<span className="official">
											<StatusText project={p} />
										</span>
									)}
								</span>
								<span>{p.listing.directory.summary}</span>
							</span>
						</DetailLink>
					</li>
				))}
			</ol>
		</div>
	);
}

export function Featured({ label, shelves, projects }: { label: string; shelves: Shelf[]; projects: Project[] }) {
	const { locale } = useStore();
	const [chosen, setChosen] = useState(0);
	const filled = shelves
		.map((shelf) => ({ shelf, entries: shelf.items.flatMap((id) => projects.filter((p) => p.id === id)) }))
		.filter(({ entries }) => entries.length > 0);
	const current = filled[Math.min(chosen, filled.length - 1)];
	if (!current) return null;
	const title = (s: Shelf) => s.title[locale] ?? s.title.en;
	return (
		<section id="featured" aria-label={label}>
			{filled.length > 1 ? (
				<div className="shelves">
					{filled.map(({ shelf }, i) => (
						<button key={i} type="button" aria-pressed={shelf === current.shelf} onClick={() => setChosen(i)}>
							{title(shelf)}
						</button>
					))}
				</div>
			) : (
				<h2>{title(current.shelf)}</h2>
			)}
			<Row key={shelves.indexOf(current.shelf)} shelf={current.shelf} entries={current.entries} />
		</section>
	);
}
