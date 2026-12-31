import { NextResponse, type NextRequest } from 'next/server';
import { DEFAULT_LOCALE, isLocale, LOCALE_COOKIE, LOCALES, pickLocale } from '@/lib/i18n/config';

// Crawlers and link previewers always get the requested URL directly rather than an Accept-Language redirect.
const BOT_UA = /bot|crawler|spider|preview|facebookexternalhit|twitterbot|discordbot|slackbot|whatsapp|telegrambot|linkedinbot|curl|wget|lighthouse/i;

function isAssetOrSystem(pathname: string): boolean {
	if (
		pathname.startsWith('/_next') ||
		pathname.startsWith('/api') ||
		pathname.startsWith('/download/archive') ||
		pathname.startsWith('/brand-files') ||
		pathname.startsWith('/brand-guide') ||
		pathname.startsWith('/components')
	) {
		return true;
	}
	if (
		pathname === '/robots.txt' ||
		pathname === '/sitemap.xml' ||
		pathname === '/manifest.webmanifest' ||
		pathname === '/favicon.ico' ||
		pathname === '/icon.svg' ||
		pathname === '/apple-icon.png' ||
		pathname === '/opengraph-image' ||
		pathname.endsWith('/opengraph-image') ||
		pathname.includes('/opengraph-image-')
	) {
		return true;
	}
	return /\.(?:ico|png|jpg|jpeg|svg|webp|gif|woff2?|ttf|css|js|map|xml|txt|sh|ps1|webmanifest|webm)$/i.test(pathname);
}

/** Redirect using request.url as base so Next.js relativizes Location without leaking internal hosts. */
function redirectPath(request: NextRequest, pathname: string, search: string, status: 307 | 308): NextResponse {
	return NextResponse.redirect(new URL(pathname + search, request.url), status);
}

export function proxy(request: NextRequest) {
	const { pathname, search } = request.nextUrl;
	if (isAssetOrSystem(pathname)) return NextResponse.next();

	// Canonical English lives at /, not /en.
	if (pathname === '/en' || pathname.startsWith('/en/')) {
		return redirectPath(request, pathname.slice(3) || '/', search, 308);
	}

	// Non-default locale routes (/zh, /ja, /es, /pt, /nb) pass straight through.
	for (const l of LOCALES) {
		if (l !== DEFAULT_LOCALE && (pathname === `/${l}` || pathname.startsWith(`/${l}/`))) {
			return NextResponse.next();
		}
	}

	// Unprefixed path: check explicit user preference cookie first, then Accept-Language on first visit.
	const cookieVal = request.cookies.get(LOCALE_COOKIE)?.value;
	const ua = request.headers.get('user-agent') ?? '';
	const isBot = BOT_UA.test(ua);
	const accept = request.headers.get('accept') ?? '';
	const isDocument = request.method === 'GET' && !request.headers.has('next-router-prefetch') && (accept.includes('text/html') || accept === '*/*' || accept === '');

	if (!isBot && isDocument) {
		const target = isLocale(cookieVal) ? cookieVal : pickLocale(request.headers.get('accept-language'));
		if (target !== DEFAULT_LOCALE) {
			const dest = pathname === '/' ? `/${target}` : `/${target}${pathname}`;
			const res = redirectPath(request, dest, search, 307);
			// Prevent Cloudflare/CDNs from caching a per-visitor language redirect on the canonical English URL.
			res.headers.set('Cache-Control', 'private, no-store');
			res.headers.set('Vary', 'Cookie, Accept-Language');
			return res;
		}
	}

	// Internal rewrite to /en/... is handled by next.config.ts afterFiles.
	return NextResponse.next();
}

export const config = {
	matcher: ['/((?!_next/static|_next/image|api|download/archive|favicon\\.ico|icon\\.svg|apple-icon\\.png|robots\\.txt|sitemap\\.xml|manifest\\.webmanifest).*)'],
};
