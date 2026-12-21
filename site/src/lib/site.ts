// What the public site says about itself, in one place.

export const SITE = {
	name: 'calcite',
	title: 'calcite · a multithreaded Minecraft server written in Calx',
	description: 'A Minecraft server written from scratch in Calx that runs the world on every core and keeps players connected through restarts and crashes.',
	/** Where the site lives. Canonical links, the sitemap and link previews name it from any build,
	 *  so a preview deploy or a local one never passes for the site. */
	url: 'https://calcitemc.com',
	github: 'https://github.com/ellipog/calcite',
	discord: '/discord',
	/** GitHub Releases page holding dated nightlies (last 30 days) and maintenance builds. */
	releases: 'https://github.com/ellipog/calcite/releases',
	/** Stable latest-nightly archive proxy served by this site. */
	nightly: 'https://calcitemc.com/download/archive/',
	nightlyRelease: 'https://github.com/ellipog/calcite/releases',
	blob: 'https://github.com/ellipog/calcite/blob/main/',
	tree: 'https://github.com/ellipog/calcite/tree/main/',
	calx: 'https://calxlang.com',
	/** Aaen Studios, which makes Calcite and Calx. */
	studio: 'https://aaenz.no',
	calxInstall: 'https://calxlang.com/guide/install/',
	/** The home page's lead, which the README's banner (scripts/banner.tsx) sets beside the name too. */
	lead: 'A Minecraft server written from scratch in Calx. It runs the world on every core, updates without disconnecting anyone, and has players back in play a second after a crash.',
} as const;

export const NAV = [
	{ href: '/docs', label: 'Docs' },
	{ href: '/benchmarks', label: 'Benchmarks' },
	{ href: '/plugins', label: 'Plugins' },
	{ href: '/profile', label: 'Profiler' },
	{ href: '/download', label: 'Download' },
] as const;

export const PLUGIN_DOCS = '/docs/plugins';
export const PLUGIN_STORE = '/plugins';

/** Minecraft's usage guidelines ask for this on anything made for the game that isn't Mojang's. */
export const NOT_MOJANG = 'Not an official Minecraft product. Not approved by or associated with Mojang or Microsoft.';
