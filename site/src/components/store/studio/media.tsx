'use client';

// A listing's media on the directory: the icon, the gallery and the trailer, each reviewed on its own, and the
// store card and page they make. Media belongs to the ID's owner, so it opens once a release of
// the ID is approved. Alt text and refusal reasons are text; images load only from the service.

import { useCallback, useEffect, useRef, useState, type FormEvent, type PointerEvent } from 'react';
import { fill } from '@/lib/i18n/store-en';
import { ApiError } from '@/lib/store/admin';
import { FOCUS_MAX, objectPosition } from '@/lib/store/listing';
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
	moveGallery,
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
import { pendingPixels } from '@/lib/store/sharp';
import { Requirement } from '../admin/shell';
import { Crystal } from '../art';
import { Avatar } from '../avatar';
import { useStore } from '../context';
import { CreatorName } from '../creator-name';
import { Icon } from '../icons';
import { Player } from '../player';
import { Rich } from '../rich';
import { SharpImage } from '../sharp-image';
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
	return src ? <SharpImage src={src} alt={m.alt} width={m.width} height={m.height} pixels={m.pixels} /> : <span className="no-picture" />;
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
					{replacing ? s.replace : s.upload}
				</button>
			</div>
		</form>
	);
}

function PendingPicture({ file }: { file: File }) {
	const [picture, setPicture] = useState<{ src: string; width: number; height: number } | null>(null);
	useEffect(() => {
		const src = URL.createObjectURL(file);
		const image = new Image();
		image.onload = () => setPicture({ src, width: image.naturalWidth, height: image.naturalHeight });
		image.src = src;
		return () => {
			image.onload = null;
			URL.revokeObjectURL(src);
		};
	}, [file]);
	if (!picture) return <span className="no-picture" />;
	return <SharpImage {...picture} alt="" pixels={pendingPixels(file.type, picture.width, picture.height)} draggable={false} />;
}

function AddGallery({ id, remaining, onDone }: { id: string; remaining: number; onDone: () => Promise<void> }) {
	const { d } = useStore();
	const s = d.studio;
	const { token, run, busy } = useStudio();
	const [queue, setQueue] = useState<{ id: number; file: File; alt: string }[]>([]);
	const [notice, setNotice] = useState('');
	const [progress, setProgress] = useState<{ n: number; total: number } | null>(null);
	const nextId = useRef(0);
	const disabled = busy || remaining <= 0;

	function add(files: File[]) {
		if (disabled || !files.length) return;
		const images = files.filter((file) => MEDIA_TYPES.split(',').includes(file.type));
		const items = images.slice(0, Math.max(0, remaining - queue.length)).map((file) => ({ id: nextId.current++, file, alt: '' }));
		setQueue((old) => [...old, ...items]);
		setNotice(images.length !== files.length ? s.imagesOnly : items.length !== images.length ? fill(s.galleryRoom, { n: remaining }) : '');
	}

	async function submit(e: FormEvent) {
		e.preventDefault();
		if (disabled || !queue.length || queue.length > remaining || queue.some((item) => !item.alt.trim())) return;
		setNotice('');
		await run(async () => {
			try {
				for (const [index, item] of queue.entries()) {
					setProgress({ n: index + 1, total: queue.length });
					await uploadMedia(token, id, 'gallery', item.alt.trim(), item.file);
					setQueue((old) => old.filter((queued) => queued.id !== item.id));
					await onDone();
				}
			} finally {
				setProgress(null);
			}
			return s.mediaUploaded;
		});
	}

	return (
		<form className="gallery-upload" onSubmit={submit}>
			<label
				className="gallery-drop"
				onDragOver={(e) => { if (e.dataTransfer.types.includes('Files')) e.preventDefault(); }}
				onDrop={(e) => { e.preventDefault(); add(Array.from(e.dataTransfer.files)); }}
				onPaste={(e) => { if (e.clipboardData.files.length) { e.preventDefault(); add(Array.from(e.clipboardData.files)); } }}
			>
				{s.addImages}
				<input type="file" multiple accept={MEDIA_TYPES} disabled={disabled} onChange={(e) => { add(Array.from(e.currentTarget.files ?? [])); e.currentTarget.value = ''; }} />
			</label>
			{queue.length > 0 && (
				<ul className="gallery-list">
					{queue.map((item) => (
						<li key={item.id}>
							<PendingPicture file={item.file} />
							<div>
								<p>{item.file.name}</p>
								<label>
									{s.alt} <Requirement required />
									<input value={item.alt} maxLength={ALT_MAX} required disabled={busy} onChange={(e) => {
										const alt = e.target.value;
										setQueue((old) => old.map((row) => row.id === item.id ? { ...row, alt } : row));
									}} />
								</label>
								<button type="button" className="btn danger" disabled={busy} onClick={() => setQueue((old) => old.filter((row) => row.id !== item.id))}>{d.admin.delete}</button>
							</div>
						</li>
					))}
				</ul>
			)}
			<p role="status">{progress ? fill(s.uploadProgress, progress) : notice}</p>
			{queue.length > 0 && (
				<div className="form-actions">
					<button className="action" disabled={disabled || queue.length > remaining || queue.some((item) => !item.alt.trim())}>{s.upload}</button>
				</div>
			)}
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
			<span className="picture" data-crop={axis ?? undefined} onPointerDown={drag}>
				{src ? <SharpImage alt="" src={src} width={m.width} height={m.height} pixels={m.pixels} draggable={false} style={{ objectPosition: objectPosition(focus) }} /> : <span className="no-picture" />}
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

/** The listing's media, to add to, order and remove. `onEdit` is stable: the crop saves again when it changes. */
export function MediaEditor({ id, onEdit }: { id: string; onEdit: () => void }) {
	const { d } = useStore();
	const s = d.studio;
	const { token, run, busy } = useStudio();
	const [media, closed, read] = useMedia(id, true);
	const load = useCallback(async () => {
		await read();
		onEdit();
	}, [read, onEdit]);
	const [playing, setPlaying] = useState(false);
	const dragging = useRef<number | null>(null);
	if (closed) return <p className="empty">{closed}</p>;
	if (!media) return null;
	const icon = iconOf(media);
	const trailer = trailerOf(media);
	const trailerSrc = trailer ? mediaSrc(trailer.url) : null;
	const gallery = galleryOf(media);
	const rejected = media.filter((m) => m.state === 'rejected');
	const reorder = (from: number, to: number) =>
		run(async () => {
			await orderGallery(token, id, moveGallery(gallery, from, to));
			await load();
		});
	const remove = (m: MediaItem) =>
		run(async () => {
			await removeMedia(token, id, m.sha256);
			await load();
			return s.mediaRemoved;
		});
	return (
		<div className="work-columns media-editor">
			<div>
				<section>
				<h2>{s.icon}</h2>
				{icon && (
					<div className="icon-now">
						<Picture m={icon} />
						<div>
							<MediaState m={icon} />
							<button type="button" className="btn danger" disabled={busy} onClick={() => remove(icon)}>{d.admin.delete}</button>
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
							<li
								key={m.sha256}
								draggable={!busy}
								onDragStart={(e) => { dragging.current = n; e.dataTransfer.setData('text/plain', m.sha256); e.dataTransfer.effectAllowed = 'move'; }}
								onDragEnd={() => { dragging.current = null; }}
								onDragOver={(e) => { if (dragging.current !== null) { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; } }}
								onDrop={(e) => {
									const from = dragging.current;
									dragging.current = null;
									if (from === null) return;
									e.preventDefault();
									if (!busy && from !== n) void reorder(from, n);
								}}
							>
								<Picture m={m} />
								<div>
									<p>{m.alt}</p>
									<MediaState m={m} />
									<div className="row-actions">
										<button type="button" className="btn up" disabled={busy || n === 0} aria-label={fill(s.moveUp, { n: n + 1 })} onClick={() => reorder(n, n - 1)}>
											<Icon name="down" size={14} />
										</button>
										<button
											type="button"
											className="btn"
											disabled={busy || n === gallery.length - 1}
											aria-label={fill(s.moveDown, { n: n + 1 })}
											onClick={() => reorder(n, n + 1)}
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
				<AddGallery id={id} remaining={GALLERY_IMAGES - gallery.length} onDone={load} />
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

/** The project as the store will show it, with pending media in place of what it replaces. A card
 *  has no description. */
export function Preview({ p, description, card = false }: { p: StudioProject; description?: string; card?: boolean }) {
	const { d } = useStore();
	const { account, profile, verified } = useStudio();
	const owned = p.releases.some((u) => u.state === 'approved');
	const [media] = useMedia(p.id, owned);
	const icon = media ? iconOf(media) : null;
	const gallery = media ? galleryOf(media) : [];
	const iconSrc = icon && mediaSrc(icon.url);
	const scene = gallery[0];
	const sceneSrc = scene && mediaSrc(scene.url);
	const tags = p.draft?.tags ?? [];
	return (
		<article className={card ? 'preview card-preview' : 'preview'}>
			<span className="picture">
				{sceneSrc ? <SharpImage alt="" src={sceneSrc} width={scene.width} height={scene.height} pixels={scene.pixels} style={{ objectPosition: objectPosition(scene.focus) }} /> : <Crystal seed={p.id} />}
			</span>
			{iconSrc ? <SharpImage className="emblem" alt="" src={iconSrc} width={icon.width} height={icon.height} pixels={icon.pixels} /> : <Crystal icon seed={p.id} className="emblem" />}
			<div className="preview-text">
				<h3>{directoryText(p.name)}</h3>
				{p.draft?.summary && <p>{p.draft.summary}</p>}
				{tags.length > 0 && <small>{tags.join(', ')}</small>}
				<span className="creator">
					<Avatar account={account} />
					<span><CreatorName name={profile.name || fill(d.admin.account, { provider: d.admin.providers[account.provider], id: account.account_id })} verified={verified} /></span>
				</span>
			</div>
			{!card && gallery.length > 1 && (
				<div className="preview-gallery">
					{gallery.slice(1).map((m) => (
						<Picture key={m.sha256} m={m} />
					))}
				</div>
			)}
			{!card && description && (
				<div className="rich">
					<Rich markdown={description} />
				</div>
			)}
		</article>
	);
}
