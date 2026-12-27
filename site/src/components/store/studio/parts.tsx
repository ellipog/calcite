'use client';

// Pieces the creator pages share: a project's state, its mark, and the bundle upload form.

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { fill } from '@/lib/i18n/store-en';
import { size } from '@/lib/store/format';
import { iconOf, mediaOf, mediaSrc, type MediaItem, type ProjectStatus, type Said, type Staged } from '@/lib/store/studio';
import { Requirement } from '../admin/shell';
import { Crystal } from '../art';
import { useStore } from '../context';
import { SharpImage } from '../sharp-image';
import { useStudio } from './shell';

/** Asks one question before `onAct`, or `onKeep` when it's closed. */
export function Prompt({ title, keep, act, onKeep, onAct, children }: { title: string; keep: string; act: string; onKeep: () => void; onAct: () => void; children?: ReactNode }) {
	const ref = useRef<HTMLDialogElement>(null);
	useEffect(() => {
		const el = ref.current;
		el?.showModal();
		return () => {
			if (el?.open) el.close();
		};
	}, []);
	return createPortal(
		<dialog ref={ref} className="loss-prompt" aria-labelledby="loss-prompt" onClose={(e) => !e.currentTarget.open && onKeep()}>
			<h3 id="loss-prompt">{title}</h3>
			{children}
			<div className="row-actions">
				<button type="button" className="btn" onClick={() => ref.current?.close()}>
					{keep}
				</button>
				<button type="button" className="action" onClick={onAct}>
					{act}
				</button>
			</div>
		</dialog>,
		document.querySelector<HTMLElement>('.store') ?? document.body,
	);
}

export function StatusMark({ status }: { status: ProjectStatus }) {
	const { d } = useStore();
	return (
		<small className="state" data-state={status}>
			{d.studio.statuses[status]}
		</small>
	);
}

/** A project's icon, the pending one first. Its media opens to the owner once a release of the ID is
 *  approved; before that, and when it can't be read, it's the crystal drawn from the ID. It's read again when `edits` changes. */
export function Mark({ id, owned, edits = 0 }: { id: string; owned: boolean; edits?: number }) {
	const { version } = useStudio();
	const [icon, setIcon] = useState<MediaItem | null>(null);
	useEffect(() => {
		if (!owned) return;
		let live = true;
		mediaOf(id).then(
			(media) => live && setIcon(iconOf(media)),
			() => {},
		);
		return () => {
			live = false;
		};
	}, [id, owned, version, edits]);
	const src = icon && mediaSrc(icon.url);
	return (
		<span className="mark">
			{src ? <SharpImage className="emblem" alt="" src={src} width={icon.width} height={icon.height} pixels={icon.pixels} /> : <Crystal icon seed={id} className="emblem" />}
		</span>
	);
}

/**
 * A form that uploads one bundle with `send` and reloads the projects. With `said` it takes release
 * notes too, and with `tag` a Git tag.
 */
export function UploadForm({ send, said = false, tag = false }: { send: (file: File, said: Said) => Promise<Staged>; said?: boolean; tag?: boolean }) {
	const { d, intl } = useStore();
	const s = d.studio;
	const { run, reload, busy } = useStudio();
	const [file, setFile] = useState<File | null>(null);
	const [notes, setNotes] = useState('');
	const [gitTag, setGitTag] = useState('');
	const input = useRef<HTMLInputElement>(null);
	async function submit(e: FormEvent) {
		e.preventDefault();
		if (!file) return;
		const ok = await run(async () => {
			const staged = await send(file, said ? { notes, tag: tag ? gitTag : '' } : {});
			await reload();
			return fill(s.uploaded, { id: staged.id, version: staged.version });
		});
		if (ok) {
			setFile(null);
			setNotes('');
			setGitTag('');
			if (input.current) input.current.value = '';
		}
	}
	return (
		<form className="upload-form" onSubmit={submit}>
			<label>
				{s.bundle} <Requirement required />
				<input ref={input} type="file" accept=".calcite" required onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
			</label>
			{file && <small>{size(intl, d, file.size)}</small>}
			{said && tag && (
				<label>
					{s.gitTag} <Requirement required={false} />
					<input value={gitTag} placeholder="v1.0.0" maxLength={100} onChange={(e) => setGitTag(e.target.value)} />
				</label>
			)}
			{said && (
				<label>
					{s.releaseNotes} <Requirement required={false} />
					<textarea value={notes} maxLength={2000} onChange={(e) => setNotes(e.target.value)} />
				</label>
			)}
			<div className="form-actions">
				<button className="action" disabled={busy || !file}>
					{s.upload}
				</button>
			</div>
		</form>
	);
}
