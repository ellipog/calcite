'use client';

// The featured shelves and the event, edited in place and saved together. Plugins and mod ports
// share a shelf. The limits are checked here first; the server checks them again, and what it
// refuses about one shelf shows beside that shelf.

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { INTL_LOCALE } from '@/lib/i18n/config';
import { ApiError, eventFaults, featured as loadFeatured, listed, placeOf, saveFeatured, SHELF_TITLE_MAX, SHELVES_MAX, shelfFaults, type Faults, type Pickable } from '@/lib/store/admin';
import { DIRECTORY_LOCALES, type FeaturedTitle, type Shelf, type StoreEvent } from '@/lib/store/listing';
import { useStore } from '../context';
import { Icon } from '../icons';
import { LeaveGuard } from '../leave-guard';
import { Prompt } from '../studio/parts';
import { Picker, Sortable } from './picker';
import { Requirement, useAdmin } from './shell';

type Row = { key: string; shelf: Shelf };
/** What's wrong, by the shelf's key, or `EVENT`. */
type Wrong = Record<string, Faults>;

const EVENT = 'event';
const PLACEMENTS = ['feature', 'strip'] as const;

function Fault({ id, children }: { id: string; children?: string }) {
	return (
		<p className="fault" id={id} role="alert">
			{children}
		</p>
	);
}

/** The one title, and its translations in a part that starts closed. */
function TitleFields({ title, wrong, onChange, children }: { title: FeaturedTitle; wrong?: string; onChange: (t: FeaturedTitle) => void; children?: ReactNode }) {
	const { d, locale } = useStore();
	const id = useId();
	const languages = new Intl.DisplayNames([INTL_LOCALE[locale]], { type: 'language' });
	return (
		<>
			<div className="shelf-head">
				<label>
					{d.admin.shelfTitle}
					<input value={title.en} maxLength={SHELF_TITLE_MAX} aria-invalid={wrong ? true : undefined} aria-describedby={wrong ? id : undefined} onChange={(e) => onChange({ ...title, en: e.target.value })} />
				</label>
				{children}
			</div>
			{wrong && <Fault id={id}>{wrong}</Fault>}
			<details>
				<summary>
					{d.studio.translations} <Icon name="down" size={12} />
				</summary>
				<div className="titles">
					{DIRECTORY_LOCALES.slice(1).map((l) => (
						<label key={l}>
							{languages.of(l)}
							<input lang={l} value={title[l] ?? ''} maxLength={SHELF_TITLE_MAX} placeholder={title.en} onChange={(e) => onChange({ ...title, [l]: e.target.value })} />
						</label>
					))}
				</div>
			</details>
		</>
	);
}

function ShelfEditor({ shelf, all, wrong, handle, onChange, onRemove }: { shelf: Shelf; all: Pickable[]; wrong?: Faults; handle: ReactNode; onChange: (s: Shelf) => void; onRemove: () => void }) {
	const { d } = useStore();
	const a = d.admin;
	const id = useId();
	return (
		<fieldset className="shelf" aria-label={shelf.title.en || undefined}>
			{wrong?.whole && <Fault id={`${id}-whole`}>{wrong.whole}</Fault>}
			<TitleFields title={shelf.title} wrong={wrong?.title} onChange={(title) => onChange({ ...shelf, title })}>
				<label className="check">
					<input type="checkbox" checked={shelf.ranked} onChange={(e) => onChange({ ...shelf, ranked: e.target.checked })} /> {a.ranked}
				</label>
				<button type="button" className="link" onClick={onRemove}>
					{a.removeShelf}
				</button>
				{handle}
			</TitleFields>
			<Picker items={shelf.items} ranked={shelf.ranked} all={all} invalid={!!wrong?.items} onChange={(items) => onChange({ ...shelf, items })} />
			{wrong?.items && <Fault id={`${id}-items`}>{wrong.items}</Fault>}
		</fieldset>
	);
}

function EventEditor({ event, all, wrong, onChange, onRemove }: { event: StoreEvent; all: Pickable[]; wrong?: Faults; onChange: (e: StoreEvent) => void; onRemove: () => void }) {
	const { d } = useStore();
	const a = d.admin;
	const id = useId();
	return (
		<fieldset className="shelf" aria-label={event.title.en || a.event}>
			{wrong?.whole && <Fault id={`${id}-whole`}>{wrong.whole}</Fault>}
			<TitleFields title={event.title} wrong={wrong?.title} onChange={(title) => onChange({ ...event, title })}>
				<button type="button" className="link" onClick={onRemove}>
					{a.removeEvent}
				</button>
			</TitleFields>
			<div className="titles">
				<label>
					{a.starts}
					<input type="date" value={event.starts} aria-invalid={wrong?.dates ? true : undefined} aria-describedby={wrong?.dates ? `${id}-dates` : undefined} onChange={(e) => onChange({ ...event, starts: e.target.value })} />
				</label>
				<label>
					{a.ends}
					<input type="date" min={event.starts || undefined} value={event.ends} aria-invalid={wrong?.dates ? true : undefined} aria-describedby={wrong?.dates ? `${id}-dates` : undefined} onChange={(e) => onChange({ ...event, ends: e.target.value })} />
				</label>
			</div>
			{wrong?.dates && <Fault id={`${id}-dates`}>{wrong.dates}</Fault>}
			<div className="titles">
				<label>
					{a.placement}
					<select value={event.placement} onChange={(e) => onChange({ ...event, placement: e.target.value as StoreEvent['placement'] })}>
						{PLACEMENTS.map((p) => (
							<option key={p} value={p}>
								{a.placements[p]}
							</option>
						))}
					</select>
				</label>
				<label>
					{a.art} <Requirement required={false} />
					<input type="url" value={event.art ?? ''} placeholder="https://" autoComplete="off" spellCheck={false} aria-invalid={wrong?.art ? true : undefined} aria-describedby={wrong?.art ? `${id}-art` : undefined} onChange={(e) => onChange({ ...event, art: e.target.value.trim() || null })} />
				</label>
			</div>
			{wrong?.art && <Fault id={`${id}-art`}>{wrong.art}</Fault>}
			<Picker items={event.entries} ranked={false} all={all} invalid={!!wrong?.items} onChange={(entries) => onChange({ ...event, entries })} />
			{wrong?.items && <Fault id={`${id}-items`}>{wrong.items}</Fault>}
		</fieldset>
	);
}

/** What would be saved, to tell whether anything has changed. */
const saves = (rows: Row[], event: StoreEvent | null) => JSON.stringify([rows.map((r) => r.shelf), event]);

export function Featured() {
	const { d, locale } = useStore();
	const { token, run, version, fail, busy } = useAdmin();
	const [rows, setRows] = useState<Row[] | null>(null);
	const [event, setEvent] = useState<StoreEvent | null>(null);
	const [all, setAll] = useState<Pickable[]>([]);
	const [saved, setSaved] = useState('');
	const [wrong, setWrong] = useState<Wrong>({});
	// The refresh this shows, and the last one turned down to keep what isn't saved.
	const [shown, setShown] = useState(version);
	const [loaded, setLoaded] = useState<number | null>(null);
	const [kept, setKept] = useState(version);
	const now = rows && saves(rows, event);
	const dirty = now !== null && now !== saved;
	const asking = dirty && version !== shown && version !== kept;
	if (!dirty && version !== shown && version !== kept) setShown(version);
	const setAt = useRef<number | null>(null);
	const next = useRef(0);
	const form = useRef<HTMLFormElement>(null);
	const a = d.admin;

	useEffect(() => {
		let live = true;
		Promise.all([loadFeatured(), listed(d, locale)]).then(
			([set, found]) => {
				if (!live) return;
				const read = set.shelves.map((shelf) => ({ key: `s${next.current++}`, shelf }));
				setAt.current = set.set_at;
				setRows(read);
				setEvent(set.event);
				setSaved(saves(read, set.event));
				setAll(found);
				setWrong({});
				setLoaded(shown);
			},
			(e: unknown) => {
				if (!live) return;
				setLoaded(shown);
				fail(e);
			},
		);
		return () => {
			live = false;
		};
	}, [shown, fail, d, locale]);

	// The first thing that's wrong comes into view.
	useEffect(() => {
		if (!Object.keys(wrong).length) return;
		const field = form.current?.querySelector<HTMLElement>('[aria-invalid=true]');
		if (field) field.focus();
		else form.current?.querySelector('.fault')?.scrollIntoView({ block: 'center' });
	}, [wrong]);

	if (!rows || now === null) return null;
	const right = (key: string) => setWrong((w) => Object.fromEntries(Object.entries(w).filter(([k]) => k !== key)));
	const update = (key: string, shelf: Shelf | null) => {
		setRows((all) => all && all.flatMap((r) => (r.key !== key ? [r] : shelf ? [{ key, shelf }] : [])));
		right(key);
	};
	const updateEvent = (e: StoreEvent | null) => {
		setEvent(e);
		right(EVENT);
	};

	const save = () => {
		const found: [string, Faults | null][] = [...rows.map((r): [string, Faults | null] => [r.key, shelfFaults(d, r.shelf)]), [EVENT, event && eventFaults(d, event)]];
		const faults = found.filter((f): f is [string, Faults] => f[1] !== null);
		if (faults.length) {
			setWrong(Object.fromEntries(faults));
			return;
		}
		return run(async () => {
			try {
				setAt.current = await saveFeatured(token, { shelves: rows.map((r) => r.shelf), event, set_at: setAt.current });
			} catch (e) {
				const place = e instanceof ApiError ? placeOf(e.field) : null;
				const key = place === EVENT ? EVENT : place !== null ? rows[place]?.key : undefined;
				if (!key) throw e;
				setWrong({ [key]: { whole: (e as ApiError).message } });
				return;
			}
			setSaved(now);
			return a.saved;
		});
	};

	return (
		<form
			className="featured-form"
			ref={form}
			// What's edited while a refresh loads would be lost.
			inert={loaded !== shown}
			noValidate
			onSubmit={(e) => {
				e.preventDefault();
				void save();
			}}
		>
			<section>
				<div className="section-head">
					<h2>{a.shelves}</h2>
					<button type="button" className="btn" disabled={rows.length >= SHELVES_MAX} onClick={() => setRows([...rows, { key: `s${next.current++}`, shelf: { title: { en: '' }, items: [], ranked: false } }])}>
						{a.addShelf}
					</button>
				</div>
				{rows.length === 0 && <small>{a.noShelves}</small>}
				<Sortable list={rows} keyOf={(r) => r.key} nameOf={(r, i) => r.shelf.title.en || `${i + 1}`} className="shelf-list" onChange={setRows}>
					{(r, handle) => <ShelfEditor shelf={r.shelf} all={all} wrong={wrong[r.key]} handle={handle} onChange={(s) => update(r.key, s)} onRemove={() => update(r.key, null)} />}
				</Sortable>
			</section>
			<section>
				<div className="section-head">
					<h2>{a.event}</h2>
					{!event && (
						<button type="button" className="btn" onClick={() => updateEvent({ title: { en: '' }, starts: '', ends: '', art: null, entries: [], placement: 'feature' })}>
							{a.addEvent}
						</button>
					)}
				</div>
				{event && <EventEditor event={event} all={all} wrong={wrong[EVENT]} onChange={updateEvent} onRemove={() => updateEvent(null)} />}
			</section>
			<div className="form-actions">
				<button className="action" disabled={busy || !dirty}>
					{a.save}
				</button>
				<span role="status">{dirty ? d.studio.unsaved : ''}</span>
			</div>
			<LeaveGuard dirty={dirty} />
			{asking && <Prompt title={d.studio.discardPrompt} keep={d.studio.keepEditing} act={d.studio.discard} onKeep={() => setKept(version)} onAct={() => setShown(version)} />}
		</form>
	);
}
