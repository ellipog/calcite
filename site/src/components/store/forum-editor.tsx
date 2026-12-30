'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { api, ApiError, type Session } from '@/lib/store/admin';
import { readReleases } from '@/lib/store/api';
import { FORUM_BASE, projectPath } from '@/lib/store/config';
import { AREAS, KINDS, forumError, threadPath, validLines, validPost, type Area, type Filters, type Kind, type Plugin, type Post } from '@/lib/store/forum';
import { useStore } from './context';
import { SignIn } from './forum-common';
import { Select } from './parts';

export function Destination({ plugins, plugin, area, onChange, all }: {
	plugins: Plugin[]; plugin: string; area: Area | ''; all?: boolean;
	onChange: (target: { plugin: string; area: Area | ''; version: string }) => void;
}) {
	const { forum: d } = useStore();
	return <Select label={d.area} value={plugin || (area && '#' + area)}
		options={[
			...(all ? [['', d.allAreas] as [string, string]] : []),
			...AREAS.map((a): [string, string] => ['#' + a, d[a]]),
			...plugins.map((p): [string, string] => [p.id, p.name]),
		]}
		onChange={(value) => onChange({
			plugin: value.startsWith('#') ? '' : value,
			area: AREAS.find((a) => '#' + a === value) ?? '',
			version: '',
		})}
	/>;
}

export function Versions({ plugin, versions, value, onChange }: {
	plugin: string; versions?: string[]; value: string; onChange: (v: string) => void;
}) {
	const { forum: d } = useStore();
	const [result, setResult] = useState<{ id: string; versions: string[] }>();
	const [retry, setRetry] = useState(0);
	useEffect(() => {
		if (versions || !plugin) return;
		let live = true;
		readReleases((path) => api('GET', path), plugin).then((releases) => {
			if (live) setResult({ id: plugin, versions: releases?.map((r) => r.entry.approval.version) ?? [] });
		}).catch(() => { if (live) setResult({ id: plugin, versions: [] }); });
		return () => { live = false; };
	}, [plugin, versions, retry]);
	const available = versions ?? (result?.id === plugin ? result.versions : undefined);
	const choices = new Set(available);
	if (value) choices.add(value);
	return (
		<>
			<Select label={d.version} value={value} onChange={onChange}
				options={[[ '', d.allVersions ], ...Array.from(choices, (v): [string, string] => [v, 'v' + v])]} />
			{available?.length === 0 && <button type="button" className="link" onClick={() => setRetry(retry + 1)}>{d.retry}</button>}
		</>
	);
}

type Target =
	| { mode: 'new'; plugins: Plugin[]; filters: Filters }
	| { mode: 'comment'; plugin: string; versions: string[]; selected: string }
	| { mode: 'reply'; thread: number }
	| { mode: 'edit'; thread: number; post: Post };

interface Draft {
	title: string;
	body: string;
	original: string;
	kind: Kind;
	plugin: string;
	version: string;
	area: Area | '';
	nonce: string;
}

function initial(target: Target, key: string): Draft {
	const text = target.mode === 'edit' ? target.post.body : '';
	const filters = target.mode === 'new' ? target.filters : null;
	const plugin = target.mode === 'comment' ? target.plugin : filters?.plugin ?? '';
	const empty: Draft = {
		body: text, original: text, title: '', nonce: '', plugin,
		version: target.mode === 'comment' ? target.selected : filters?.version ?? '',
		area: plugin ? '' : filters?.area || 'general',
		kind: target.mode === 'comment' ? 'comment' : filters?.kind || 'question',
	};
	// Editors mount only after the store has loaded the account in the browser.
	try {
		const draft = JSON.parse(sessionStorage.getItem(key) ?? 'null');
		if (draft && Object.keys(empty).every((k) => typeof draft[k] === 'string') &&
			KINDS.includes(draft.kind) && (target.mode !== 'comment' || draft.plugin === plugin)) return draft;
	} catch { /* Private browsing can disable storage. */ }
	return empty;
}

export function Editor({ account, target, done, cancel }: {
	account: Session; target: Target; done: (id: number) => void; cancel?: () => void;
}) {
	const { forum: d, forumMode, intl } = useStore();
	const { mode } = target;
	const thread = 'thread' in target ? target.thread : 0;
	const context = target.mode === 'edit' ? target.post.id : target.mode === 'comment' ? target.plugin : thread;
	const key = ['calcite.forum', account.account.account_id, mode, context].join('.');
	const [draft, setDraft] = useState(() => initial(target, key));
	const [saved, setSaved] = useState<boolean | undefined>(draft.nonce ? true : undefined);
	const form = useRef<HTMLFormElement>(null);
	useEffect(() => {
		if (mode === 'new') form.current?.querySelector<HTMLElement>('input, textarea')?.focus();
	}, [mode]);
	const mounted = useRef(false);
	useEffect(() => {
		mounted.current = true;
		return () => { mounted.current = false; };
	}, []);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState<unknown>();
	const { title, body, plugin, area, kind, original } = draft;
	const version = target.mode === 'comment' && !draft.nonce ? target.selected : draft.version;
	const conflict = target.mode === 'edit' && original !== target.post.body;
	const needsTitle = mode === 'new' && kind !== 'comment';
	const length = [...body].length;
	const bodyError = length > 4000 ? d.invalid : !validLines(body) ? d.tooManyLines : '';
	const canSubmit = forumMode === 'on' && !conflict && validPost(title, body, needsTitle) && (mode !== 'edit' || body !== original);
	const label = mode === 'edit' ? d.save : mode === 'reply' ? d.sendReply : needsTitle ? d.publish : d.sendComment;
	const path = thread ? threadPath(thread) : mode === 'comment' ? projectPath(plugin) : FORUM_BASE;
	const update = (changes: Partial<Draft>) => {
		const value = { ...draft, version, ...changes, nonce: crypto.randomUUID() };
		setDraft(value);
		setError(undefined);
		try {
			sessionStorage.setItem(key, JSON.stringify(value));
			setSaved(true);
		} catch { setSaved(false); }
	};
	const clear = () => {
		try {
			// A previous editor may finish after the user has reopened it and written more.
			const current = JSON.parse(sessionStorage.getItem(key) ?? 'null');
			if (current?.nonce === draft.nonce || (mounted.current && saved === false)) sessionStorage.removeItem(key);
		} catch { /* Storage unavailable. */ }
		if (mounted.current) setSaved(undefined);
	};
	const submit = async (event: FormEvent) => {
		event.preventDefault();
		if (busy || !canSubmit) return;
		setBusy(true);
		setError(undefined);
		const nonce = draft.nonce || crypto.randomUUID();
		const data = target.mode === 'edit' ? { action: 'edit', post: target.post.id, original, body }
			: mode === 'reply' ? { action: 'reply', body, nonce }
			: { kind, area, plugin, version, title: needsTitle ? title.trim() : '', body, nonce };
		try {
			const response = await api<{ id?: number; changed?: boolean }>('POST', thread ? '/forum/' + thread : '/forum', account.form_token, data);
			if (mode === 'edit') {
				if (typeof response?.changed !== 'boolean') throw new Error();
			} else if (!response?.id || !Number.isSafeInteger(response.id) || response.id < 1) throw new Error();
			clear();
			if (!mounted.current) return;
			setDraft(initial(target, key));
			done(response.id ?? thread);
		} catch (e) { setError(e); }
		finally { setBusy(false); }
	};
	return (
		<form ref={form} className="forum-editor" onSubmit={submit}>
			<fieldset disabled={busy || forumMode !== 'on'}>
				{target.mode === 'new' && (
					<div className="forum-controls">
						<Select label={d.type} value={kind} options={KINDS.map((k) => [k, d[k]])} onChange={(kind) => update({ kind: kind as Kind })} />
						<Destination plugins={target.plugins} plugin={plugin} area={area} onChange={update} />
						{plugin && <Versions plugin={plugin} value={version} onChange={(version) => update({ version })} />}
					</div>
				)}
				{needsTitle && <label>{d.threadTitle} <input required value={title} aria-invalid={[...title.trim()].length > 110} onChange={(e) => update({ title: e.target.value })} /></label>}
				<label>{mode === 'comment' ? d.addComment : mode === 'reply' ? d.reply : mode === 'edit' ? d.edit : d.message}{' '}
					<textarea required aria-invalid={!!bodyError} rows={mode === 'new' ? 6 : 3} value={body} onChange={(e) => update({ body: e.target.value })} />
				</label>
				{conflict && <p role="alert">{d.changed} <button type="button" className="link" onClick={() => update({ original: target.post.body })}>{d.edit}</button></p>}
				{saved === false && <p role="alert">{d.notSaved}</p>}
				<div className="forum-controls">
					{target.mode === 'comment' && <Versions plugin={plugin} versions={target.versions} value={version} onChange={(version) => update({ version })} />}
					<small className="forum-length">{saved && d.draft + ' · '}{length}/4000</small>
					{cancel && <button type="button" className="btn" onClick={() => { clear(); cancel(); }}>{d.cancel}</button>}
					<button className="action" disabled={!canSubmit}>{busy ? d.loading : label}</button>
				</div>
				{needsTitle && [...title.trim()].length > 110 && <p role="alert">{d.titleLimit}</p>}
				{bodyError && <p role="alert">{bodyError}</p>}
				{error != null && <p role="alert">{forumError(d, error, false, intl)} {error instanceof ApiError && error.status === 401 && <SignIn path={path} />}</p>}
			</fieldset>
		</form>
	);
}
