'use client';

// A listing's screenshots: a swipeable strip with thumbnails, each one opening a larger view that
// the arrow keys step through, and its video behind a button.

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { fill } from '@/lib/i18n/store-en';
import type { Project } from '@/lib/store/catalogue';
import { mediaUrl } from '@/lib/store/media';
import { useStore } from './context';
import { Icon } from './icons';
import { layer, Player, shut } from './player';

const motion = (): ScrollBehavior => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth');

export function VideoButton({ project }: { project: Project }) {
	const { d } = useStore();
	const [open, setOpen] = useState(false);
	const trailer = project.listing.trailer;
	if (!trailer) return null;
	return (
		<>
			<button type="button" className="play" aria-label={fill(d.gallery.play, { name: project.name })} onClick={() => setOpen(true)}>
				<Icon name="play" size={16} />
				{d.gallery.video}
			</button>
			{open && <Player name={project.name} src={mediaUrl(trailer)} onClose={() => setOpen(false)} />}
		</>
	);
}

function Viewer({ project, start, onClose }: { project: Project; start: number; onClose: (at: number) => void }) {
	const { d } = useStore();
	const ref = useRef<HTMLDialogElement>(null);
	const [i, setI] = useState(start);
	const shots = project.listing.gallery;
	const wrap = (n: number) => (n + shots.length) % shots.length;
	useEffect(() => {
		const el = ref.current;
		el?.showModal();
		return () => {
			if (el?.open) el.close();
		};
	}, []);
	const shot = shots[i];
	return createPortal(
		<dialog
			ref={ref}
			className="viewer"
			aria-label={fill(d.gallery.label, { name: project.name })}
			onClose={(e) => shut(e.currentTarget, () => onClose(i))}
			onKeyDown={(e) => {
				if (e.key === 'ArrowRight') setI(wrap(i + 1));
				if (e.key === 'ArrowLeft') setI(wrap(i - 1));
			}}
		>
			{/* eslint-disable-next-line @next/next/no-img-element */}
			<img alt={shot.alt} src={mediaUrl(shot.media)} />
			<footer>
				<button type="button" className="btn" onClick={() => setI(wrap(i - 1))}>
					{d.gallery.prev}
				</button>
				<span>
					{i + 1} / {shots.length}
				</span>
				<button type="button" className="btn" onClick={() => setI(wrap(i + 1))}>
					{d.gallery.nextShort}
				</button>
				<button type="button" className="btn" onClick={() => ref.current?.close()}>
					{d.gallery.close}
				</button>
			</footer>
		</dialog>,
		layer(),
	);
}

export function Gallery({ project }: { project: Project }) {
	const { d } = useStore();
	const shots = project.listing.gallery;
	const track = useRef<HTMLDivElement>(null);
	const strip = useRef<HTMLDivElement>(null);
	const [current, setCurrent] = useState(0);
	const [zoom, setZoom] = useState<number | null>(null);
	if (!shots.length) return <VideoButton project={project} />;
	const show = (n: number) => {
		const el = track.current;
		if (!el) return;
		el.scrollTo({ left: ((n + shots.length) % shots.length) * el.clientWidth, behavior: motion() });
	};
	const onScroll = () => {
		const el = track.current;
		if (!el?.clientWidth) return;
		const at = Math.round(el.scrollLeft / el.clientWidth);
		setCurrent(at);
		const thumb = strip.current?.children[at] as HTMLElement | undefined;
		if (thumb && strip.current) strip.current.scrollLeft = thumb.offsetLeft + (thumb.offsetWidth - strip.current.clientWidth) / 2;
	};
	return (
		<div className="shots" aria-label={fill(d.gallery.label, { name: project.name })}>
			<div className="frames" ref={track} onScroll={onScroll}>
				{shots.map((s, i) => (
					<button key={s.media.sha256} type="button" aria-label={fill(d.gallery.enlarge, { n: i + 1 })} onClick={() => setZoom(i)}>
						{/* eslint-disable-next-line @next/next/no-img-element */}
						<img loading={i ? 'lazy' : undefined} src={mediaUrl(s.media)} alt={s.alt} />
					</button>
				))}
			</div>
			<VideoButton project={project} />
			{shots.length > 1 && (
				<>
					<span className="frame-count">
						{current + 1} / {shots.length}
					</span>
					<div className="thumbs">
						<button type="button" className="btn" aria-label={d.gallery.previous} onClick={() => show(current - 1)}>
							<Icon name="back" />
						</button>
						<div ref={strip}>
							{shots.map((s, i) => (
								<button key={s.media.sha256} type="button" data-frame aria-label={fill(d.gallery.shot, { n: i + 1 })} aria-pressed={i === current} onClick={() => show(i)}>
									{/* eslint-disable-next-line @next/next/no-img-element */}
									<img loading="lazy" src={mediaUrl(s.media)} alt="" />
								</button>
							))}
						</div>
						<button type="button" className="btn" aria-label={d.gallery.next} onClick={() => show(current + 1)}>
							<Icon name="arrow" />
						</button>
					</div>
				</>
			)}
			{zoom !== null && (
				<Viewer
					project={project}
					start={zoom}
					onClose={(at) => {
						setZoom(null);
						show(at);
						// The dialog hands focus back to the frame that opened it; move it to the one shown.
						(track.current?.children[at] as HTMLElement | undefined)?.focus({ preventScroll: true });
					}}
				/>
			)}
		</div>
	);
}
