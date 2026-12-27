'use client';

// The browse page: the search, the event and the featured shelves, then every listing beside its
// filters.

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { fill } from '@/lib/i18n/store-en';
import type { Project } from '@/lib/store/catalogue';
import { STUDIO, tabPath, type Tab } from '@/lib/store/config';
import { BADGES, mcVersions, TARGETS } from '@/lib/store/directory';
import { tagLabel } from '@/lib/store/format';
import type { Shelf, StoreEvent } from '@/lib/store/listing';
import { FACETS, matches, rank, SORTS, tagsOf, withEvent, type FacetKey, type Filters, type Sort } from '@/lib/store/search';
import { summarySources, translateSummaries } from '@/lib/store/translation';
import { Card } from './card';
import { useStore } from './context';
import { EventBanner } from './event';
import { Featured } from './featured';
import { GridIcon, Icon, ListIcon } from './icons';
import { Select } from './parts';
import { LAYOUTS, onBrowseAll, rememberBrowse, useLayout, useSaved } from './prefs';
import { TranslationBar, useTranslated } from './translated';
import { Gate } from './workspace';

type Chosen = Partial<Record<FacetKey, string>>;
/** A filter's value, its label and how many listings it would leave. */
type Option = [value: string, label: string, n: number];

const TYPES: readonly Tab[] = ['plugins', 'ports'];
/** The address with mod ports picked, which stands for that filter. */
const PORTS = tabPath('ports');

const FOLD = 8;

function Facet({ label, options, value, onPick }: { label: string; options: Option[]; value: string; onPick: (value: string) => void }) {
	const { d } = useStore();
	const [open, setOpen] = useState(false);
	const fold = options.length > FOLD + 1;
	const shown = fold && !open ? options.filter(([v], i) => i < FOLD || v === value) : options;
	return (
		<fieldset className="facet">
			<legend>{label}</legend>{' '}
			{shown.map(([v, text, n]) => (
				<button key={v} type="button" aria-pressed={v === value} onClick={() => onPick(v === value ? '' : v)}>
					<span>{text}</span> <span className="n">{n}</span>{' '}
				</button>
			))}
			{fold && (
				<button type="button" className="fold" aria-expanded={open} onClick={() => setOpen(!open)}>
					{open ? d.card.less : fill(d.card.more, { n: options.length - FOLD })}{' '}
				</button>
			)}
		</fieldset>
	);
}

/** `tab` is `ports` at the address that opens with the filter on mod ports. */
export function Shop({ tab, projects: written, shelves, event }: { tab: Tab; projects: Project[]; shelves: Shelf[]; event: StoreEvent | null }) {
	const { d, href, locale, categories } = useStore();
	const sources = summarySources(written);
	const listed = useTranslated(written, sources, translateSummaries);
	const projects = useMemo(() => (event ? withEvent(listed, event.entries, event.title[locale] ?? event.title.en) : listed), [listed, event, locale]);
	const [query, setQuery] = useState('');
	const [sort, setSort] = useState<Sort>('auto');
	const [chosen, setChosen] = useState<Chosen>(tab === 'ports' ? { type: tab } : {});
	const [savedOnly, setSavedOnly] = useState(false);
	const [expanded, setExpanded] = useState(false);
	const [saved, toggleSaved] = useSaved();
	const [layout, setLayout] = useLayout();
	const root = useRef<HTMLDivElement>(null);
	const search = useRef<HTMLInputElement>(null);
	const refocus = useRef(false);

	const categoryName = useMemo(() => {
		const names = new Map(categories.map((c) => [c.id, c.name[locale]]));
		return (id: string) => names.get(id) ?? id;
	}, [categories, locale]);
	const words = (p: Project) => [...(p.tab === 'ports' ? [d.port.tag] : []), categoryName(p.listing.directory.category), ...tagsOf(p).map((t) => tagLabel(d, t))];

	const searching = query.trim() !== '';
	const filters = { ...chosen, saved: savedOnly } as Filters;
	const found = rank(projects, query, sort, words);
	const list = found.filter((p) => matches(p, filters, saved));

	// Each filter's values that leave something, given the search and the other filters.
	const valuesOf: Record<FacetKey, (p: Project) => string[]> = {
		type: (p) => [p.tab],
		category: (p) => [p.listing.directory.category],
		tag: tagsOf,
		mc: (p) => mcVersions(p.releases[0].entry),
		trust: () => [...BADGES],
		target: () => [...TARGETS],
	};
	const textOf = (k: FacetKey, v: string) =>
		k === 'type' ? d.tabs[v as Tab] : k === 'category' ? categoryName(v) : k === 'tag' ? tagLabel(d, v) : k === 'trust' ? ((d.badges as Record<string, string>)[v] ?? v) : k === 'target' ? ((d.targets as Record<string, string>)[v] ?? v) : v;
	const optionsOf = (k: FacetKey): Option[] => {
		const n = new Map<string, number>(chosen[k] ? [[chosen[k], 0]] : []);
		const others = { ...filters, [k]: undefined } as Filters;
		for (const p of found) {
			if (!matches(p, others, saved)) continue;
			for (const v of new Set(valuesOf[k](p))) if ((k !== 'trust' && k !== 'target') || matches(p, { ...others, [k]: v } as Filters, saved)) n.set(v, (n.get(v) ?? 0) + 1);
		}
		const options = [...n].map(([v, count]): Option => [v, textOf(k, v), count]);
		if (k === 'mc') return options.sort((a, b) => b[0].localeCompare(a[0], 'en', { numeric: true }));
		if (k === 'category' || k === 'tag') return options.sort((a, b) => b[2] - a[2] || a[1].localeCompare(b[1], locale));
		const order: readonly string[] = k === 'type' ? TYPES : k === 'trust' ? BADGES : TARGETS;
		return options.sort((a, b) => order.indexOf(a[0]) - order.indexOf(b[0]));
	};

	// The search, filters and order live in the address, so a reload, a shared link, a tag link from
	// a project page or the way back from one keeps them.
	const [ready, setReady] = useState(false);
	useEffect(() => {
		const p = new URLSearchParams(window.location.search);
		const from: Chosen = {};
		for (const k of FACETS) from[k] = p.get(k) || undefined;
		from.type = window.location.pathname.endsWith(PORTS) ? 'ports' : TYPES.find((t) => t === from.type);
		const s = p.get('sort');
		/* eslint-disable react-hooks/set-state-in-effect */
		setChosen(from);
		setQuery(p.get('q') ?? '');
		if (s && (SORTS as string[]).includes(s)) setSort(s as Sort);
		setSavedOnly(p.get('saved') === '1');
		setReady(true);
		/* eslint-enable react-hooks/set-state-in-effect */
	}, []);
	useEffect(() => {
		if (!ready) return;
		const p = new URLSearchParams();
		if (query) p.set('q', query);
		for (const k of FACETS) if (chosen[k] && !(k === 'type' && chosen[k] === 'ports')) p.set(k, chosen[k]);
		if (sort !== 'auto') p.set('sort', sort);
		if (savedOnly) p.set('saved', '1');
		const qs = p.toString();
		const base = href(tabPath('plugins'));
		const url = `${chosen.type === 'ports' ? href(PORTS) : base}${qs ? `?${qs}` : ''}`;
		if (url !== window.location.pathname + window.location.search) window.history.replaceState(window.history.state, '', url);
		rememberBrowse(base, url);
	}, [ready, query, chosen, sort, savedOnly, href]);

	useEffect(() => {
		const onKey = (e: KeyboardEvent) => {
			if (document.querySelector('dialog[open]')) return;
			const target = e.target as HTMLElement;
			if (e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey && !target.matches('input, select, textarea')) {
				e.preventDefault();
				search.current?.focus();
			}
		};
		window.addEventListener('keydown', onKey);
		return () => window.removeEventListener('keydown', onKey);
	}, []);

	// After a chip goes, focus moves to the next one, or to the results.
	useEffect(() => {
		if (!refocus.current) return;
		refocus.current = false;
		const el = root.current;
		(el?.querySelector<HTMLElement>('.applied button') ?? el?.querySelector<HTMLElement>('#results'))?.focus({ preventScroll: true });
	});

	// Scrolls to the list, once a tag has taken away the event and the shelves over it. What was
	// clicked can go with them, and then the results take its focus.
	const [jump, setJump] = useState(0);
	useEffect(() => {
		if (!jump) return;
		root.current?.querySelector('.catalog')?.scrollIntoView({ block: 'start' });
		if (document.activeElement === document.body) root.current?.querySelector<HTMLElement>('#results')?.focus({ preventScroll: true });
	}, [jump]);
	const pick = (key: FacetKey, value: string) => setChosen((c) => ({ ...c, [key]: value || undefined }));
	const onTag = (tag: string) => {
		pick('tag', tag);
		setJump((n) => n + 1);
	};
	const reset = (all: boolean) => {
		setChosen({});
		if (all) {
			setQuery('');
			setSavedOnly(false);
		}
	};

	useEffect(
		() =>
			onBrowseAll(() => {
				setChosen({});
				setQuery('');
				setSavedOnly(false);
				setSort('auto');
			}),
		[],
	);

	const chips = FACETS.filter((k) => chosen[k]).map((k) => {
		const value = chosen[k] as string;
		const text = textOf(k, value);
		return (
			<button
				key={k}
				type="button"
				className="chip"
				aria-label={fill(d.browse.remove, { label: d.browse.facets[k], value: text })}
				onClick={() => {
					refocus.current = true;
					pick(k, '');
				}}
			>
				{text} <Icon name="close" size={11} />
			</button>
		);
	});
	const type = chosen.type as Tab | undefined;
	const ports = type === 'ports';
	const typed = type ? projects.filter((p) => p.tab === type) : projects;
	const noSaved = savedOnly && !typed.some((p) => saved.has(p.id));
	const narrowed = savedOnly || searching || chips.length > 0;
	// The type alone keeps the event and the shelves with entries of that type.
	const front = !savedOnly && !searching && chips.length === (type ? 1 : 0);
	const entered = event ? typed.filter((p) => event.entries.includes(p.id)).length : 0;
	const banner = event && (!type || entered > 0) ? event : null;
	const [one, many] = ports ? [d.search.ports, d.search.portsOf] : [d.search.plugins, d.search.pluginsOf];

	return (
		<div className="shop" data-layout={layout} ref={root}>
			<h1 className="sr-only">{d.tabs[type ?? 'plugins']}</h1>{' '}
			<label className="search">
				<Icon name="search" size={20} />
				<input
					ref={search}
					aria-label={d.search.label}
					type="search"
					placeholder={typed.length > 1 ? fill(many, { n: typed.length }) : one}
					value={query}
					onChange={(e) => setQuery(e.target.value)}
					onKeyDown={(e) => {
						if (e.key !== 'Enter') return;
						e.preventDefault();
						root.current?.querySelector<HTMLElement>('#results')?.focus({ preventScroll: true });
						setJump((n) => n + 1);
					}}
				/>
				<output aria-live="polite">{searching ? fill(list.length === 1 ? d.search.one : d.search.many, { n: list.length }) : ''}</output>{' '}
				<kbd aria-hidden="true">/</kbd>
			</label>{' '}
			<TranslationBar sources={sources} />{' '}
			{front && banner && <EventBanner event={banner} entries={entered} onTag={onTag} />}{' '}
			{front && banner?.placement !== 'feature' && (
				<Featured label={ports ? d.featured.ports : d.featured.plugins} shelves={shelves} projects={typed} />
			)}
			{projects.length === 0 ? (
				<Gate as="h2" seed="calcite-plugins" title={ports ? d.browse.noPorts : d.browse.noPlugins}>
					<Link className="action" href={`${href(STUDIO)}/new`}>
						{d.studio.publishPlugin}
					</Link>
				</Gate>
			) : (
				<div className="catalog">
					<div className="tools">
						<h2>{searching ? d.browse.results : savedOnly ? d.browse.saved : d.browse.heading}</h2>{' '}
						<button type="button" className="toggle filters" aria-expanded={expanded} aria-controls="store-filters" onClick={() => setExpanded(!expanded)}>
							<Icon name="filter" />
							{d.browse.filters}
						</button>{' '}
						<button type="button" className="toggle saved-filter" aria-pressed={savedOnly} onClick={() => setSavedOnly(!savedOnly)}>
							<Icon name={savedOnly ? 'saved' : 'save'} size={15} />
							{d.browse.savedToggle}
						</button>{' '}
						<Select
							label={d.browse.sortLabel}
							value={sort}
							onChange={(v) => setSort(v as Sort)}
							options={[
								['auto', searching ? d.browse.sort.best : d.browse.sort.trending],
								['popular', d.browse.sort.popular],
								['updated', d.browse.sort.updated],
								['name', d.browse.sort.name],
							]}
						/>
						<div className="layouts" role="group" aria-label={d.browse.layout}>
							{LAYOUTS.map((v) => (
								<button key={v} type="button" title={d.browse.layouts[v]} aria-label={d.browse.layouts[v]} aria-pressed={layout === v} onClick={() => setLayout(v)}>
									{v === 'list' ? <ListIcon /> : <GridIcon n={2} />}
								</button>
							))}
						</div>
					</div>
					<div className="rail" id="store-filters" data-open={expanded ? '' : undefined}>
						{FACETS.map((k) => {
							const options = optionsOf(k);
							return options.length > 0 && <Facet key={k} label={d.browse.facets[k]} options={options} value={chosen[k] ?? ''} onPick={(v) => pick(k, v)} />;
						})}
					</div>
					<div className="listings">
						<div className="applied">
							{chips}
							{chips.length > 1 && (
								<button type="button" className="link" onClick={() => reset(false)}>
									{d.browse.clear}
								</button>
							)}
						</div>
						<div id="results" tabIndex={-1} aria-label={d.browse.projects}>
							{list.length ? (
								list.map((p) => <Card key={p.id} project={p} saved={saved.has(p.id)} onSave={() => toggleSaved(p.id)} onTag={onTag} source={searching ? 'search' : 'browse'} />)
							) : (
								<div className="empty">
									<h2>{noSaved ? (ports ? d.browse.noSavedPorts : d.browse.noSavedPlugins) : ports ? d.browse.noPorts : d.browse.noPlugins}</h2>
									{narrowed && (
										<button type="button" className="btn" onClick={() => reset(true)}>
											{noSaved ? d.browse.browseAll : d.browse.clearAll}
										</button>
									)}
								</div>
							)}
						</div>
					</div>
				</div>
			)}
		</div>
	);
}
