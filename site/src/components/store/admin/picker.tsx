'use client';

// Picking listed plugins and mod ports, for a featured shelf or the event: a search over every
// listing by name, creator or ID, and what's picked, in an order the pointer or the keyboard sets.

import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { fill } from '@/lib/i18n/store-en';
import { findListed, moveTo, SHELF_ITEMS_MAX, type Pickable } from '@/lib/store/admin';
import { Crystal, Emblem } from '../art';
import { useStore } from '../context';
import { Icon } from '../icons';

/** How near the window's edge, in pixels, a drag scrolls the page, and how far each frame. */
const EDGE = 90;
const SCROLL = 12;

/** A list whose entries are dragged by their handle, or moved with the arrow keys while it has the
 *  focus. The order changes once, when the drag ends: until then the entry follows the pointer and
 *  a line shows where it goes. */
export function Sortable<T>({ list, keyOf, nameOf, className, onChange, children }: { list: T[]; keyOf: (x: T) => string; nameOf: (x: T, i: number) => string; className: string; onChange: (list: T[]) => void; children: (x: T, handle: ReactNode, i: number) => ReactNode }) {
	const { d } = useStore();
	const ref = useRef<HTMLOListElement>(null);
	const [drag, setDrag] = useState<{ from: number; to: number; by: number } | null>(null);
	const [said, setSaid] = useState('');
	const stop = useRef<(() => void) | null>(null);
	useEffect(() => () => stop.current?.(), []);
	// The list as it is when a drag ends, which may not be the one it began with.
	const latest = useRef({ list, onChange });
	useEffect(() => {
		latest.current = { list, onChange };
	});

	function start(e: PointerEvent<HTMLButtonElement>, from: number) {
		const ol = ref.current;
		if (!ol || !e.isPrimary || e.button !== 0 || list.length < 2 || stop.current) return;
		const handle = e.currentTarget;
		const rows = [...ol.children].map((li) => li.getBoundingClientRect());
		const top = window.scrollY;
		const y0 = e.clientY;
		let y = y0;
		let to = from;
		let frame = 0;
		const place = () => {
			const scrolled = window.scrollY - top;
			// Past the middle of another entry, it takes that one's place.
			to = rows.reduce((n, r, i) => (i !== from && y + scrolled > r.top + r.height / 2 ? n + 1 : n), 0);
			setDrag({ from, to, by: y - y0 + scrolled });
		};
		const tick = () => {
			const step = y < EDGE ? -SCROLL : y > window.innerHeight - EDGE ? SCROLL : 0;
			if (step) {
				window.scrollBy(0, step);
				place();
			}
			frame = requestAnimationFrame(tick);
		};
		const move = (m: globalThis.PointerEvent) => {
			if (m.pointerId !== e.pointerId) return;
			y = m.clientY;
			place();
		};
		const end = (dropped: boolean) => {
			cancelAnimationFrame(frame);
			handle.removeEventListener('pointermove', move);
			handle.removeEventListener('pointerup', up);
			handle.removeEventListener('pointercancel', cancel);
			handle.removeEventListener('lostpointercapture', cancel);
			window.removeEventListener('keydown', escape, true);
			stop.current = null;
			setDrag(null);
			const now = latest.current;
			const same = now.list.length === list.length && now.list.every((x, i) => keyOf(x) === keyOf(list[i]));
			if (dropped && to !== from && same) now.onChange(moveTo(now.list, from, to));
		};
		const up = () => end(true);
		const cancel = () => end(false);
		const escape = (k: globalThis.KeyboardEvent) => {
			if (k.key !== 'Escape') return;
			k.preventDefault();
			cancel();
		};
		handle.setPointerCapture(e.pointerId);
		handle.addEventListener('pointermove', move);
		handle.addEventListener('pointerup', up);
		handle.addEventListener('pointercancel', cancel);
		handle.addEventListener('lostpointercapture', cancel);
		window.addEventListener('keydown', escape, true);
		stop.current = cancel;
		frame = requestAnimationFrame(tick);
	}

	function key(e: KeyboardEvent<HTMLButtonElement>, from: number) {
		const to = e.key === 'ArrowUp' ? from - 1 : e.key === 'ArrowDown' ? from + 1 : e.key === 'Home' ? 0 : e.key === 'End' ? list.length - 1 : null;
		if (to === null || drag) return;
		e.preventDefault();
		if (to < 0 || to >= list.length || to === from) return;
		onChange(moveTo(list, from, to));
		setSaid(`${nameOf(list[from], from)}: ${to + 1}/${list.length}`);
	}

	return (
		<>
			<ol className={className} ref={ref} data-dragging={drag ? '' : undefined}>
				{list.map((x, i) => {
					const name = fill(d.admin.move, { name: nameOf(x, i) });
					const at = drag && i !== drag.from ? (i < drag.from ? i : i - 1) : null;
					const line = drag && at !== null && drag.to !== drag.from ? (at === drag.to ? 'before' : at === drag.to - 1 && drag.to === list.length - 1 ? 'after' : undefined) : undefined;
					return (
						<li key={keyOf(x)} data-line={line} data-held={drag?.from === i ? '' : undefined} style={drag?.from === i ? { transform: `translateY(${drag.by}px)` } : undefined}>
							{children(
								x,
								<button type="button" className="handle" aria-label={name} title={name} aria-keyshortcuts="ArrowUp ArrowDown" disabled={list.length < 2} onPointerDown={(e) => start(e, i)} onKeyDown={(e) => key(e, i)}>
									<Icon name="handle" size={18} />
								</button>,
								i,
							)}
						</li>
					);
				})}
			</ol>
			<span className="sr-only" role="status">
				{said}
			</span>
		</>
	);
}

function Named({ found, id }: { found: Pickable | undefined; id: string }) {
	const { d } = useStore();
	return (
		<>
			{found ? <Emblem listing={found.project.listing} /> : <Crystal icon seed={id} className="emblem" />}
			<span className="what">
				<b>
					{found?.project.name ?? id}
					{found?.project.tab === 'ports' && <span className="port-tag">{d.port.tag}</span>}
				</b>
				<small data-missing={found ? undefined : ''}>{found ? found.creator : d.admin.notListed}</small>
			</span>
		</>
	);
}

export function Picker({ items, ranked, all, invalid, onChange }: { items: string[]; ranked: boolean; all: Pickable[]; invalid?: boolean; onChange: (items: string[]) => void }) {
	const { d } = useStore();
	const a = d.admin;
	const id = useId();
	const input = useRef<HTMLInputElement>(null);
	const list = useRef<HTMLUListElement>(null);
	const [query, setQuery] = useState('');
	const [open, setOpen] = useState(false);
	const [active, setActive] = useState(-1);
	const full = items.length >= SHELF_ITEMS_MAX;
	const found = open ? findListed(all, query) : [];
	const by = new Map(all.map((p) => [p.project.id, p]));
	const show = open && !full && (found.length > 0 || query.trim() !== '');

	useEffect(() => {
		list.current?.children[active]?.scrollIntoView({ block: 'nearest' });
	}, [active]);
	// The whole list comes into view as it opens, clear of the save bar.
	useEffect(() => {
		if (show) list.current?.scrollIntoView({ block: 'nearest' });
	}, [show]);

	function close() {
		setOpen(false);
		setQuery('');
		setActive(-1);
	}
	function pick(p: Pickable | undefined) {
		if (!p || full || items.includes(p.project.id)) return;
		onChange([...items, p.project.id]);
		if (items.length + 1 >= SHELF_ITEMS_MAX) close();
	}
	function key(e: KeyboardEvent<HTMLInputElement>) {
		if (e.nativeEvent.isComposing) return;
		if (e.key === 'Enter') {
			e.preventDefault();
			if (!show || !found[active]) return;
			pick(found[active]);
			// What's typed next replaces the search.
			e.currentTarget.select();
		} else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
			e.preventDefault();
			if (!open) return setOpen(true);
			if (found.length) setActive((n) => (e.key === 'ArrowDown' ? (n + 1) % found.length : (Math.max(n, 0) - 1 + found.length) % found.length));
		} else if (e.key === 'Escape' && open) {
			e.preventDefault();
			close();
		}
	}
	return (
		<div className="picker">
			<div className="find" onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && close()}>
				<label htmlFor={`${id}-find`}>{a.find}</label>
				<small className="count">
					{items.length}/{SHELF_ITEMS_MAX}
				</small>
				<div className="find-box">
					<Icon name="search" size={16} />
					<input
						ref={input}
						id={`${id}-find`}
						role="combobox"
						aria-expanded={show}
						aria-controls={`${id}-found`}
						aria-autocomplete="list"
						aria-activedescendant={show && found[active] ? `${id}-${active}` : undefined}
						aria-invalid={invalid || undefined}
						value={query}
						placeholder={a.findPlaceholder}
						autoComplete="off"
						spellCheck={false}
						disabled={full}
						onFocus={() => setOpen(true)}
						onClick={() => setOpen(true)}
						onChange={(e) => {
							setQuery(e.target.value);
							setActive(e.target.value.trim() ? 0 : -1);
							setOpen(true);
						}}
						onKeyDown={key}
					/>
					{show && (
						<ul className="found" id={`${id}-found`} role="listbox" aria-label={a.find} ref={list} onMouseDown={(e) => e.preventDefault()}>
							{found.map((p, i) => {
								const picked = items.includes(p.project.id);
								return (
									<li key={p.project.id} id={`${id}-${i}`} role="option" aria-selected={i === active} aria-disabled={picked || undefined} onPointerMove={() => setActive(i)} onClick={() => pick(p)}>
										<Named found={p} id={p.project.id} />
										{picked && <small>{a.picked}</small>}
									</li>
								);
							})}
							{!found.length && (
								<li className="none" role="option" aria-selected={false} aria-disabled>
									{d.browse.noPlugins}
								</li>
							)}
						</ul>
					)}
				</div>
			</div>
			{items.length > 0 && (
				<Sortable list={items} keyOf={(x) => x} nameOf={(x) => by.get(x)?.project.name ?? x} className="picked" onChange={onChange}>
					{(x, handle, i) => {
						const name = fill(a.remove, { name: by.get(x)?.project.name ?? x });
						return (
							<>
								{handle}
								{ranked && <span className="place">{i + 1}</span>}
								<Named found={by.get(x)} id={x} />
								<button
									type="button"
									className="drop"
									aria-label={name}
									title={name}
									onClick={(e) => {
										const picked = e.currentTarget.closest('ol');
										onChange(items.filter((y) => y !== x));
										// The focus goes to the next one's button, or to the search after the last one.
										requestAnimationFrame(() => {
											const left = picked?.isConnected ? [...picked.querySelectorAll<HTMLElement>('.drop')] : [];
											(left[Math.min(i, left.length - 1)] ?? input.current)?.focus({ preventScroll: true });
										});
									}}
								>
									<Icon name="close" size={14} />
								</button>
							</>
						);
					}}
				</Sortable>
			)}
		</div>
	);
}
