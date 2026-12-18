'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { STUDIO, tabPath, type Tab } from '@/lib/store/config';
import { CREATORS } from '@/lib/store/creators';
import { useStore } from './context';

export function BrowseNav({ tab, children }: { tab: Tab | 'creators'; children?: ReactNode }) {
	const { d, href } = useStore();
	const tabs = [
		['plugins', tabPath('plugins'), d.tabs.plugins],
		['ports', tabPath('ports'), d.tabs.ports],
		['creators', CREATORS, d.creators.title],
	] as const;
	return (
		<div className="shop-nav">
			<nav className="tabs" aria-label={d.tabs.label}>
				{tabs.map(([key, path, label]) => (
					<Link key={key} href={href(path)} prefetch={tab !== key} aria-current={tab === key ? 'page' : undefined}>{label}</Link>
				))}
				<Link href={href(STUDIO)}>{d.studio.publishPlugin}</Link>
			</nav>
			{children}
		</div>
	);
}
