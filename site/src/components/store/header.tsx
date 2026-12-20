'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { session, signInTo, type Session } from '@/lib/store/admin';
import { ADMIN, STUDIO } from '@/lib/store/config';
import { Avatar } from './avatar';
import { useStore } from './context';
import { Icon } from './icons';

export function StoreAccountActions({ current }: { current: Session }) {
	const { d, href } = useStore();
	const menu = useRef<HTMLDetailsElement>(null);
	const studio = href(STUDIO);
	if (current.admin !== true) {
		return <Link className="action" href={studio}><Avatar account={current.account} /> {d.studio.title} <Icon name="arrow" /></Link>;
	}
	const close = () => { if (menu.current) menu.current.open = false; };
	return (
		<details className="store-account" ref={menu}>
			<summary className="action"><Avatar account={current.account} /> {d.studio.title} <Icon name="down" /></summary>
			<div>
				<Link href={studio} onClick={close}>{d.studio.title}</Link>
				<Link href={href(ADMIN)} onClick={close}>{d.admin.title}</Link>
			</div>
		</details>
	);
}

export function StoreHeader() {
	const { d, href } = useStore();
	const pathname = usePathname();
	const [current, setCurrent] = useState<Session | null | undefined>(undefined);
	useEffect(() => {
		let live = true;
		session().then(
			(value) => { if (live) setCurrent(value); },
			() => { if (live) setCurrent(null); },
		);
		return () => { live = false; };
	}, []);
	const studio = href(STUDIO);
	return (
		<div className="store-header">
			{current ? (
				<StoreAccountActions current={current} />
			) : current === null ? (
				<a className="action" href={signInTo(pathname || studio)}>{d.studio.signIn} <Icon name="arrow" /></a>
			) : null}
		</div>
	);
}
