'use client';

import { useEffect, useRef } from 'react';
import { decode, type Setup } from '@/lib/setup/settings';

export function save(blob: Blob, name: string) {
	const a = document.createElement('a');
	a.href = URL.createObjectURL(blob);
	a.download = name;
	document.body.append(a);
	a.click();
	a.remove();
	setTimeout(() => URL.revokeObjectURL(a.href), 30_000);
}

/** Calls `open` once with the setup in the page's address, if it's a link to one (`encode`). */
export function useLinked(open: (s: Setup) => void) {
	const then = useRef(open);
	useEffect(() => {
		let live = true;
		const m = /^#setup=(.+)$/.exec(location.hash);
		const linked = m ? decode(m[1]) : null;
		if (linked) {
			queueMicrotask(() => {
				if (live) then.current(linked);
			});
		}
		return () => {
			live = false;
		};
	}, []);
}
