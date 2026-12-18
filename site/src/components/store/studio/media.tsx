'use client';

// A listing's media on the directory: the icon, the gallery and the trailer, each reviewed on its own, and the
// store card and page they make. Media belongs to the ID's owner, so it opens once a release of
// the ID is approved. Alt text and refusal reasons are text; images load only from the service.

import { useCallback, useEffect, useRef, useState, type FormEvent, type PointerEvent } from 'react';
import { fill } from '@/lib/i18n/store-en';
import { ApiError } from '@/lib/store/admin';
import { bannerOf, FOCUS_MAX, objectPosition } from '@/lib/store/listing';
import {
	ALT_MAX,
	cropAxis,
	dragged,
	GALLERY_IMAGES,
	galleryOf,
	iconOf,
	MEDIA_TYPES,
	mediaOf,
	mediaSrc,
	moved,
	orderGallery,
	removeMedia,
	runCropSave,
	saveCrop,
	TRAILER_FRAME,
	TRAILER_MB,
	TRAILER_SECONDS,
	TRAILER_TYPE,
	trailerOf,
	trailerProblem,
	uploadMedia,
	type MediaItem,
	type MediaKind,
	type StudioProject,
} from '@/lib/store/studio';
import { directoryText } from '@/lib/store/safe';
import { Requirement } from '../admin/shell';
import { Avatar, Backdrop } from '../art';
import { useStore } from '../context';
import { Icon } from '../icons';
import { Player } from '../player';
import { Rich } from '../rich';
import { useStudio } from './shell';

/** The listing's media, or why it can't be read: null while loading. */
function useMedia(id: string, enabled: boolean): [MediaItem[] | null, string | null, () => Promise<void>] {
	const { version, fail } = useStudio();
	const [media, setMedia] = useState<MediaItem[] | null>(null);
	const [closed, setClosed] = useState<string | null>(null);
	const load = useCallback(async () => setMedia(await mediaOf(id)), [id]);
	useEffect(() => {
		if (!enabled) return;
		let live = true;
		mediaOf(id).then(
			(m) => live && setMedia(m),
			(e: unknown) => {
				if (!live) return;
				if (e instanceof ApiError && e.status === 403) setClosed(e.message || e.code);
				else fail(e);
			},
		);
		return () => {
			live = false;
		};
	}, [id, enabled, version, fail]);
	return [media, closed, load];
}

function Picture({ m }: { m: MediaItem }) {
	const src = mediaSrc(m.url);
	// eslint-disable-next-line @next/next/no-img-element
	return src ? <img src={src} alt={m.alt} width={m.width} height={m.height} /> : <span className="no-picture" />;
}

function MediaState({ m }: { m: MediaItem }) {
	const { d } = useStore();
	return (
		<>
			<small className="state" data-state={m.state}>
				{d.studio.mediaStates[m.state]}
			</small>
			{m.reason && <p className="feedback">{m.reason}</p>}
		</>
	);
}

/** What the browser reads of a video file, or null when it can't read it. */
function readVideo(file: File): Promise<{ duration: number; width: number; height: number } | null> {
	const url = URL.createObjectURL(file);
	const v = document.createElement('video');
	v.preload = 'metadata';
	v.muted = true;
	return new Promise<{ duration: number; width: number; height: number } | null>((done) => {
		v.onloadedmetadata = () => done({ duration: v.duration, width: v.videoWidth, height: v.videoHeight });
		v.onerror = () => done(null);
		v.src = url;
	}).finally(() => {
		v.removeAttribute('src');
		v.load();
		URL.revokeObjectURL(url);
	});
}

function AddMedia({ id, kind, disabled, replacing = false, onDone }: { id: string; kind: MediaKind; disabled: boolean; replacing?: boolean; onDone: () => Promise<void> }) {
	const { d } = useStore();
	const s = d.studio;
	const { token, run, busy } = useStudio();
	const [file, setFile] = useState<File | null>(null);
	const [alt, setAlt] = useState('');
	const input = useRef<HTMLInputElement>(null);
	const trailer = kind === 'trailer';
	async function submit(e: FormEvent) {
		e.preventDefault();
		if (!file) return;
		const ok = await run(async () => {
			if (trailer) {
				const problem = trailerProblem(file) ?? trailerProblem(file, (await readVideo(file)) ?? undefined);
				if (problem) {
					throw new Error(
						fill(s.trailerProblems[problem], { n: problem === 'size' ? TRAILER_MB : TRAILER_SECONDS, w: TRAILER_FRAME.long, h: TRAILER_FRAME.short }),
					);
				}
			}
			await uploadMedia(token, id, kind, alt.trim(), file);
			await onDone();
			return s.mediaUploaded;
		});
		if (ok) {
			setFile(null);
			setAlt('');
			if (input.current) input.current.value = '';
		}
	}
	return (
		<form onSubmit={submit}>
			<label>
				{trailer ? s.trailerFile : kind === 'icon' ? s.iconFile : s.imageFile} <Requirement required />
				<input
					ref={input}
					type="file"
					accept={trailer ? TRAILER_TYPE : MEDIA_TYPES}
					required
					disabled={disabled}
					onChange={(e) => setFile(e.target.files?.[0] ?? null)}
				/>
			</label>
			{!trailer && (
				<label>
					{s.alt} <Requirement required={kind === 'gallery'} />
					<input value={alt} maxLength={ALT_MAX} required={kind === 'gallery'} disabled={disabled} onChange={(e) => setAlt(e.target.value)} />
				</label>
			)}
			<div className="form-actions">
				<button className="action" disabled={busy || disabled || !file || (kind === 'gallery' && !alt.trim())}>
					{replacing ? s.replace : s.upload} <Icon name="arrow" />
				</button>
			</div>
		</form>
	);
}

/** The banner the gallery's first image makes, cropped where its owner drags it or sets it. */
function BannerCrop({ id, m, onDone }: { id: string; m: MediaItem; onDone: () => Promise<void> }) {
	const { d } = useStore();
	const s = d.studio;
	const { token, run, busy } = useStudio();
	const [focus, setLocal] = useState(m.focus);
	const [saved, setSaved] = useState(m.focus);
	const [failed, setFailed] = useState<number | null>(null);
	const [retry, setRetry] = useState(0);
	const axis = cropAxis(m.width, m.height);
	const src = mediaSrc(m.url);
	useEffect(() => {
		if (busy || focus === saved || focus === failed) return;
		const wait = setTimeout(() => {
			void runCropSave(run, () => saveCrop(token, id, m.sha256, focus, setSaved), onDone).then((result) => {
				if (result === 'failed') setFailed(focus);
				if (result === 'busy') setRetry((n) => n + 1);
			});
		}, 400);
		return () => clearTimeout(wait);
	}, [busy, failed, focus, saved, id, m.sha256, token, run, onDone, retry]);
	function changeFocus(next: number) {
		setFailed(null);
		setLocal(next);
	}
	function drag(e: PointerEvent<HTMLSpanElement>) {
		if (!axis || !e.isPrimary || e.button !== 0) return;
		const frame = e.currentTarget;
		const box = frame.getBoundingClientRect();
		const ratio = m.width / m.height;
		const extra = axis === 'x' ? box.height * ratio - box.width : box.width / ratio - box.height;
		if (extra <= 0) return;
		const start = focus;
		const from = axis === 'x' ? e.clientX : e.clientY;
		frame.setPointerCapture(e.pointerId);
		frame.onpointermove = (move) => changeFocus(dragged(start, (axis === 'x' ? move.clientX : move.clientY) - from, extra));
		frame.onlostpointercapture = () => {
			frame.onpointermove = null;
		};
	}
	return (
		<div className="banner-crop">
			<div className="section-head">
				<h2>{s.banner}</h2>
				<span role="status">{focus !== saved ? s.unsaved : ''}</span>
				{focus !== saved && focus === failed && (
					<button type="button" className="link" disabled={busy} onClick={() => setFailed(null)}>
						{d.admin.retry}
					</button>
				)}
			</div>
			<span className="banner" data-crop={axis ?? undefined} onPointerDown={drag}>
				{/* eslint-disable-next-line @next/next/no-img-element */}
				{src ? <img className="scene" alt="" src={src} draggable={false} style={{ objectPosition: objectPosition(focus) }} /> : <span className="no-picture" />}
			</span>
			{axis && (
				<label className="crop">
					{s.position}
					<input type="range" min={0} max={FOCUS_MAX} value={focus} onChange={(e) => changeFocus(Number(e.target.value))} />
				</label>
			)}
		</div>
	);
}

export function MediaEditor({ id }: { id: string }) {
	const { d } = useStore();
	const s = d.studio;
	const { token, run, busy } = useStudio();
	const [media, closed, load] = useMedia(id, true);
	const [playing, setPlaying] = useState(false);
	if (closed) return <p className="empty">{closed}</p>;
	if (!media) return null;
	const icon = iconOf(media);
	const trailer = trailerOf(media);
	const trailerSrc = trailer ? mediaSrc(trailer.url) : null;
	const gallery = galleryOf(media);
	const rejected = media.filter((m) => m.state === 'rejected');
	const reorder = (from: number, by: -1 | 1) =>
		run(async () => {
			await orderGallery(token, id, moved(gallery, from, by));
			await load();
		});
	const remove = (m: MediaItem) =>
		run(async () => {
			await removeMedia(token, id, m.sha256);
			await load();
			return s.mediaRemoved;
		});
	return (
		<div className="admin-columns media-editor">
			<div>
				<section>
				<h2>{s.icon}</h2>
				{icon && (
					<div className="icon-now">
						<Picture m={icon} />
						<div>
							<MediaState m={icon} />
						</div>
					</div>
				)}
				<AddMedia id={id} kind="icon" disabled={false} onDone={load} />
				</section>
			<section>
				<h2>{s.trailer}</h2>
				{trailer && (
					<div className="trailer-now">
						<MediaState m={trailer} />
						<div className="row-actions">
							<button type="button" className="btn" disabled={!trailerSrc} onClick={() => setPlaying(true)}>
								<Icon name="start" size={14} /> {d.player.play}
							</button>
							<button type="button" className="btn danger" disabled={busy} onClick={() => remove(trailer)}>
								{d.admin.delete}
							</button>
						</div>
					</div>
				)}
				<AddMedia id={id} kind="trailer" disabled={false} replacing={!!trailer} onDone={load} />
				{playing && trailerSrc && <Player name={s.trailer} src={trailerSrc} poster={mediaSrc(gallery[0]?.url ?? null) ?? undefined} onClose={() => setPlaying(false)} />}
			</section>
			</div>
			<section>
				{gallery[0] && <BannerCrop key={gallery[0].sha256} id={id} m={gallery[0]} onDone={load} />}
				<div className="section-head">
					<h2>{s.gallery}</h2>
					<small>
						{gallery.length}/{GALLERY_IMAGES}
					</small>
				</div>
				{gallery.length > 0 && (
					<ol className="gallery-list">
						{gallery.map((m, n) => (
							<li key={m.sha256}>
								<Picture m={m} />
								<div>
									<p>{m.alt}</p>
									<MediaState m={m} />
									<div className="row-actions">
										<button type="button" className="btn up" disabled={busy || n === 0} aria-label={fill(s.moveUp, { n: n + 1 })} onClick={() => reorder(n, -1)}>
											<Icon name="down" size={14} />
										</button>
										<button
											type="button"
											className="btn"
											disabled={busy || n === gallery.length - 1}
											aria-label={fill(s.moveDown, { n: n + 1 })}
											onClick={() => reorder(n, 1)}
										>
											<Icon name="down" size={14} />
										</button>
										<button type="button" className="btn danger" disabled={busy} onClick={() => remove(m)}>
											{d.admin.delete}
										</button>
									</div>
								</div>
							</li>
						))}
					</ol>
				)}
				<AddMedia id={id} kind="gallery" disabled={gallery.length >= GALLERY_IMAGES} onDone={load} />
				{rejected.length > 0 && (
					<>
						<h3>{s.mediaStates.rejected}</h3>
						<ul className="gallery-list">
							{rejected.map((m) => (
								<li key={m.sha256}>
									<span className="no-picture" />
									<div>
										<p>{m.alt || (m.kind === 'trailer' ? s.trailer : s.icon)}</p>
										<MediaState m={m} />
										<div className="row-actions">
											<button type="button" className="btn danger" disabled={busy} onClick={() => remove(m)}>
												{d.admin.delete}
											</button>
										</div>
									</div>
								</li>
							))}
						</ul>
					</>
				)}
			</section>
		</div>
	);
}

/** The project as the store will show it, with pending media in place of what it replaces. */
export function Preview({ p, card = false }: { p: StudioProject; card?: boolean }) {
	const { d } = useStore();
	const { account, profile } = useStudio();
	const owned = p.releases.some((u) => u.state === 'approved');
	const [media] = useMedia(p.id, owned);
	const icon = media ? iconOf(media) : null;
	const gallery = media ? galleryOf(media) : [];
	const iconSrc = icon ? mediaSrc(icon.url) : null;
	const sceneSrc = gallery[0] ? mediaSrc(gallery[0].url) : null;
	const tags = p.draft?.tags ?? [];
	return (
		<article className={card ? 'preview card-preview' : 'preview'}>
			<span className={sceneSrc ? 'banner' : 'banner built-in'}>
				{/* eslint-disable-next-line @next/next/no-img-element */}
				{sceneSrc ? <img className="scene" alt="" src={sceneSrc} style={{ objectPosition: objectPosition(gallery[0]?.focus) }} /> : <Backdrop name={bannerOf(p.id)} />}
				{/* eslint-disable-next-line @next/next/no-img-element */}
				{iconSrc && <img className="emblem" alt="" src={iconSrc} />}
			</span>
			<div className="preview-text">
				<h3>{directoryText(p.name)}</h3>
				{p.draft?.summary && <p>{p.draft.summary}</p>}
				{tags.length > 0 && <small>{tags.join(' · ')}</small>}
				<span className="creator">
					<Avatar seed={`${account.provider}:${account.account_id}`} />
					<span>{profile.name || fill(d.admin.account, { provider: d.admin.providers[account.provider], id: account.account_id })}</span>
				</span>
			</div>
			{!card && gallery.length > 1 && (
				<div className="preview-gallery">
					{gallery.slice(1).map((m) => (
						<Picture key={m.sha256} m={m} />
					))}
				</div>
			)}
			{!card && p.draft?.description && (
				<div className="rich">
					<Rich markdown={p.draft.description} />
				</div>
			)}
		</article>
	);
}
