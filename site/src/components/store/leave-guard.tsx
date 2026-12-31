'use client';

// Asks before unsaved changes are left behind.

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useStore } from './context';
import { Prompt } from './studio/parts';

/** While `dirty`, a click on a link to another page here asks first, and leaving the site asks the
 *  browser's own question. `onDiscard` runs before the page changes. */
export function LeaveGuard({ dirty, onDiscard }: { dirty: boolean; onDiscard?: () => void }) {
	const { d } = useStore();
	const router = useRouter();
	const [leaving, setLeaving] = useState<string | null>(null);
	useEffect(() => {
		if (!dirty) return;
		const click = (e: MouseEvent) => {
			if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
			const a = e.target instanceof Element ? e.target.closest('a[href]') : null;
			if (!(a instanceof HTMLAnchorElement) || a.target || a.hasAttribute('download')) return;
			const to = new URL(a.href);
			if (to.origin !== location.origin || (to.pathname === location.pathname && to.search === location.search)) return;
			e.preventDefault();
			e.stopPropagation();
			setLeaving(to.pathname + to.search + to.hash);
		};
		const unload = (e: BeforeUnloadEvent) => e.preventDefault();
		addEventListener('click', click, true);
		addEventListener('beforeunload', unload);
		return () => {
			removeEventListener('click', click, true);
			removeEventListener('beforeunload', unload);
		};
	}, [dirty]);
	if (!leaving) return null;
	return (
		<Prompt
			title={d.studio.discardPrompt}
			keep={d.studio.keepEditing}
			act={d.studio.discard}
			onKeep={() => setLeaving(null)}
			onAct={() => {
				setLeaving(null);
				onDiscard?.();
				router.push(leaving);
			}}
		/>
	);
}
