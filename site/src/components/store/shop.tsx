'use client';

// The browse page: the two tabs, search, the featured row, then every listing with its filters,
// order and grid.

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { fill } from '@/lib/i18n/store-en';
import type { Project } from '@/lib/store/catalogue';
import { STUDIO, tabPath, type Tab } from '@/lib/store/config';
import { CREATORS } from '@/lib/store/creators';
import { BADGES, mcVersions, TARGETS } from '@/lib/store/directory';
import { tagLabel } from '@/lib/store/format';
import type { Shelf, StoreEvent } from '@/lib/store/listing';
import { FACETS, matches, rank, SORTS, tagsOf, withEvent, type FacetKey, type Filters, type Sort } from '@/lib/store/search';
import { Card } from './card';
import { useStore } from './context';
import { EventBanner } from './event';
import { Featured } from './featured';
import { GridIcon, Icon, ListIcon } from './icons';
import { Select } from './parts';
import { DENSITIES, rememberBrowse, useDensity, useSaved, type Density } from './prefs';

type Chosen = Partial<Record<FacetKey, string>>;

export function Shop({ tab, projects: listed, counts, shelves, event }: { tab: Tab; projects: Project[]; counts: Record<Tab, number>; shelves: Shelf[]; event: StoreEvent | null }) {
	const { d, locale, href, categories } = useStore();
	const projects = useMemo(() => (event ? withEvent(listed, event.entries, event.title[locale]) : listed), [listed, event, locale]);
	const [query, setQuery] = useState('');
	const [sort, setSort] = useState<Sort>('auto');
	const [chosen, setChosen] = useState<Chosen>({});
	const [savedOnly, setSavedOnly] = useState(false);
	const [expanded, setExpanded] = useState(false);
	const [saved, toggleSaved] = useSaved();
	const [density, setDensity] = useDensity();
	const root = useRef<HTMLDivElement>(null);
	const search = useRef<HTMLInputElement>(null);
	const refocus = useRef(false);

	const categoryName = useMemo(() => {
		const names = new Map(categories.map((c) => [c.id, c.name[locale]]));
		return (id: string) => names.get(id) ?? id;
	}, [categories, locale]);
	const words = (p: Project) => [categoryName(p.listing.directory.category), ...tagsOf(p).map((t) => tagLabel(d, t))];

	const facets = useMemo((): Record<FacetKey, [string, [string, string][]]> => {
		const byText = (a: [string, string], b: [string, string]) => a[1].localeCompare(b[1], locale);
		const cats = [...new Set(projects.map((p) => p.listing.directory.category))].map((c): [string, string] => [c, categoryName(c)]);
		const tags = [...new Set(projects.flatMap(tagsOf))].map((t): [string, string] => [t, tagLabel(d, t)]);
		const mc = [...new Set(projects.flatMap((p) => mcVersions(p.releases[0].entry)))].sort((a, b) => b.localeCompare(a, 'en', { numeric: true }));
		return {
			category: [d.browse.facets.category, cats.sort(byText)],
			tag: [d.browse.facets.tag, tags.sort(byText)],
			mc: [d.browse.facets.mc, mc.map((v) => [v, v])],
			trust: [d.browse.facets.trust, BADGES.map((b) => [b, d.badges[b]])],
			target: [d.browse.facets.target, TARGETS.map((t) => [t, d.targets[t]])],
		};
	}, [projects, d, locale, categoryName]);

	const filters = { ...chosen, saved: savedOnly } as Filters;
	const list = rank(
		projects.filter((p) => matches(p, filters, saved)),
		query,
		sort,
		words,
	);
	const savedCount = projects.filter((p) => saved.has(p.id)).length;
	const searching = query.trim() !== '';

	// The search, filters and order live in the address, so a reload, a shared link, a tag link from
	// a project page or the way back from one keeps them.
	const [ready, setReady] = useState(false);
	useEffect(() => {
		const p = new URLSearchParams(window.location.search);
		const from: Chosen = {};
		for (const k of FACETS) from[k] = p.get(k) || undefined;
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
		for (const k of FACETS) if (chosen[k]) p.set(k, chosen[k]);
		if (sort !== 'auto') p.set('sort', sort);
		if (savedOnly) p.set('saved', '1');
		const qs = p.toString();
		const url = `${window.location.pathname}${qs ? `?${qs}` : ''}`;
		if (url !== window.location.pathname + window.location.search) window.history.replaceState(window.history.state, '', url);
		rememberBrowse(window.location.pathname, url);
	}, [ready, query, chosen, sort, savedOnly]);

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

	// After a chip goes, focus moves to the next one, or to the Filters button.
	useEffect(() => {
		if (!refocus.current) return;
		refocus.current = false;
		const el = root.current;
		(el?.querySelector<HTMLElement>('.applied button') ?? el?.querySelector<HTMLElement>('.tools .filters'))?.focus({ preventScroll: true });
	});

	const pick = (key: FacetKey, value: string) => setChosen((c) => ({ ...c, [key]: value || undefined }));
	const onTag = (tag: string) => {
		pick('tag', tag);
		root.current?.querySelector('.tools')?.scrollIntoView({ block: 'nearest' });
	};
	const reset = (all: boolean) => {
		setChosen({});
		if (all) {
			setQuery('');
			setSavedOnly(false);
		}
	};

	const chips = FACETS.filter((k) => chosen[k]).map((k) => {
		const [label, options] = facets[k];
		const value = chosen[k] as string;
		const text = options.find(([v]) => v === value)?.[1] ?? (k === 'tag' ? tagLabel(d, value) : value);
		return (
			<button
				key={k}
				type="button"
				className="btn"
				aria-label={fill(d.browse.remove, { label, value: text })}
				onClick={() => {
					refocus.current = true;
					pick(k, '');
				}}
			>
				{text} <span aria-hidden="true">&times;</span>
			</button>
		);
	});
	const noSaved = savedOnly && savedCount === 0;
	const densityLabel: Record<Density, string> = d.browse.density;

	return (
		<div className="shop" data-size={density} ref={root}>
			<div className="shop-nav">
				<nav className="tabs" aria-label={d.tabs.label}>
					{(['plugins', 'ports'] as Tab[]).map((t) => (
						<Link key={t} href={href(tabPath(t))} aria-current={t === tab ? 'page' : undefined}>
							{d.tabs[t]} <small>{counts[t]}</small>
						</Link>
					))}
					<Link href={href(CREATORS)}>{d.creators.title}</Link>
					<Link href={href(STUDIO)}>{d.studio.publishPlugin}</Link>
				</nav>
				<label className="search">
					<Icon name="search" size={22} />
					<input
						ref={search}
						aria-label={d.search.label}
						type="search"
						placeholder={tab === 'ports' ? d.search.ports : d.search.plugins}
						value={query}
						onChange={(e) => setQuery(e.target.value)}
						onKeyDown={(e) => {
							if (e.key !== 'Enter') return;
							e.preventDefault();
							root.current?.querySelector<HTMLElement>('#results')?.focus({ preventScroll: true });
							root.current?.querySelector('.tools')?.scrollIntoView();
						}}
					/>
					<output aria-live="polite">{searching ? fill(list.length === 1 ? d.search.one : d.search.many, { n: list.length }) : ''}</output>
					<kbd>/</kbd>
				</label>
			</div>
			{event && <EventBanner event={event} entries={projects.filter((p) => event.entries.includes(p.id)).length} onTag={onTag} />}
			{event?.placement !== 'feature' && <Featured tab={tab} shelves={shelves} projects={projects} onTag={onTag} />}
			<div className="tools">
				<h1>
					<span>{searching ? d.browse.results : savedOnly ? d.browse.saved : d.browse.heading}</span> <small>{list.length}</small>
				</h1>
				<button type="button" className="btn filters" aria-expanded={expanded} aria-controls="store-filters" onClick={() => setExpanded(!expanded)}>
					<Icon name="filter" />
					{d.browse.filters}
				</button>
				<button type="button" className="btn saved-filter" aria-pressed={savedOnly} onClick={() => setSavedOnly(!savedOnly)}>
					<Icon name="save" size={15} />
					{d.browse.savedToggle} <small>{savedCount}</small>
				</button>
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
				<div className="density" role="group" aria-label={d.browse.layout}>
					{DENSITIES.map((v, i) => (
						<button key={v} type="button" title={densityLabel[v]} aria-label={densityLabel[v]} aria-pressed={density === v} onClick={() => setDensity(v)}>
							{v === 'list' ? <ListIcon /> : <GridIcon n={i + 1} />}
						</button>
					))}
				</div>
				<label className="layout-picker btn">
					<Icon name="grid" size={17} />
					<Icon name="down" size={12} />
					<select aria-label={d.browse.layout} value={density} onChange={(e) => setDensity(e.target.value as Density)}>
						{DENSITIES.map((v) => (
							<option key={v} value={v}>
								{densityLabel[v]}
							</option>
						))}
					</select>
				</label>
			</div>
			<div className="store-filters" id="store-filters" data-open={expanded ? '' : undefined}>
				{FACETS.map((k) => {
					const [label, options] = facets[k];
					return (
						<div key={k}>
							<span>{label}</span>
							<Select label={label} value={chosen[k] ?? ''} onChange={(v) => pick(k, v)} options={[['', d.browse.all], ...options]} />
						</div>
					);
				})}
			</div>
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
						<h2>{noSaved ? (tab === 'ports' ? d.browse.noSavedPorts : d.browse.noSavedPlugins) : tab === 'ports' ? d.browse.noPorts : d.browse.noPlugins}</h2>
						{(savedOnly || query || FACETS.some((key) => chosen[key])) && <button type="button" className="btn" onClick={() => reset(true)}>
							{noSaved ? d.browse.browseAll : d.browse.clearAll}
						</button>}
					</div>
				)}
			</div>
		</div>
	);
}
