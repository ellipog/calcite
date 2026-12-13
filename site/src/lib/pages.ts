// The site's own pages, as search and link previews see them: each one's title, what it's about
// in under 160 characters, so a search result shows all of it, and its address. The page and its
// card (opengraph-image.tsx beside it) both read them from here.

export const PAGES = {
	benchmarks: {
		path: '/benchmarks',
		title: 'Benchmarks',
		description: 'Worldgen, lighting, and client flight benchmarks against Vanilla, Paper, and C2ME.',
	},
	plugins: {
		path: '/plugins',
		title: 'Plugins',
		description: 'Native Calx and sandboxed WASM plugin API.',
	},
	download: {
		path: '/download',
		title: 'Download',
		description: 'Nightly builds for Windows, Linux, and macOS.',
	},
	profile: {
		path: '/profile',
		title: 'Profiler',
		description: 'Inspect Calcite tick timelines, flamegraphs, entity and block entity hotspots, chunk heatmaps, and lag spikes.',
	},
} as const;

/** What a link to one profile says when it shows none of its numbers: a private profile's are for
 *  whoever opens it first, and a gone one has none left. */
export const UNSHARED_PROFILE = {
	private: {
		title: 'Private profile',
		description: 'A Calcite server profile, private to the browser that opens it first and deleted when that tab closes. Its maker can share it for 24 hours.',
	},
	gone: {
		title: 'Profile gone',
		description: 'This Calcite server profile expired or was deleted. Shared profiles last 24 hours, and private ones go when their tab closes.',
	},
} as const;
