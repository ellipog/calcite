'use client';

// The featured shelves of both store tabs, edited in place and saved together. The limits are
// checked here first; the server checks them again and its refusal shows as it gives it.

import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { LOCALES, LOCALE_LABELS, type Locale } from '@/lib/i18n/config';
import { fill } from '@/lib/i18n/store-en';
import { featured as loadFeatured, move, problemLines, saveFeatured, SHELF_ID_BYTES, SHELF_ITEMS_MAX, SHELF_TITLE_MAX, SHELVES_MAX, shelfProblems } from '@/lib/store/admin';
import type { Shelf } from '@/lib/store/listing';
import { useStore } from '../context';
import { Icon } from '../icons';
import { Problems, Requirement, useAdmin } from './shell';

type Row = { key: number; shelf: Shelf };

const TABS = ['plugins', 'ports'] as const;

function ShelfEditor({ shelf, onChange, onRemove }: { shelf: Shelf; onChange: (s: Shelf) => void; onRemove: () => void }) {
	const { d } = useStore();
	const a = d.admin;
	const [item, setItem] = useState('');
	const add = () => {
		const id = item.trim();
		if (!id) return;
		onChange({ ...shelf, items: [...shelf.items, id] });
		setItem('');
	};
	const enter = (e: KeyboardEvent<HTMLInputElement>) => {
		if (e.key !== 'Enter') return;
		e.preventDefault();
		add();
	};
	const title = (l: Locale, v: string) => onChange({ ...shelf, title: { ...shelf.title, [l]: v } });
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
			<div className="titles">
				{LOCALES.map((l) => (
					<label key={l}>
						{LOCALE_LABELS[l].native} <Requirement required />
						<input lang={l} value={shelf.title[l] ?? ''} required maxLength={SHELF_TITLE_MAX} onChange={(e) => title(l, e.target.value)} />
					</label>
				))}
			</div>
			<h3>
				{a.items} <small>{fill('{n}/{max}', { n: shelf.items.length, max: SHELF_ITEMS_MAX })}</small>
			</h3>
			{shelf.items.length > 0 && (
				<ol className="shelf-items">
					{shelf.items.map((id, i) => (
						<li key={`${i}/${id}`}>
							<small>{shelf.ranked ? i + 1 : ''}</small>
							<code>{id}</code>
							<button type="button" className="btn up" disabled={i === 0} aria-label={fill(a.up, { id })} title={fill(a.up, { id })} onClick={() => onChange({ ...shelf, items: move(shelf.items, i, -1) })}>
								<Icon name="down" size={14} />
							</button>
							<button
								type="button"
								className="btn"
								disabled={i === shelf.items.length - 1}
								aria-label={fill(a.down, { id })}
								title={fill(a.down, { id })}
								onClick={() => onChange({ ...shelf, items: move(shelf.items, i, 1) })}
							>
								<Icon name="down" size={14} />
							</button>
							<button
								type="button"
								className="btn"
								aria-label={fill(a.remove, { id })}
								title={fill(a.remove, { id })}
								onClick={() => onChange({ ...shelf, items: shelf.items.filter((_, n) => n !== i) })}
							>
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
		</fieldset>
	);
}

export function Featured() {
	const { d } = useStore();
	const { token, run, version, fail } = useAdmin();
	const [rows, setRows] = useState<Row[] | null>(null);
	const next = useRef(0);
	const a = d.admin;

	useEffect(() => {
		let live = true;
		loadFeatured().then(
			(shelves) => live && setRows(shelves.map((shelf) => ({ key: next.current++, shelf }))),
			(e: unknown) => live && fail(e),
		);
		return () => {
			live = false;
		};
	}, [version, fail]);

	if (!rows) return null;
	const update = (key: number, shelf: Shelf | null) =>
		setRows(rows.flatMap((r) => (r.key !== key ? [r] : shelf ? [{ key, shelf }] : [])));
	const addShelf = (tab: Shelf['tab']) =>
		setRows([...rows, { key: next.current++, shelf: { id: '', tab, title: { en: '', zh: '', ja: '', es: '', pt: '' }, items: [], ranked: false } }]);

	const save = () =>
		run(async () => {
			const shelves = rows.map((r) => r.shelf);
			const problems = shelfProblems(shelves);
			if (problems.length) throw new Problems(problemLines(d, shelves, problems));
			await saveFeatured(token, shelves);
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
			<div className="form-actions">
				<button className="action">{a.save}</button>
			</div>
		</form>
	);
}
