'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { session, signInTo, type Account } from '@/lib/store/admin';
import { STUDIO } from '@/lib/store/config';
import { Avatar } from './avatar';
import { useStore } from './context';
import { Icon } from './icons';

export function StoreHeader() {
	const { d, href } = useStore();
	const pathname = usePathname();
	const [account, setAccount] = useState<Account | null | undefined>(undefined);
	useEffect(() => {
		let live = true;
		session().then(
			(value) => { if (live) setAccount(value?.account ?? null); },
			() => { if (live) setAccount(null); },
		);
		return () => { live = false; };
	}, []);
	const studio = href(STUDIO);
	return (
		<div className="store-header">
			{account ? (
				<Link className="action" href={studio}><Avatar account={account} /> {d.studio.title} <Icon name="arrow" /></Link>
			) : account === null ? (
				<a className="action" href={signInTo(pathname || studio)}>{d.studio.signIn} <Icon name="arrow" /></a>
			) : null}
		</div>
	);
}
