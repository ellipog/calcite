'use client';

// The bar over every store page: its three lists, the way to publish, and the account.

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { stripLocale } from '@/lib/i18n/config';
import { session, signInTo, type Session } from '@/lib/store/admin';
import { ADMIN, STUDIO, tabPath, type Tab } from '@/lib/store/config';
import { CREATORS } from '@/lib/store/creators';
import { Avatar } from './avatar';
import { useStore } from './context';
import { Icon } from './icons';

export type StoreList = Tab | 'creators';

/** The store's lists. `current` is the one the page is, or with `inside` the one it belongs to. */
export function StoreTabs({ current, inside = false }: { current?: StoreList; inside?: boolean }) {
	const { d, href } = useStore();
	const tabs = [
		['plugins', tabPath('plugins'), d.tabs.plugins],
		['ports', tabPath('ports'), d.tabs.ports],
		['creators', CREATORS, d.creators.title],
	] as const;
	return (
		<nav className="tabs" aria-label={d.tabs.label}>
			{tabs.map(([key, path, label]) => (
				<Link key={key} href={href(path)} prefetch={current !== key} aria-current={current === key ? (inside ? 'true' : 'page') : undefined}>{label}</Link>
			))}
		</nav>
	);
}

export function StoreAccountActions({ current }: { current: Session }) {
	const { d, href } = useStore();
	const menu = useRef<HTMLDetailsElement>(null);
	const studio = href(STUDIO);
	const close = () => { if (menu.current) menu.current.open = false; };
	useEffect(() => {
		const outside = (e: Event) => {
			if (menu.current?.open && !menu.current.contains(e.target as Node)) menu.current.open = false;
		};
		const escape = (e: KeyboardEvent) => {
			if (e.key !== 'Escape' || !menu.current?.open) return;
			menu.current.open = false;
			menu.current.querySelector('summary')?.focus();
		};
		document.addEventListener('pointerdown', outside);
		document.addEventListener('focusin', outside);
		document.addEventListener('keydown', escape);
		return () => {
			document.removeEventListener('pointerdown', outside);
			document.removeEventListener('focusin', outside);
			document.removeEventListener('keydown', escape);
		};
	}, []);
	if (current.admin !== true) return <Link className="account" href={studio}><Avatar account={current.account} /> <span>{d.studio.title}</span></Link>;
	return (
		<details className="store-account" ref={menu}>
			<summary className="account"><Avatar account={current.account} /> <span>{d.studio.title}</span> <Icon name="down" size={12} /></summary>
			<div>
				<Link href={studio} onClick={close}>{d.studio.title}</Link>
				<Link href={href(ADMIN)} onClick={close}>{d.admin.title}</Link>
			</div>
		</details>
	);
}

/** The list a store path belongs to, and whether it's a page inside that list. */
export function listAt(path: string): { current?: StoreList; inside: boolean } {
	const under = (base: string) => path === base || path.startsWith(`${base}/`);
	if (under(CREATORS)) return { current: 'creators', inside: path !== CREATORS };
	if (under(tabPath('ports'))) return { current: 'ports', inside: path !== tabPath('ports') };
	if (under(STUDIO) || under(ADMIN)) return { inside: false };
	if (under(tabPath('plugins'))) return { current: 'plugins', inside: path !== tabPath('plugins') };
	return { inside: false };
}

export function StoreBar() {
	const { d, href } = useStore();
	// A page built ahead of time has the locale in its path where the browser's address doesn't.
	const path = stripLocale(usePathname() ?? '').path.replace(/\/$/, '') || tabPath('plugins');
	const [account, setAccount] = useState<Session | null | undefined>(undefined);
	useEffect(() => {
		let live = true;
		session().then(
			(value) => { if (live) setAccount(value); },
			() => { if (live) setAccount(null); },
		);
		return () => { live = false; };
	}, []);
	return (
		<div className="store-bar">
			<StoreTabs {...listAt(path)} />
			<div className="store-bar-end">
				<Link className="publish" href={href(`${STUDIO}/new`)}>{d.studio.publishPlugin}</Link>
				{account ? <StoreAccountActions current={account} /> : <a className="account" href={signInTo(href(path))} data-pending={account === undefined ? '' : undefined}>{d.studio.signIn}</a>}
			</div>
		</div>
	);
}
