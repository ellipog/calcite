import type { NextConfig } from 'next';
import { PHASE_DEVELOPMENT_SERVER } from 'next/constants';
import { LOCALES, localePath } from './src/lib/i18n/config';

/** A mod port's page was under /ports once. The share picture of /ports itself stays there. */
const portRedirect = (fromBase: string, toBase: string) => ({ source: `${fromBase}/ports/:id((?!opengraph-image(?:/|$))[^/]+)/:path*`, destination: `${toBase}/:id/:path*`, permanent: true });

const storeRedirects = (fromBase: string, toBase: string) => [
	{ source: fromBase, destination: toBase, permanent: true },
	{ source: `${fromBase}/plugins`, destination: toBase, permanent: true },
	{ source: `${fromBase}/plugins/:path+`, destination: `${toBase}/:path+`, permanent: true },
	portRedirect(fromBase, toBase),
	{ source: `${fromBase}/:path+`, destination: `${toBase}/:path+`, permanent: true },
];

// The brand guide and the component sheet are internal: their files end in .internal.tsx, and
// that's only a page extension under `next dev`, or in a build made with CALCITE_INTERNAL=1. A
// production build doesn't see them at all, so they're not routes, not bundled, and 404.
export default function config(phase: string): NextConfig {
	const dev = phase === PHASE_DEVELOPMENT_SERVER;
	const internal = dev || process.env.CALCITE_INTERNAL === '1';
	return {
		pageExtensions: internal ? ['internal.tsx', 'tsx', 'ts'] : ['tsx', 'ts'],
		experimental: { globalNotFound: true },
		typescript: { tsconfigPath: dev ? 'tsconfig.dev.json' : 'tsconfig.json' },
		reactStrictMode: true,
		poweredByHeader: false,
		images: {
			// No image of this site's own goes through the optimizer. Without this it takes any address
			// here, and would hand out a plugin's share image past the staging password.
			localPatterns: [],
			remotePatterns: [{ protocol: 'https', hostname: 'calcite-media.aaen.studio', port: '', pathname: '/media/*', search: '' }],
			maximumRedirects: 0,
		},
		// The stylesheet stays a file. Next's experimental inlineCss saves the request the first paint
		// waits on, but puts the stylesheet in the HTML three times, once as <style> and twice in the
		// RSC payload: 104 KB of HTML became 328 KB, and on Lighthouse's mobile run the first paint
		// came 120 ms later and blocking time went from 24 to 123 ms.
		// Every page says not to be framed, sniffed or sent with full referrers, asks for no device
		// features, keeps HTTPS for the domain and its subdomains, and shares no window with another
		// site's. The content security policy holds what doesn't touch scripts: no plugins, no
		// <base>, forms only to this site and no framing. Restricting scripts would take a nonce for
		// Next's inline ones, which makes every page dynamic.
		async headers() {
			return [
				{
					source: '/:path*',
					headers: [
						{ key: 'X-Content-Type-Options', value: 'nosniff' },
						{ key: 'X-Frame-Options', value: 'DENY' },
						{ key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
						{ key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), interest-cohort=()' },
						{ key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
						{ key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
						{ key: 'Content-Security-Policy', value: "object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'" },
					],
				},
			];
		},
		async redirects() {
			return [
				{ source: '/roadmap', destination: '/', permanent: true },
				...storeRedirects('/en/store', '/plugins'),
				...LOCALES.flatMap((locale) => storeRedirects(localePath(locale, '/store'), localePath(locale, '/plugins'))),
				portRedirect('/en/plugins', '/plugins'),
				...LOCALES.map((locale) => portRedirect(localePath(locale, '/plugins'), localePath(locale, '/plugins'))),
				{ source: '/en/plugins/plugins', destination: '/plugins', permanent: true },
				{ source: '/en/plugins/plugins/:path+', destination: '/plugins/:path+', permanent: true },
				...LOCALES.flatMap((locale) => [
					{ source: localePath(locale, '/plugins/plugins'), destination: localePath(locale, '/plugins'), permanent: true },
					{ source: localePath(locale, '/plugins/plugins/:path+'), destination: localePath(locale, '/plugins/:path+'), permanent: true },
				]),
				{ source: '/discord', destination: 'https://discord.gg/NcmFHKeacQ', permanent: false },
			];
		},
		// Canonical English lives at / without a locale prefix; internally serve it from app/[locale]
		// via afterFiles rewrites so host binding (-H 127.0.0.1 vs Host: calcitemc.com) never turns
		// an internal rewrite into an external HTTP proxy hop.
		// The deployment's reverse proxy sends the browser's /api/v1 calls to the directory. Under
		// `next dev` there's no proxy, so they go to CALCITE_DIRECTORY_URL from here.
		async rewrites() {
			const directory = dev ? process.env.CALCITE_DIRECTORY_URL?.replace(/\/+$/, '') : undefined;
			return {
				beforeFiles: directory ? [{ source: '/api/v1/:path*', destination: `${directory}/api/v1/:path*` }] : [],
				afterFiles: [
					{ source: '/', destination: '/en' },
					{
						source: `/:path((?!(?:${LOCALES.join('|')}|api)(?:/|$)|_next(?:/|$)|download/archive(?:/|$)|docs-media(?:/|$)|brand-files(?:/|$)|brand-guide(?:/|$)|components(?:/|$)|opengraph-image(?:/|$)|install(?:-stable)?\\.(?:sh|ps1)$|llms(?:-full)?\\.txt$|robots\\.txt$|sitemap\\.xml$|manifest\\.webmanifest$|favicon\\.ico$|icon\\.svg$|apple-icon\\.png$).*)`,
						destination: '/en/:path',
					},
				],
			};
		},
		// site/ is its own project inside the calcite repo; don't look further up for a lockfile
		turbopack: { root: __dirname },
	};
}
