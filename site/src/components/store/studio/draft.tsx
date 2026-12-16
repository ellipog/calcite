'use client';

// A draft listing: plugin.toml's [directory] table as a form, kept in the directory, and the table
// it makes to paste into plugin.toml. The directory reads a listing only from an uploaded bundle.

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { fill, type StoreDict } from '@/lib/i18n/store-en';
import { STUDIO, studioPath } from '@/lib/store/config';
import { CATEGORIES, SUMMARY_MAX, TAGS_MAX } from '@/lib/store/listing';
import { DESCRIPTION_FILE, directoryToml, draftProblems, emptyDraft, linesOf, listOf, NAME_MAX, type Draft, type DraftField, type DraftProblem } from '@/lib/store/studio';
import { Problems, Requirement } from '../admin/shell';
import { useStore } from '../context';
import { Icon } from '../icons';
import { useStudio } from './shell';

export function problemLine(d: StoreDict, p: DraftProblem): string {
	const s = d.studio;
	return fill(s.problems[p.kind], { field: s.fields[p.field], n: p.max ?? 0 });
}

function Copy({ text }: { text: string }) {
	const { d } = useStore();
	const [done, setDone] = useState<string | null>(null);
	return (
		<button
			type="button"
			className="btn"
			onClick={() => navigator.clipboard.writeText(text).then(() => setDone(d.admin.copied), () => setDone(d.admin.copyFailed))}
		>
			{done ?? d.admin.copy}
		</button>
	);
}

/** The draft's plugin.toml table, and its description file when it has one. */
export function TableOut({ draft }: { draft: Draft }) {
	const { d } = useStore();
	const s = d.studio;
	const toml = directoryToml(draft);
	return (
		<section className="table-out">
			<div className="section-head">
				<h2>plugin.toml</h2>
				<Copy text={toml} />
			</div>
			<pre>{toml}</pre>
			{draft.description.trim() && (
				<div className="form-actions">
					<a className="btn" download="description.md" href={`data:text/markdown;charset=utf-8,${encodeURIComponent(draft.description)}`}>
						{fill(s.downloadFile, { file: DESCRIPTION_FILE })} <Icon name="download" />
					</a>
				</div>
			)}
		</section>
	);
}

export function DraftForm({ initial, fixedId = false }: { initial?: Draft; fixedId?: boolean }) {
	const { d, href, locale } = useStore();
	const s = d.studio;
	const f = s.fields;
	const router = useRouter();
	const { projects, saveDraft, run } = useStudio();
	const [draft, setDraft] = useState<Draft>(initial ?? emptyDraft());
	const [tags, setTags] = useState((initial?.tags ?? []).join(', '));
	const [authors, setAuthors] = useState((initial?.authors ?? []).join(', '));
	const [commands, setCommands] = useState((initial?.commands ?? []).join('\n'));
	const [wrong, setWrong] = useState<Set<DraftField>>(new Set());
	const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((x) => ({ ...x, [key]: value }));
	const invalid = (field: DraftField) => (wrong.has(field) ? true : undefined);

	async function submit(e: FormEvent) {
		e.preventDefault();
		const next = { ...draft, tags: listOf(tags).map((t) => t.toLowerCase()), authors: listOf(authors), commands: linesOf(commands) };
		const taken = fixedId ? [] : projects.map((p) => p.id);
		const problems = draftProblems(next, CATEGORIES.map((c) => c.id), taken);
		setWrong(new Set(problems.map((p) => p.field)));
		await run(async () => {
			if (problems.length) throw new Problems(problems.map((p) => problemLine(d, p)));
			const saved = await saveDraft(next);
			setDraft(saved);
			if (!fixedId) router.push(href(studioPath(next.id, 'listing')));
			return s.draftSaved;
		});
	}

	const text = (field: DraftField & keyof Draft, required: boolean, props: { placeholder?: string; maxLength?: number; type?: string } = {}) => (
		<label>
			{f[field]} <Requirement required={required} />
			<input
				name={field}
				value={draft[field] as string}
				aria-invalid={invalid(field)}
				onChange={(e) => set(field, e.target.value)}
				{...props}
			/>
		</label>
	);

	return (
		<div className="admin-columns draft">
			<form onSubmit={submit} noValidate>
				<fieldset className="kind">
					<legend>{f.kind}</legend>
					{[false, true].map((port) => (
						<label key={String(port)} className="check">
							<input type="radio" name="kind" checked={draft.port === port} disabled={fixedId} onChange={() => set('port', port)} />
							{port ? d.tabs.ports : d.tabs.plugins}
						</label>
					))}
				</fieldset>
				<div className="field-pair">
					<label>
						{f.id} <Requirement required />
						<input
							name="id"
							value={draft.id}
							readOnly={fixedId}
							aria-invalid={invalid('id')}
							placeholder="teacup-transit"
							maxLength={64}
							onChange={(e) => set('id', e.target.value.trim())}
						/>
					</label>
					{text('name', true, { placeholder: 'Teacup Transit', maxLength: NAME_MAX })}
				</div>
				<label>
					{f.category} <Requirement required />
					<select className="field" name="category" value={draft.category} aria-invalid={invalid('category')} onChange={(e) => set('category', e.target.value)}>
						<option value="">{s.chooseCategory}</option>
						{CATEGORIES.map((c) => (
							<option key={c.id} value={c.id}>
								{c.name[locale]}
							</option>
						))}
					</select>
				</label>
				<label>
					{f.summary} <Requirement required />
					<small className="count">
						{[...draft.summary].length}/{SUMMARY_MAX}
					</small>
					<textarea name="summary" rows={2} maxLength={SUMMARY_MAX} value={draft.summary} aria-invalid={invalid('summary')} onChange={(e) => set('summary', e.target.value)} />
				</label>
				<label>
					{f.tags} <Requirement required={false} />
					<input name="tags" value={tags} aria-invalid={invalid('tags')} placeholder={fill(s.tagsPlaceholder, { n: TAGS_MAX })} onChange={(e) => setTags(e.target.value)} />
				</label>
				<div className="field-pair">
					{text('source', false, { type: 'url', placeholder: 'https://github.com/owner/repository' })}
					{text('homepage', false, { type: 'url', placeholder: 'https://' })}
				</div>
				<div className="field-pair">
					{text('issues', false, { type: 'url', placeholder: 'https://' })}
					{text('license', false, { placeholder: 'MIT' })}
				</div>
				{text('calcite', true, { placeholder: '0.1.0' })}
				{draft.port && (
					<>
						<div className="field-pair">
							{text('upstream', true, { placeholder: 'Teacup Transit' })}
							{text('projectPage', true, { type: 'url', placeholder: 'https://modrinth.com/mod/...' })}
						</div>
						<div className="field-pair">
							<label>
								{s.authors} <Requirement required={false} />
								<input name="authors" value={authors} onChange={(e) => setAuthors(e.target.value)} />
							</label>
							{text('permission', true, { placeholder: 'MIT' })}
						</div>
					</>
				)}
				<label>
					{f.commands} <Requirement required={false} />
					<textarea name="commands" rows={3} value={commands} aria-invalid={invalid('commands')} placeholder={'/home set <name>\n/home <name>'} onChange={(e) => setCommands(e.target.value)} />
				</label>
				{text('trailer', false, { type: 'url', placeholder: 'https://' })}
				<label>
					{s.description} <Requirement required={false} />
					<textarea name="description" className="long" value={draft.description} onChange={(e) => set('description', e.target.value)} />
				</label>
				<div className="form-actions">
					<button className="action">
						{fixedId ? s.saveDraft : s.createDraft} <Icon name="arrow" />
					</button>
					{!fixedId && (
						<Link className="link" href={href(STUDIO)}>
							{d.admin.cancel}
						</Link>
					)}
				</div>
			</form>
			<div>{draft.revision > 0 && <TableOut draft={draft} />}</div>
		</div>
	);
}
