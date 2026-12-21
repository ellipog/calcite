'use client';

// The featured shelves of both store tabs and the event beside them, edited in place and saved
// together. The limits are checked here first; the server checks them again and its refusal shows
// as it gives it.

import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { LOCALES, LOCALE_LABELS } from '@/lib/i18n/config';
import { fill } from '@/lib/i18n/store-en';
import { eventLines, eventProblems, featured as loadFeatured, move, problemLines, saveFeatured, SHELF_ID_BYTES, SHELF_ITEMS_MAX, SHELF_TITLE_MAX, SHELVES_MAX, shelfProblems } from '@/lib/store/admin';
import { optionalTitle, type Shelf, type StoreEvent } from '@/lib/store/listing';
import { useStore } from '../context';
import { Icon } from '../icons';
import { Problems, Requirement, useAdmin } from './shell';

type Row = { key: number; shelf: Shelf };
type Titles = Shelf['title'];

const TABS = ['plugins', 'ports'] as const;
const PLACEMENTS = ['feature', 'strip'] as const;
const untitled = (): Titles => ({ en: '', zh: '', ja: '', es: '', pt: '' });

function TitleFields({ title, onChange }: { title: Titles; onChange: (t: Titles) => void }) {
	return (
		<div className="titles">
			{LOCALES.map((l) => (
				<label key={l}>
					{LOCALE_LABELS[l].native} <Requirement required={!optionalTitle(l)} />
					<input
						lang={l}
						value={title[l] ?? ''}
						required={!optionalTitle(l)}
						maxLength={SHELF_TITLE_MAX}
						onChange={(e) => onChange({ ...title, [l]: optionalTitle(l) && !e.target.value ? undefined : e.target.value })}
					/>
				</label>
			))}
		</div>
	);
}

function Items({ items, ranked, onChange }: { items: string[]; ranked: boolean; onChange: (items: string[]) => void }) {
	const { d } = useStore();
	const a = d.admin;
	const [item, setItem] = useState('');
	const add = () => {
		const id = item.trim();
		if (!id) return;
		onChange([...items, id]);
		setItem('');
	};
	const enter = (e: KeyboardEvent<HTMLInputElement>) => {
		if (e.key !== 'Enter') return;
		e.preventDefault();
		add();
	};
	return (
		<>
			<h3>
				{a.items} <small>{fill('{n}/{max}', { n: items.length, max: SHELF_ITEMS_MAX })}</small>
			</h3>
			{items.length > 0 && (
				<ol className="shelf-items">
					{items.map((id, i) => (
						<li key={`${i}/${id}`}>
							<small>{ranked ? i + 1 : ''}</small>
							<code>{id}</code>
							<button type="button" className="btn up" disabled={i === 0} aria-label={fill(a.up, { id })} title={fill(a.up, { id })} onClick={() => onChange(move(items, i, -1))}>
								<Icon name="down" size={14} />
							</button>
							<button
								type="button"
								className="btn"
								disabled={i === items.length - 1}
								aria-label={fill(a.down, { id })}
								title={fill(a.down, { id })}
								onClick={() => onChange(move(items, i, 1))}
							>
								<Icon name="down" size={14} />
							</button>
							<button type="button" className="btn" aria-label={fill(a.remove, { id })} title={fill(a.remove, { id })} onClick={() => onChange(items.filter((_, n) => n !== i))}>
								<Icon name="close" size={14} />
							</button>
						</li>
					))}
				</ol>
			)}
			<div className="add-item">
				<input aria-label={a.items} value={item} placeholder={a.itemPlaceholder} autoComplete="off" spellCheck={false} onChange={(e) => setItem(e.target.value)} onKeyDown={enter} />
				<button type="button" className="btn" onClick={add}>
					{a.add}
				</button>
			</div>
		</>
	);
}

function ShelfEditor({ shelf, onChange, onRemove }: { shelf: Shelf; onChange: (s: Shelf) => void; onRemove: () => void }) {
	const { d } = useStore();
	const a = d.admin;
	return (
		<fieldset className="shelf">
			<div className="shelf-head">
				<label>
					{a.shelfId} <Requirement required />
					<input
						value={shelf.id}
						required
						maxLength={SHELF_ID_BYTES}
						pattern="[a-z][a-z0-9\-]*"
						placeholder="plugins-top"
						autoComplete="off"
						spellCheck={false}
						onChange={(e) => onChange({ ...shelf, id: e.target.value })}
					/>
				</label>
				<label className="check">
					<input type="checkbox" checked={shelf.ranked} onChange={(e) => onChange({ ...shelf, ranked: e.target.checked })} /> {a.ranked}
				</label>
				<button type="button" className="link" onClick={onRemove}>
					{a.removeShelf}
				</button>
			</div>
			<TitleFields title={shelf.title} onChange={(title) => onChange({ ...shelf, title })} />
			<Items items={shelf.items} ranked={shelf.ranked} onChange={(items) => onChange({ ...shelf, items })} />
		</fieldset>
	);
}

function EventEditor({ event, onChange, onRemove }: { event: StoreEvent; onChange: (e: StoreEvent) => void; onRemove: () => void }) {
	const { d } = useStore();
	const a = d.admin;
	return (
		<fieldset className="shelf">
			<div className="shelf-head">
				<label>
					{d.tabs.label}
					<select value={event.tab} onChange={(e) => onChange({ ...event, tab: e.target.value as StoreEvent['tab'] })}>
						{TABS.map((t) => (
							<option key={t} value={t}>
								{d.tabs[t]}
							</option>
						))}
					</select>
				</label>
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
				<button type="button" className="link" onClick={onRemove}>
					{a.removeEvent}
				</button>
			</div>
			<div className="titles">
				<label>
					{a.starts} <Requirement required />
					<input type="date" required value={event.starts} onChange={(e) => onChange({ ...event, starts: e.target.value })} />
				</label>
				<label>
					{a.ends} <Requirement required />
					<input type="date" required min={event.starts || undefined} value={event.ends} onChange={(e) => onChange({ ...event, ends: e.target.value })} />
				</label>
			</div>
			<label>
				{a.art} <Requirement required={false} />
				<input type="url" value={event.art ?? ''} placeholder="https://" autoComplete="off" spellCheck={false} onChange={(e) => onChange({ ...event, art: e.target.value.trim() || null })} />
			</label>
			<TitleFields title={event.title} onChange={(title) => onChange({ ...event, title })} />
			<Items items={event.entries} ranked={false} onChange={(entries) => onChange({ ...event, entries })} />
		</fieldset>
	);
}

export function Featured() {
	const { d } = useStore();
	const { token, run, version, fail } = useAdmin();
	const [rows, setRows] = useState<Row[] | null>(null);
	const [event, setEvent] = useState<StoreEvent | null>(null);
	const next = useRef(0);
	const a = d.admin;

	useEffect(() => {
		let live = true;
		loadFeatured().then(
			(set) => {
				if (!live) return;
				setRows(set.shelves.map((shelf) => ({ key: next.current++, shelf })));
				setEvent(set.event);
			},
			(e: unknown) => live && fail(e),
		);
		return () => {
			live = false;
		};
	}, [version, fail]);

	if (!rows) return null;
	const update = (key: number, shelf: Shelf | null) =>
		setRows(rows.flatMap((r) => (r.key !== key ? [r] : shelf ? [{ key, shelf }] : [])));
	const addShelf = (tab: Shelf['tab']) => setRows([...rows, { key: next.current++, shelf: { id: '', tab, title: untitled(), items: [], ranked: false } }]);

	const save = () =>
		run(async () => {
			const shelves = rows.map((r) => r.shelf);
			const problems = shelfProblems(shelves);
			const lines = [...problemLines(d, shelves, problems), ...(event ? eventLines(d, eventProblems(event)) : [])];
			if (lines.length) throw new Problems(lines);
			await saveFeatured(token, shelves, event);
			return a.shelvesSaved;
		});

	return (
		<form
			className="featured-form"
			onSubmit={(e) => {
				e.preventDefault();
				void save();
			}}
		>
			<div className="admin-columns">
				{TABS.map((tab) => {
					const own = rows.filter((r) => r.shelf.tab === tab);
					return (
						<section key={tab}>
							<div className="section-head">
								<h2>{d.tabs[tab]}</h2>
								<button type="button" className="btn" disabled={rows.length >= SHELVES_MAX} onClick={() => addShelf(tab)}>
									{a.addShelf}
								</button>
							</div>
							{own.length === 0 && <small>{a.noShelves}</small>}
							{own.map((r) => (
								<ShelfEditor key={r.key} shelf={r.shelf} onChange={(s) => update(r.key, s)} onRemove={() => update(r.key, null)} />
							))}
						</section>
					);
				})}
			</div>
			<section>
				<div className="section-head">
					<h2>{a.event}</h2>
					{!event && (
						<button
							type="button"
							className="btn"
							onClick={() => setEvent({ tab: 'plugins', title: untitled(), starts: '', ends: '', art: null, entries: [], placement: 'feature' })}
						>
							{a.addEvent}
						</button>
					)}
				</div>
				{event && <EventEditor event={event} onChange={setEvent} onRemove={() => setEvent(null)} />}
			</section>
			<div className="form-actions">
				<button className="action">{a.save}</button>
			</div>
		</form>
	);
}
