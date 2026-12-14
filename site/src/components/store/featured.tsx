'use client';

// The featured row: an admin's shelves of listings (CAL-1955), one slide at a time, with the
// shelf's list beside it to jump between them.

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { fill } from '@/lib/i18n/store-en';
import type { Project } from '@/lib/store/catalogue';
import { projectPath, type Tab } from '@/lib/store/config';
import type { Shelf } from '@/lib/store/listing';
import { mediaUrl } from '@/lib/store/media';
import { Banner, Byline, Emblem } from './art';
import { useStore } from './context';
import { VideoButton } from './gallery';
import { Icon } from './icons';
import { StatusText, Tags } from './parts';

const motion = (): ScrollBehavior => (matchMedia('(prefers-reduced-motion:reduce)').matches ? 'instant' : 'smooth');

function Slide({ project, active, onTag }: { project: Project; active: boolean; onTag: (tag: string) => void }) {
	const { d, href } = useStore();
	const [peek, setPeek] = useState(0);
	const shots = project.listing.gallery;
	const options = shots.length > 1 ? shots.slice(0, 4) : [];
	const url = href(projectPath(project.tab, project.id));
	return (
		<div className="slide" inert={!active}>
			<div className={peek ? 'stage alternate' : 'stage'}>
				<Link className="open-feature" href={url} aria-label={project.name}>
					<Banner listing={project.listing} scene={options[peek]?.media} />
				</Link>
				{options.length > 1 && (
					<div className="peek">
						{options.map((s, j) => (
							<button
								key={s.media.sha256}
								type="button"
								aria-label={fill(d.featured.preview, { n: j + 1 })}
								aria-pressed={peek === j}
								onClick={() => setPeek(j)}
								onPointerOver={(e) => {
									if (e.pointerType === 'mouse') setPeek(j);
								}}
							>
								{/* eslint-disable-next-line @next/next/no-img-element */}
								<img loading="lazy" src={mediaUrl(s.media)} alt="" />
							</button>
						))}
					</div>
				)}
				<VideoButton project={project} />
			</div>
			<div className="pitch">
				<div>
					<h2 title={project.name} data-long={project.name.length > 13 ? '' : undefined}>
						{project.name}
					</h2>
					<small>
						<Byline publisher={project.listing.publisher} />
						{project.releases[0].entry.port && (
							<>
								{' · '}
								<StatusText project={project} />
							</>
						)}
					</small>
				</div>
				<p>{project.listing.directory.summary}</p>
				<Tags project={project} limit={3} onTag={onTag} />
				<Link href={url} className="open-feature action">
					{project.tab === 'ports' ? d.featured.viewPort : d.featured.viewPlugin}
					<Icon name="arrow" size={19} />
				</Link>
			</div>
		</div>
	);
}

export function Featured({ tab, shelves, projects, onTag }: { tab: Tab; shelves: Shelf[]; projects: Project[]; onTag: (tag: string) => void }) {
	const { d, locale } = useStore();
	const [shelf, setShelf] = useState(0);
	const [positions, setPositions] = useState<number[]>(() => shelves.map(() => 0));
	const track = useRef<HTMLDivElement>(null);
	const entries = (shelves[shelf]?.items ?? []).flatMap((id) => projects.filter((p) => p.id === id));
	const active = Math.min(positions[shelf] ?? 0, Math.max(0, entries.length - 1));

	const activate = useCallback(
		(n: number) => setPositions((all) => all.map((p, i) => (i === shelf ? n : p))),
		[shelf],
	);
	const move = useCallback(
		(n: number, instant = false) => {
			const el = track.current;
			if (!el?.clientWidth || !entries.length) return;
			const next = (n + entries.length) % entries.length;
			el.scrollTo({ left: next * el.clientWidth, behavior: instant ? 'instant' : motion() });
			activate(next);
		},
		[entries.length, activate],
	);

	// A new shelf starts where the reader left it.
	useEffect(() => {
		const el = track.current;
		if (el?.clientWidth) el.scrollTo({ left: (positions[shelf] ?? 0) * el.clientWidth, behavior: 'instant' });
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [shelf]);

	useEffect(() => {
		const el = track.current;
		if (!el) return;
		const settle = () => {
			if (el.clientWidth && el.isConnected) activate(Math.round(el.scrollLeft / el.clientWidth));
		};
		el.addEventListener('scrollend', settle);
		return () => el.removeEventListener('scrollend', settle);
	}, [activate]);

	if (!entries.length) return null;
	const current = shelves[shelf];
	return (
		<section id="featured" aria-label={tab === 'ports' ? d.featured.ports : d.featured.plugins}>
			<div className="slides" ref={track}>
				{entries.map((p, i) => (
					<Slide key={p.id} project={p} active={i === active} onTag={onTag} />
				))}
			</div>
			<div className="chart-switch">
				{shelves.map((s, i) => (
					<button key={s.id} type="button" aria-pressed={i === shelf} onClick={() => setShelf(i)}>
						{s.title[locale]}
					</button>
				))}
			</div>
			<div className="queue">
				{entries.map((p, i) => (
					<button key={p.id} type="button" aria-pressed={i === active} onClick={() => move(i)}>
						<small>{current.ranked ? String(i + 1).padStart(2, '0') : '+'}</small>
						<Emblem listing={p.listing} />
						<span title={p.name}>{p.name}</span>
					</button>
				))}
			</div>
			<div className="arrows">
				<button type="button" className="btn" aria-label={d.featured.previous} onClick={() => move(active - 1)}>
					<Icon name="back" size={18} />
				</button>
				<span aria-live="polite">
					{active + 1} / {entries.length}
				</span>
				<button type="button" className="btn" aria-label={d.featured.next} onClick={() => move(active + 1)}>
					<Icon name="arrow" size={18} />
				</button>
			</div>
		</section>
	);
}
