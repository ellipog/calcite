'use client';

// The docs' list of pages: a sticky column beside the page on a wide screen, and a menu above it on
// a narrow one. The page you're on is marked solid.

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { useLocale } from '@/components/locale-provider';
import { cn } from '@/lib/cn';
import { searchScore, searchText } from '@/lib/compatibility-search';
import { stripLocale } from '@/lib/i18n/config';

export interface NavGroup {
	name: string;
	pages: { href: string; title: string; sections: { id: string; title: string }[] }[];
}

function List({ groups, path, docsRoot, overview }: { groups: NavGroup[]; path: string; docsRoot: string; overview: string }) {
	const { dict } = useLocale();
	const [query, setQuery] = useState('');
	const needle = searchText(query);
	const results = needle.name ? groups.flatMap((g) => g.pages.flatMap((page) => [
		{ href: page.href, title: page.title, page: '' },
		...page.sections.map((s) => ({ href: `${page.href}#${s.id}`, title: s.title, page: page.title })),
	])).map((r) => ({ ...r, score: searchScore(searchText(r.title, r.href.split('/').at(-1)), needle) }))
		.filter((r) => Number.isFinite(r.score)).sort((a, b) => a.score - b.score) : [];
	return (
		<div className="grid gap-7">
			<input type="search" className="min-w-0 w-full rule px-3 py-2 text-sm" maxLength={120}
				placeholder={dict.tools.findDocs} aria-label={dict.tools.findDocs} value={query} onChange={(e) => setQuery(e.target.value)} />
			{needle.name ? (
				<div className="grid gap-3 text-sm">
					{!results.length && <p role="status">{dict.tools.noDocs}</p>}
					{results.map((r) => (
						<Link key={r.href} href={r.href} className="grid gap-1 rule-b pb-2 [overflow-wrap:anywhere] hover:underline"
							onClick={(e) => { const menu = e.currentTarget.closest('details'); if (menu) menu.open = false; }}>
							{r.title}
							{r.page && <span className="text-xs text-soft">{r.page}</span>}
						</Link>
					))}
				</div>
			) : <>
			<Link href={docsRoot} aria-current={path === docsRoot ? 'page' : undefined} className={cn('text-[15px]', path === docsRoot ? 'font-semibold' : 'hover:underline hover:decoration-2 hover:underline-offset-4')}>
				{overview}
			</Link>
			{groups.map((g) => (
				<div key={g.name}>
					<p className="label mb-3">{g.name}</p>
					<ul className="grid gap-0.5">
						{g.pages.map((p) => {
							const here = path === p.href;
							return (
								<li key={p.href}>
									<Link href={p.href} aria-current={here ? 'page' : undefined} className={cn('relative block py-1.5 pl-4 text-[15px] leading-snug', here ? 'font-semibold' : 'hover:underline hover:decoration-2 hover:underline-offset-4')}>
										<span aria-hidden className={cn('absolute top-[0.9em] left-0 size-[6px]', here ? 'bg-ink' : 'border border-dotted border-ink')} />
										{p.title}
									</Link>
								</li>
							);
						})}
					</ul>
				</div>
			))}
			</>}
		</div>
	);
}

export function DocsNav({ groups }: { groups: NavGroup[] }) {
	return <DocsMenu groups={groups} pathname={usePathname()} />;
}

export function DocsMenu({ groups, pathname }: { groups: NavGroup[]; pathname: string }) {
	const { dict, href } = useLocale();
	// English pages are built under /en, which the links leave out
	const path = href(stripLocale(pathname).path);
	const docsRoot = href('/docs');
	const here = groups.flatMap((g) => g.pages).find((p) => p.href === path)?.title ?? dict.docsNav.overview;
	return (
		<>
			<nav aria-label={dict.docsNav.docsAria} className="sticky top-24 max-h-[calc(100svh-7rem)] overflow-y-auto pb-10 max-lg:hidden">
				<List groups={groups} path={path} docsRoot={docsRoot} overview={dict.docsNav.overview} />
			</nav>
			<details key={path} className="d-details rule-b lg:hidden">
				<summary className="py-3.5 font-mono text-[13px] leading-none">
					{dict.docsNav.docsPrefix} · <span className="font-medium">{here}</span>
				</summary>
				<div className="pt-2 pb-6 pl-5">
					<List groups={groups} path={path} docsRoot={docsRoot} overview={dict.docsNav.overview} />
				</div>
			</details>
		</>
	);
}
