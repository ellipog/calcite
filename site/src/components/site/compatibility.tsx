'use client';

import { useMemo, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { useLocale } from '@/components/locale-provider';
import { searchScore, searchText } from '@/lib/compatibility-search';
import type { compatibilityIndex } from '@/lib/repo';
import { SCENARIO_DATA, SESSION_SOURCE, type ScenarioDetail } from '@/lib/scenario-source';
import { SITE } from '@/lib/site';

type Destination = { url: string } | { id: string };
type ScenarioView = { title: string; detail?: ScenarioDetail; failed?: boolean };

export function Compatibility({ index, title, notes, differences, children }: {
	index: ReturnType<typeof compatibilityIndex>; title: string; notes: string; differences: { text: string; link: string }; children: ReactNode;
}) {
	const { dict, href, intl } = useLocale();
	const d = dict.tools;
	const [query, setQuery] = useState('');
	const [filter, setFilter] = useState('');
	const [limit, setLimit] = useState(6);
	const [scenario, setScenario] = useState<ScenarioView | null>(null);
	const dialog = useRef<HTMLDialogElement>(null);
	const request = useRef<AbortController | null>(null);

	function openScenario(id: string, title: string) {
		request.current?.abort();
		const pending = new AbortController();
		request.current = pending;
		setScenario({ title });
		dialog.current?.showModal();
		void fetch(`${SCENARIO_DATA}/${id}.json`, {
			headers: { Accept: 'application/json' },
			signal: pending.signal,
		})
			.then(async (res) => {
				if (!res.ok) throw new Error(String(res.status));
				const detail: ScenarioDetail = await res.json();
				if (!pending.signal.aborted) setScenario({ title, detail });
			})
			.catch(() => {
				if (!pending.signal.aborted) setScenario({ title, failed: true });
			});
	}

	const catalog = useMemo(() => [
		{ label: dict.nav.docs, rows: index.guides.map((g) => ({
			title: g.title, url: href(g.path), detail: g.page, search: searchText(g.title, `${g.page} ${g.path.replace(/^\/docs\/?/, '')}`),
		})) },
		{ label: d.differences, rows: index.changes.map((c) => ({
			title: c.title, url: `${SITE.blob}rig/differences/${c.slug}.md`, detail: d.differences, search: searchText(c.title, c.slug),
		})) },
		{ label: d.tests, rows: index.tests.map((s) => ({
			title: s.name, id: s.id, detail: d.tests, search: searchText(s.name, s.id),
		})) },
	], [index, href, dict.nav.docs, d.differences, d.tests]);
	const needle = useMemo(() => searchText(query), [query]);
	const active = !!(needle.name || filter);
	const groups = useMemo(() => catalog.map(({ label, rows }) => ({
		label, rows: rows.flatMap((row) => {
			const score = searchScore(row.search, needle);
			return Number.isFinite(score) ? [{ ...row, score }] : [];
		}),
	})), [catalog, needle]);
	const matches = !active ? [] : groups.filter((g) => !filter || filter === g.label).flatMap((g) => g.rows)
		.sort((a, b) => a.score - b.score || (needle.name ? a.title.length - b.title.length : 0));
	// Separate rig scenarios can have the same display name once issue numbers are stripped.
	const grouped = new Map<string, { title: string; detail: string; destinations: Map<string, Destination> }>();
	for (const row of matches) {
		const key = `${row.detail}:${row.title}`;
		const group = grouped.get(key) ?? { title: row.title, detail: row.detail, destinations: new Map<string, Destination>() };
		group.destinations.set('id' in row ? row.id : row.url, row);
		grouped.set(key, group);
	}
	const rows = [...grouped.values()];
	return (
		<section id="compatibility" className="grid gap-8 px-(--gutter) pt-10 lg:grid-cols-[min(39.8vw,880px)_1fr] lg:gap-0 lg:pt-16">
			<div className="lg:pr-10">
				<h2 className="text-[clamp(34px,3.6vw,64px)] leading-none font-extrabold tracking-title">{title}</h2>
				<div className="mt-6 max-w-lg">
					<input type="search" aria-label={d.search} placeholder={d.search} value={query} maxLength={120}
						onChange={(e) => { setQuery(e.target.value); setLimit(6); }}
						className="w-full border border-ink bg-paper px-4 py-3 text-deep placeholder:text-soft" />
					<div className="mt-3 flex flex-wrap gap-2">
						{groups.map(({ label, rows }) => (
							<button key={label} type="button" aria-pressed={filter === label}
								onClick={() => { setFilter(filter === label ? '' : label); setLimit(6); }}
								className="rule px-3 py-2 text-sm hover:underline aria-pressed:bg-ink aria-pressed:text-paper">
								{label} <span className="font-mono text-xs">{rows.length.toLocaleString(intl)}</span>
							</button>
						))}
					</div>
				</div>
				<p className="mt-5 max-w-lg">
					{differences.text}{' '}
					<Link className="link" href={href('/docs/vanilla#what-changes-in-the-game')}>{differences.link}</Link>
				</p>
				<Link className="link mt-5 inline-block" href={href('/docs#what-works-today')}>{notes}</Link>
			</div>
			{!active ? children : (
				<div className="min-w-0">
					<div className="flex items-center justify-between gap-4 rule-b pb-3 text-sm">
						<p role="status">{!rows.length ? d.empty : rows.some((r) => r.detail === d.tests) ? d.coverage : rows.length.toLocaleString(intl)}</p>
						<button className="link shrink-0" onClick={() => { setFilter(''); setQuery(''); setLimit(6); }}>{d.reset}</button>
					</div>
					{rows.slice(0, limit).map(({ title, detail, destinations }) => {
						const [first, ...others] = destinations.values();
						const buttonClass = 'group flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-3 text-left';
						const label = (arrow: string) => (
							<>
								<span className="max-w-[65ch] [overflow-wrap:anywhere] group-hover:underline">{title}</span>
								<span className="text-sm text-soft">{detail}{others.length ? ' 1' : ''} <span aria-hidden>{arrow}</span></span>
							</>
						);
						return (
							<div key={`${detail}:${title}`} className="flex flex-wrap items-baseline gap-x-3 rule-b">
								{'id' in first ? (
									<button type="button" aria-haspopup="dialog" className={buttonClass} onClick={() => openScenario(first.id, title)}>{label('→')}</button>
								) : <a href={first.url} className={buttonClass}>{label(first.url.startsWith('https:') ? '↗' : '→')}</a>}
								{others.map((target, i) => 'id' in target ? (
									<button key={target.id} type="button" aria-haspopup="dialog" aria-label={`${title} ${i + 2}`}
										className="py-2 text-sm text-soft hover:underline" onClick={() => openScenario(target.id, title)}>{i + 2} →</button>
								) : <a key={target.url} href={target.url} aria-label={`${title} ${i + 2}`} className="py-2 text-sm text-soft hover:underline">{i + 2} ↗</a>)}
							</div>
						);
					})}
					{limit < rows.length && <button className="link mt-4" onClick={() => setLimit(limit + 12)}>{d.more}</button>}
				</div>
			)}
			<dialog ref={dialog} aria-labelledby="scenario-title"
				onClose={(e) => { if (!e.currentTarget.open) { request.current?.abort(); setScenario(null); } }}
				className="m-auto max-h-[85dvh] w-[min(52rem,calc(100%-2rem))] overflow-y-auto border border-ink bg-paper p-5 text-ink backdrop:bg-black/50 sm:p-8">
				<div className="flex items-start justify-between gap-4">
					<h3 id="scenario-title" className="break-words text-2xl font-bold">{scenario?.title}</h3>
					<form method="dialog"><button className="link">{dict.nav.close}</button></form>
				</div>
				{scenario && <>
					<p className="mt-2 text-sm text-soft">{d.coverage}</p>
					{scenario.failed ? <p role="alert" className="mt-5">{d.scenarioError}</p> : !scenario.detail ? (
						<p role="status" className="mt-5">{d.scenarioLoading}</p>
					) : <>
						{scenario.detail.notes && <div className="mt-5">
							<h4 className="font-bold">{d.scenarioNotes}</h4>
							<p lang="en" className="mt-1 whitespace-pre-line [overflow-wrap:anywhere]">{scenario.detail.notes}</p>
						</div>}
						<h4 className="mt-5 font-bold">{d.scenarioSteps}</h4>
						<pre lang="en" className="mt-2 bg-ink/5 p-4 text-sm whitespace-pre-wrap [overflow-wrap:anywhere]">{scenario.detail.steps}</pre>
					</>}
					<a href={`${SITE.blob}${SESSION_SOURCE}${scenario.detail ? `#L${scenario.detail.line}` : ''}`}
						className="link mt-5 inline-block text-sm text-soft">{d.scenarioSource} <span aria-hidden>↗</span></a>
				</>}
			</dialog>
		</section>
	);
}
