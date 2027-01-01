// What the public site says about itself, in one place.

export const SITE = {
	name: 'calcite',
	title: 'Calcite: Minecraft Java server with full vanilla parity and plugins',
	description: 'A Minecraft: Java Edition server with full vanilla parity, written from scratch in Calx. On Linux and macOS, players stay connected through restarts and crashes.',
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
} as const;

export const PLUGIN_DOCS = '/docs/plugins';
export const PLUGIN_STORE = '/plugins';

/** The tools for people who run a server, any server: their pages, by their name in lib/i18n/tools.ts. */
export const TOOLS = { motd: '/minecraft-motd-editor', properties: '/server-properties-generator', pregen: '/pregeneration-calculator' } as const;

/** Minecraft's usage guidelines ask for this on anything made for the game that isn't Mojang's. */
export const NOT_MOJANG = 'Not an official Minecraft product. Not approved by or associated with Mojang or Microsoft.';
