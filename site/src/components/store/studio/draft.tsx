'use client';

// A draft listing: plugin.toml's [directory] table as a form, kept in the directory, and the table
// it makes to paste into plugin.toml. The directory reads a listing only from an uploaded bundle.

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { INTL_LOCALE, LOCALES, type Locale } from '@/lib/i18n/config';
import { fill, type StoreDict } from '@/lib/i18n/store-en';
import { STUDIO, studioPath } from '@/lib/store/config';
import { CATEGORIES, DESCRIPTION_MAX, SUMMARY_MAX, TAGS_MAX, TRANSLATED_NAME_MAX, translationsOf } from '@/lib/store/listing';
import {
	canUndo,
	currentOf,
	DESCRIPTION_FILE,
	TRANSLATIONS_FILE,
	directoryToml,
	draftProblems,
	editsOf,
	emptyDraft,
	isDirty,
	linesOf,
	listOf,

	NAME_MAX,
	refusedField,
	revertEdits,
	undoEdit,
	withEdit,
	type Draft,
	type DraftField,
	type DraftProblem,
	type Edits,
} from '@/lib/store/studio';
import { Problems, Requirement } from '../admin/shell';
import { useStore } from '../context';
import { WorkHead } from '../workspace';
import { because, useStudio } from './shell';

/** `language` names the one a wrong translation is in. */
export function problemLine(d: StoreDict, p: DraftProblem, language?: string): string {
	const s = d.studio;
	const field = s.fields[p.field];
	return fill(s.problems[p.kind], { field: language ? `${field} (${language})` : field, n: p.max ?? 0 });
}

const wrongKey = (field: DraftField, translation?: Locale) => (translation ? `${translation}.${field}` : field);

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
	const translations = translationsOf(draft.translations);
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
						{fill(s.downloadFile, { file: DESCRIPTION_FILE })}
					</a>
				</div>
			)}
			{Object.keys(translations).length > 0 && (
				<div className="form-actions">
					<a className="btn" download="translations.json" href={`data:application/json;charset=utf-8,${encodeURIComponent(JSON.stringify(translations))}`}>
						{fill(s.downloadFile, { file: TRANSLATIONS_FILE })}
					</a>
				</div>
			)}
		</section>
	);
}

/** Asks before leaving a form with unsaved changes. */
function LossPrompt({ onKeep, onDiscard }: { onKeep: () => void; onDiscard: () => void }) {
	const { d } = useStore();
	const s = d.studio;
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
			<h3 id="loss-prompt">{s.discardPrompt}</h3>
			<div className="row-actions">
				<button type="button" className="btn" onClick={() => ref.current?.close()}>
					{s.keepEditing}
				</button>
				<button type="button" className="action" onClick={onDiscard}>
					{s.discard}
				</button>
			</div>
		</dialog>,
		document.querySelector<HTMLElement>('.store') ?? document.body,
	);
}

/** While `dirty`, a click on a link to another page here calls `ask` with it instead, and leaving the site asks the browser's own question. */
function useLeaveGuard(dirty: boolean, ask: (to: string) => void) {
	useEffect(() => {
		if (!dirty) return;
		const click = (e: MouseEvent) => {
			if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
			const a = e.target instanceof Element ? e.target.closest('a[href]') : null;
			if (!(a instanceof HTMLAnchorElement) || a.target || a.hasAttribute('download')) return;
			const to = new URL(a.href);
			if (to.origin !== location.origin || (to.pathname === location.pathname && to.search === location.search)) return;
			e.preventDefault();
			e.stopPropagation();
			ask(to.pathname + to.search + to.hash);
		};
		const unload = (e: BeforeUnloadEvent) => e.preventDefault();
		addEventListener('click', click, true);
		addEventListener('beforeunload', unload);
		return () => {
			removeEventListener('click', click, true);
			removeEventListener('beforeunload', unload);
		};
	}, [dirty, ask]);
}

/** `maintainers` is null until it's typed in or kept, and shows the publisher's name. */
type DraftEdit = { draft: Draft; tags: string; authors: string; maintainers: string | null; commands: string };
const editOf = (draft: Draft): DraftEdit => ({
	draft,
	tags: draft.tags.join(', '),
	authors: draft.authors.join(', '),
	maintainers: draft.maintainers.join(', ') || null,
	commands: draft.commands.join('\n'),
});

export function DraftForm({ initial, fixedId = false }: { initial?: Draft; fixedId?: boolean }) {
	const { d, href, locale } = useStore();
	const s = d.studio;
	const f = s.fields;
	const router = useRouter();
	const { projects, saveDraft, run, publisher } = useStudio();
	const [edits, setEdits] = useState<Edits<DraftEdit>>(() => editsOf(editOf(initial ?? emptyDraft())));
	const { draft, tags, authors, maintainers, commands } = currentOf(edits);
	/** The draft with its lists as they're typed. */
	const typed = {
		...draft,
		tags: listOf(tags.toLowerCase()),
		authors: listOf(authors),
		maintainers: draft.port ? listOf(maintainers ?? publisher) : draft.maintainers,
		commands: linesOf(commands),
	};
	const dirty = isDirty(edits);
	const [leaving, setLeaving] = useState<string | null>(null);
	useLeaveGuard(dirty, setLeaving);
	const [wrong, setWrong] = useState<Set<string>>(new Set());
	const [language, setLanguage] = useState<Locale>(locale);
	const translations = useRef<HTMLDetailsElement>(null);
	const change = (field: string, next: (x: DraftEdit) => DraftEdit) => setEdits((e) => withEdit(e, field, next(currentOf(e))));
	const set = <K extends keyof Draft>(key: K, value: Draft[K]) => change(key, (x) => ({ ...x, draft: { ...x.draft, [key]: value } }));
	const setTags = (tags: string) => change('tags', (x) => ({ ...x, tags }));
	const setAuthors = (authors: string) => change('authors', (x) => ({ ...x, authors }));
	const setMaintainers = (maintainers: string) => change('maintainers', (x) => ({ ...x, maintainers }));
	const setCommands = (commands: string) => change('commands', (x) => ({ ...x, commands }));
	const invalid = (field: DraftField, translation?: Locale) => (wrong.has(wrongKey(field, translation)) ? true : undefined);
	const setTranslation = (field: 'name' | 'summary' | 'description', value: string) => {
		change(`translations.${language}.${field}`, (x) => ({
			...x,
			draft: { ...x.draft, translations: { ...x.draft.translations, [language]: { ...x.draft.translations[language], [field]: value } } },
		}));
	};
	const languages = new Intl.DisplayNames([INTL_LOCALE[locale]], { type: 'language' });

	/** Marks the fields that are wrong, showing the first translation among them: only one
	 *  language's are on screen, and none while the section is closed. */
	function mark(fields: { field: DraftField; locale?: Locale }[]) {
		setWrong(new Set(fields.map((p) => wrongKey(p.field, p.locale))));
		const translated = fields.find((p) => p.locale)?.locale;
		if (translated) {
			setLanguage(translated);
			if (translations.current) translations.current.open = true;
		}
	}

	async function submit(e: FormEvent) {
		e.preventDefault();
		const next = { ...typed };
		// what was typed for a port before switching to a plugin, no longer shown
		if (!fixedId && !next.port) Object.assign(next, { upstream: '', projectPage: '', authors: [], maintainers: [], permission: '' });
		const taken = fixedId ? [] : projects.map((p) => p.id);
		const problems = draftProblems(next, CATEGORIES.map((c) => c.id), taken);
		mark(problems);
		await run(async () => {
			if (problems.length) throw new Problems(problems.map((p) => problemLine(d, p, p.locale && languages.of(p.locale))));
			const saved = await saveDraft(next).catch((refused: unknown) => {
				const at = refusedField(refused);
				if (!at) throw refused;
				mark([at]);
				throw new Problems([because(problemLine(d, { ...at, kind: 'format' }, at.locale && languages.of(at.locale)), refused)]);
			});
			setEdits(editsOf(editOf(saved)));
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
		<>
			{!fixedId && <WorkHead title={s.newProject} back={[STUDIO, s.projects]} />}
			<div className="work-columns draft">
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
						<textarea name="summary" rows={2} maxLength={SUMMARY_MAX} value={draft.summary} aria-invalid={invalid('summary')} onChange={(e) => set('summary', e.target.value.replace(/\n/g, ' '))} />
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
									{f.authors} <Requirement required />
									<input name="authors" value={authors} aria-invalid={invalid('authors')} onChange={(e) => setAuthors(e.target.value)} />
								</label>
								<label>
									{f.maintainers} <Requirement required />
									<input name="maintainers" value={maintainers ?? publisher} aria-invalid={invalid('maintainers')} onChange={(e) => setMaintainers(e.target.value)} />
								</label>
							</div>
							{text('permission', true, { placeholder: 'MIT' })}
						</>
					)}
					<label>
						{f.commands} <Requirement required={false} />
						<textarea name="commands" rows={3} value={commands} aria-invalid={invalid('commands')} placeholder={'/home set <name>\n/home <name>'} onChange={(e) => setCommands(e.target.value)} />
					</label>
					{text('trailer', false, { type: 'url', placeholder: 'https://' })}
					<label>
						{s.description} <Requirement required={false} />
						<textarea name="description" className="long" value={draft.description} aria-invalid={invalid('description')} onChange={(e) => set('description', e.target.value)} />
					</label>
					<details ref={translations}>
						<summary>{s.translations}</summary>
						<select className="field" aria-label={s.translations} value={language} onChange={(e) => setLanguage(e.target.value as Locale)}>
							{LOCALES.map((code) => <option key={code} value={code}>{languages.of(code)}</option>)}
						</select>
						<label>
							{f.name} <Requirement required={false} />
							<input value={draft.translations[language]?.name ?? ''} maxLength={TRANSLATED_NAME_MAX} aria-invalid={invalid('name', language)} onChange={(e) => setTranslation('name', e.target.value)} />
						</label>
						<label>
							{f.summary} <Requirement required={false} />
							<textarea rows={2} value={draft.translations[language]?.summary ?? ''} maxLength={SUMMARY_MAX} aria-invalid={invalid('summary', language)} onChange={(e) => setTranslation('summary', e.target.value.replace(/\n/g, ' '))} />
						</label>
						<label>
							{s.description} <Requirement required={false} />
							<textarea className="long" value={draft.translations[language]?.description ?? ''} maxLength={DESCRIPTION_MAX} aria-invalid={invalid('description', language)} onChange={(e) => setTranslation('description', e.target.value)} />
						</label>
					</details>
					<div className="form-actions">
						<button className="action">
							{fixedId ? s.saveDraft : s.createDraft}
						</button>
						{fixedId && (
							<button type="button" className="btn" disabled={!dirty} onClick={() => setEdits(revertEdits)}>
								{s.revert}
							</button>
						)}
						{canUndo(edits) && (
							<button type="button" className="link" onClick={() => setEdits(undoEdit)}>
								{s.undo}
							</button>
						)}
						{!fixedId && (
							<Link className="link" href={href(STUDIO)}>
								{d.admin.cancel}
							</Link>
						)}
						<span role="status">{dirty ? s.unsaved : ''}</span>
					</div>
				</form>
				<div>{draft.revision > 0 && <TableOut draft={typed} />}</div>
				{leaving && (
					<LossPrompt
						onKeep={() => setLeaving(null)}
						onDiscard={() => {
							setLeaving(null);
							setEdits((e) => editsOf(currentOf(e)));
							router.push(leaving);
						}}
					/>
				)}
			</div>
		</>
	);
}
