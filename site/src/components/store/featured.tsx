'use client';

// The featured shelves an admin sets (CAL-1955): one shelf's listings beside the picture of one of
// them, each in turn or the one under the pointer or focus. Narrow screens show the shelf as a row of
// pictures to swipe. The time each one has is the CSS animation on `.turn`, so store.css also says
// what holds it.

import { useEffect, useRef, useState } from 'react';
import type { Project } from '@/lib/store/catalogue';
import { projectPath } from '@/lib/store/config';
import type { Shelf } from '@/lib/store/listing';
import { swipedTo } from '@/lib/store/swipe';
import { Emblem, Picture } from './art';
import { useStore } from './context';
import { DetailLink } from './detail-link';
import { motion } from './gallery';
import { Icon } from './icons';
import { StatusText } from './parts';
import { cameFrom } from '@/lib/store/visits';

/** Where the row scrolls to for each listing. The last ones share its end when several fit. */
const stops = (row: HTMLElement) => {
	const items = [...row.children] as HTMLElement[];
	return items.map((li) => Math.min(li.offsetLeft - items[0].offsetLeft, row.scrollWidth - row.clientWidth));
};

function Row({ shelf, entries, paused, onSwipe }: { shelf: Shelf; entries: Project[]; paused: boolean; onSwipe: () => void }) {
	const { d, href } = useStore();
	const box = useRef<HTMLDivElement>(null);
	const row = useRef<HTMLOListElement>(null);
	const settled = useRef<ReturnType<typeof setTimeout>>(undefined);
	const [away, setAway] = useState(true);
	const [touched, setTouched] = useState(false);
	const [[active, last], setActive] = useState<[number, number]>([0, 0]);
	const show = (n: number) => setActive(([now, before]) => (n === now ? [now, before] : [n, now]));
	const visit = () => cameFrom('featured');
	useEffect(() => {
		if (!box.current) return;
		const io = new IntersectionObserver(([e]) => setAway(!e.isIntersecting), { threshold: 0.4 });
		io.observe(box.current);
		return () => io.disconnect();
	}, []);
	useEffect(() => () => clearTimeout(settled.current), []);
	const next = () => {
		const n = (active + 1) % entries.length;
		show(n);
		if (row.current) row.current.scrollTo({ left: stops(row.current)[n], behavior: motion() });
	};
	// Once the row is still: anywhere but at the active listing, someone swiped it there.
	const settle = () => {
		clearTimeout(settled.current);
		settled.current = setTimeout(() => {
			setTouched(false);
			const el = row.current;
			if (!el || el.scrollWidth <= el.clientWidth) return;
			const at = swipedTo(stops(el), active, el.scrollLeft);
			if (at === null) return;
			show(at);
			onSwipe();
		}, 150);
	};
	const onTouchStart = () => {
		clearTimeout(settled.current);
		setTouched(true);
	};
	return (
		<div className="shelf-row" ref={box} data-held={paused || away || touched ? '' : undefined}>
			<div className="stage" aria-hidden="true">
				{entries.map((p, i) => (
					<DetailLink key={p.id} href={href(projectPath(p.id))} tabIndex={-1} data-state={i === active ? 'on' : i === last ? 'last' : undefined} onNavigate={visit}>
						<Picture listing={p.listing} large priority={i === 0} />
					</DetailLink>
				))}
			</div>
			<ol ref={row} data-ranked={shelf.ranked ? '' : undefined} onScroll={settle} onTouchStart={onTouchStart} onTouchEnd={settle} onTouchCancel={settle}>
				{entries.map((p, i) => (
					<li key={p.id} data-on={i === active ? '' : undefined} onPointerEnter={(e) => e.pointerType === 'mouse' && show(i)} onFocus={() => show(i)}>
						<DetailLink href={href(projectPath(p.id))} onNavigate={visit}>
							<Picture listing={p.listing} large />
							{shelf.ranked && <span className="place">{i + 1}</span>}{' '}
							<Emblem listing={p.listing} />
							<span className="what">
								<span className="named">
									<span>
										<b>{p.name}</b>{' '}
										{p.releases[0].entry.port && <span className="port-tag">{d.port.tag}</span>}
									</span>{' '}
									{p.releases[0].entry.port && (
										<span className="official">
											<StatusText project={p} />
										</span>
									)}
								</span>{' '}
								<span>{p.listing.directory.summary}</span>
							</span>{' '}
						</DetailLink>
						{i === active && entries.length > 1 && <i className="turn" aria-hidden="true" onAnimationEnd={next} />}
					</li>
				))}
			</ol>
		</div>
	);
}

export function Featured({ label, shelves, projects }: { label: string; shelves: Shelf[]; projects: Project[] }) {
	const { d, locale } = useStore();
	const [chosen, setChosen] = useState(0);
	const [paused, setPaused] = useState(false);
	const filled = shelves
		.map((shelf) => ({ shelf, entries: shelf.items.flatMap((id) => projects.filter((p) => p.id === id)) }))
		.filter(({ entries }) => entries.length > 0);
	const current = filled[Math.min(chosen, filled.length - 1)];
	if (!current) return null;
	const title = (s: Shelf) => s.title[locale] ?? s.title.en;
	return (
		<section id="featured" aria-label={label}>
			<div className="shelf-head">
				{filled.length > 1 ? (
					<div className="shelves">
						{filled.map(({ shelf }, i) => (
							<button key={i} type="button" aria-pressed={shelf === current.shelf} onClick={() => setChosen(i)}>
								{title(shelf)}{' '}
							</button>
						))}
					</div>
				) : (
					<h2>{title(current.shelf)}</h2>
				)}{' '}
				{current.entries.length > 1 && (
					<button type="button" className="hold" aria-label={paused ? d.player.play : d.player.pause} onClick={() => setPaused(!paused)}>
						<Icon name={paused ? 'start' : 'pause'} size={16} />
					</button>
				)}
			</div>
			<Row key={shelves.indexOf(current.shelf)} shelf={current.shelf} entries={current.entries} paused={paused} onSwipe={() => setPaused(true)} />
		</section>
	);
}
