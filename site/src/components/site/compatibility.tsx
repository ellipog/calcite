'use client';

import { useMemo, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { useLocale } from '@/components/locale-provider';
import { searchScore, searchText } from '@/lib/compatibility-search';
import type { compatibilityIndex } from '@/lib/repo';
import { SITE } from '@/lib/site';

export function Compatibility({ index, title, notes, children }: {
	index: ReturnType<typeof compatibilityIndex>; title: string; notes: string; children: ReactNode;
}) {
	const { dict, href, intl } = useLocale();
	const d = dict.tools;
	const [query, setQuery] = useState('');
	const [filter, setFilter] = useState('');
	const [limit, setLimit] = useState(6);
	const catalog = useMemo(() => [
		{ label: dict.nav.docs, rows: index.guides.map((g) => ({
			title: g.title, url: href(g.path), detail: g.page, search: searchText(g.title, `${g.page} ${g.path.replace(/^\/docs\/?/, '')}`),
		})) },
		{ label: d.differences, rows: index.changes.map((c) => ({
			title: c.title, url: `${SITE.blob}rig/differences/${c.slug}.md`, detail: d.differences, search: searchText(c.title, c.slug),
		})) },
		{ label: d.tests, rows: index.tests.map((s) => ({
			title: s.name, url: `${SITE.blob}src/rig/session.calx${s.line ? `#L${s.line}` : ''}`, detail: d.tests, search: searchText(s.name),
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
	const grouped = new Map<string, { title: string; detail: string; urls: Set<string> }>();
	for (const row of matches) {
		const key = `${row.detail}:${row.title}`;
		const existing = grouped.get(key);
		if (existing) existing.urls.add(row.url);
		else grouped.set(key, { title: row.title, detail: row.detail, urls: new Set([row.url]) });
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
				<Link className="link mt-5 inline-block" href={href('/docs#what-works-today')}>{notes}</Link>
			</div>
			{!active ? children : (
				<div className="min-w-0">
					<div className="flex items-center justify-between gap-4 rule-b pb-3 text-sm">
						<p role="status">{!rows.length ? d.empty : rows.some((r) => r.detail === d.tests) ? d.coverage : rows.length.toLocaleString(intl)}</p>
						<button className="link shrink-0" onClick={() => { setFilter(''); setQuery(''); setLimit(6); }}>{d.reset}</button>
					</div>
					{rows.slice(0, limit).map(({ title, detail, urls }) => {
						const [first, ...others] = [...urls];
						return (
							<div key={`${detail}:${title}`} className="flex flex-wrap items-baseline gap-x-3 rule-b">
								<a href={first} className="group flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-3">
									<span className="max-w-[65ch] [overflow-wrap:anywhere] group-hover:underline">{title}</span>
									<span className="text-sm text-soft">{detail}{others.length ? ' 1' : ''} {first.startsWith('https:') ? '↗' : '→'}</span>
								</a>
								{others.map((url, i) => (
									<a key={url} href={url} aria-label={`${title} ${i + 2}`} className="py-2 text-sm text-soft hover:underline">{i + 2} ↗</a>
								))}
							</div>
						);
					})}
					{limit < rows.length && <button className="link mt-4" onClick={() => setLimit(limit + 12)}>{d.more}</button>}
				</div>
			)}
		</section>
	);
}
