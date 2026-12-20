// The site's own pages, as search and link previews see them: each one's title, what it's about
// in under 160 characters, so a search result shows all of it, and its address. The page and its
// card (opengraph-image.tsx beside it) both read them from here.

import { PLUGIN_DOCS } from './site';

export const PAGES = {
	benchmarks: {
		path: '/benchmarks',
		title: 'Benchmarks',
		description: 'Worldgen, lighting, and client flight benchmarks against Pumpkin, Vanilla, Paper, and C2ME.',
	},
	plugins: {
		path: PLUGIN_DOCS,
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
