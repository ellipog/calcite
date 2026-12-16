// Where readers open a project page from, and the page views and saves the directory counts for
// it (CAL-2310). The requests carry no cookies, and none is sent when the browser asks not to be
// tracked.

export const SOURCES = ['search', 'browse', 'featured', 'direct'] as const;
export type Source = (typeof SOURCES)[number];

let next: Source | null = null;

/** Notes where the project page about to open was reached from. */
export const cameFrom = (source: Source) => void (next = source);

/** Where this project page was reached from: what `cameFrom` noted, once, and otherwise a link. */
export function arrivedFrom(): Source {
	const source = next ?? 'direct';
	next = null;
	return source;
}

/** Whether the browser asks not to be tracked, with Global Privacy Control or Do Not Track. */
export function untracked(nav: { doNotTrack?: string | null; globalPrivacyControl?: boolean }): boolean {
	return nav.globalPrivacyControl === true || nav.doNotTrack === '1';
}

function count(path: string, body: unknown) {
	if (untracked(navigator)) return;
	fetch(`/api/v1/listings/${path}`, {
		method: 'POST',
		credentials: 'omit',
		keepalive: true,
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify(body),
	}).catch(() => {});
}

export const countView = (id: string, source: Source) => count(`${encodeURIComponent(id)}/view`, { source });
export const countSave = (id: string) => count(`${encodeURIComponent(id)}/save`, {});
