'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { session, signInTo } from '@/lib/store/admin';
import { STUDIO } from '@/lib/store/config';
import { useStore } from './context';
import { Icon } from './icons';

export function StoreHeader() {
	const { d, href } = useStore();
	const pathname = usePathname();
	const [signedIn, setSignedIn] = useState<boolean | null>(null);
	useEffect(() => {
		let live = true;
		session().then(
			(value) => { if (live) setSignedIn(Boolean(value)); },
			() => { if (live) setSignedIn(false); },
		);
		return () => { live = false; };
	}, []);
	const studio = href(STUDIO);
	return (
		<div className="store-header">
			{signedIn === true ? (
				<Link className="action" href={studio}>{d.studio.title} <Icon name="arrow" /></Link>
			) : signedIn === false ? (
				<a className="action" href={signInTo(pathname || studio)}>{d.studio.signIn} <Icon name="arrow" /></a>
			) : null}
		</div>
	);
}
