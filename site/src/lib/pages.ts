// The site's own pages: each one's address, and its English title and description for the alt text of
// its card (opengraph-image.tsx beside it). The page and the card's own text come from `pages` in the
// server dictionaries (i18n/server-*.ts), so keep the English here in step with server-en.ts.

import { PLUGIN_DOCS } from './site';

export const PAGES = {
	benchmarks: {
		path: '/benchmarks',
		title: 'Benchmarks',
		description: 'World generation beside Pumpkin, vanilla, Paper and C2ME, light beside vanilla, and a real client joining and flying.',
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
