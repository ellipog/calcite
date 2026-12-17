'use client';

// A listing's screenshots: a swipeable strip with thumbnails, each one opening a larger view that
// the arrow keys step through.

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { fill } from '@/lib/i18n/store-en';
import type { Project } from '@/lib/store/catalogue';
import { useStore } from './context';
import { Icon } from './icons';

const motion = (): ScrollBehavior => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth');

/** The element dialogs mount in, so the store's styles reach them. */
export const layer = () => document.querySelector<HTMLElement>('.store') ?? document.body;

/**
 * Runs a dialog's close handler only when it is really shut. Strict Mode mounts effects twice, so
 * the first cleanup's close event can arrive after the second mount has opened the dialog again.
 */
export const shut = (dialog: HTMLDialogElement, then: () => void) => {
	if (!dialog.open) then();
};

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
			<img alt={shot.alt} src={shot.url} />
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

export function Gallery({ project, children }: { project: Project; children?: ReactNode }) {
	const { d } = useStore();
	const shots = project.listing.gallery;
	const track = useRef<HTMLDivElement>(null);
	const strip = useRef<HTMLDivElement>(null);
	const [current, setCurrent] = useState(0);
	const [zoom, setZoom] = useState<number | null>(null);
	if (!shots.length) return null;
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
			{children}
			<div className="frames" ref={track} onScroll={onScroll}>
				{shots.map((s, i) => (
					<button key={s.url} type="button" aria-label={fill(d.gallery.enlarge, { n: i + 1 })} onClick={() => setZoom(i)}>
						{/* eslint-disable-next-line @next/next/no-img-element */}
						<img loading={i ? 'lazy' : undefined} src={s.url} alt={s.alt} />
					</button>
				))}
			</div>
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
								<button key={s.url} type="button" data-frame aria-label={fill(d.gallery.shot, { n: i + 1 })} aria-pressed={i === current} onClick={() => show(i)}>
									{/* eslint-disable-next-line @next/next/no-img-element */}
									<img loading="lazy" src={s.url} alt="" />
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
