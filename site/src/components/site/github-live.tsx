'use client';

// Has the page drawn again when its numbers change.

import { useRouter } from 'next/navigation';
import { useEffect, useRef } from 'react';

const AGAIN_MS = 10_000;

export function GithubLive({ version }: { version: string }) {
	const router = useRouter(), drawn = useRef(version);
	useEffect(() => {
		drawn.current = version;
	}, [version]);
	useEffect(() => {
		let changes: EventSource, id = 0;
		const open = () => {
			changes = new EventSource(`/api/github/changes?v=${encodeURIComponent(drawn.current)}`);
			changes.onmessage = (e) => {
				if (e.data !== drawn.current) router.refresh();
			};
			// a lost connection is opened again by the browser, but not one that got an error, as while the site restarts
			changes.onerror = () => {
				if (changes.readyState === EventSource.CLOSED) id = window.setTimeout(open, AGAIN_MS * (1 + Math.random()));
			};
		};
		open();
		return () => {
			clearTimeout(id);
			changes.close();
		};
	}, [router]);
	return null;
}
