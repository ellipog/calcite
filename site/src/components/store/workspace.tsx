'use client';

// The frame Creator Studio and the admin pages share: their pages down the side, the outcome of
// the last action, and each page's heading beside what it can do.

import Link from 'next/link';
import { useEffect, useRef, type ReactNode, type Ref } from 'react';
import { signInTo } from '@/lib/store/admin';
import { Crystal } from './art';
import { useStore } from './context';
import { Icon } from './icons';

export interface Outcome {
	ok: boolean;
	lines: string[];
}

export function Workspace({ title, nav, busy, onRefresh, outcome, outcomeRef, children }: { title: string; nav: ReactNode; busy: boolean; onRefresh: () => void; outcome: Outcome | null; outcomeRef: Ref<HTMLDivElement>; children: ReactNode }) {
	const { d } = useStore();
	return (
		<div className="workspace" aria-busy={busy || undefined}>
			<div className="work-rail">
				<b>{title}</b>
				{nav}
				<button type="button" className="link" onClick={onRefresh}>
					{d.admin.refresh}
				</button>
			</div>
			<div className="work">
				<div role="status" className="status" ref={outcomeRef} data-success={outcome?.ok || undefined}>
					{outcome?.lines.map((l, n) => (
						<p key={n}>{l}</p>
					))}
				</div>
				{children}
			</div>
		</div>
	);
}

export function WorkNav({ label, pages, current, children }: { label: string; pages: [path: string, name: string, count?: number | null][]; current: string; children?: ReactNode }) {
	const { href } = useStore();
	const nav = useRef<HTMLElement>(null);
	// On a phone the pages are a row that scrolls, so the open one comes into view.
	useEffect(() => {
		const row = nav.current, open = row?.querySelector<HTMLElement>('[aria-current=page]');
		if (row && open) row.scrollLeft += open.getBoundingClientRect().left - row.getBoundingClientRect().left - 12;
	}, [current]);
	return (
		<nav className="work-nav" aria-label={label} ref={nav}>
			{pages.map(([to, name, count]) => (
				<Link key={to} href={href(to)} aria-current={current === to ? 'page' : undefined}>
					{name}
					{!!count && <span className="n">{count}</span>}
				</Link>
			))}
			{children}
		</nav>
	);
}

/** A page's heading: its title, what marks it, and its actions. */
export function WorkHead({ title, mark, back, children }: { title: string; mark?: ReactNode; back?: [path: string, name: string]; children?: ReactNode }) {
	const { href } = useStore();
	return (
		<header className="work-head">
			{back && (
				<Link className="back" href={href(back[0])}>
					<Icon name="back" /> {back[1]}
				</Link>
			)}
			{mark}
			<h1>{title}</h1>
			{children}
		</header>
	);
}

/** What stands in for a page that can't be shown or has nothing in it yet. `as` is its heading's
 *  level, and `seed` picks its picture. */
export function Gate({ as: Heading = 'h1', seed = 'calcite-studio', title, next, lines = [], children }: { as?: 'h1' | 'h2'; seed?: string; title: string; next?: string; lines?: string[]; children?: ReactNode }) {
	const { d } = useStore();
	return (
		<div className="gate">
			<Crystal seed={seed} />
			<div>
				<Heading>{title}</Heading>
				{lines.length > 0 && (
					<div role="status">
						{lines.map((l) => (
							<p key={l}>{l}</p>
						))}
					</div>
				)}
				{next && (
					<a className="action" href={signInTo(next)}>
						{d.studio.signIn}
					</a>
				)}
				{children}
			</div>
		</div>
	);
}
