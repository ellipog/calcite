'use client';

// Pieces the creator pages share: a project's state, its mark, and the bundle upload form.

import { useRef, useState, type FormEvent } from 'react';
import { fill } from '@/lib/i18n/store-en';
import { size } from '@/lib/store/format';
import type { ProjectStatus, Said, Staged } from '@/lib/store/studio';
import { Requirement } from '../admin/shell';
import { Identicon } from '../art';
import { useStore } from '../context';
import { Icon } from '../icons';
import { useStudio } from './shell';

export function StatusMark({ status }: { status: ProjectStatus }) {
	const { d } = useStore();
	return (
		<small className="state" data-state={status}>
			{d.studio.statuses[status]}
		</small>
	);
}

export function Mark({ id, src }: { id: string; src?: string | null }) {
	// eslint-disable-next-line @next/next/no-img-element
	if (src) return <img className="emblem" alt="" src={src} />;
	return (
		<span className="mark">
			<Identicon seed={id} />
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
					{s.upload} <Icon name="arrow" />
				</button>
			</div>
		</form>
	);
}
