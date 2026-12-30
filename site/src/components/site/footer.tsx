import Link from 'next/link';
import { AaenMark } from '@/components/aaen-mark';
import { Mark } from '@/components/mark';
import { Ground } from '@/components/site/ground';
import { LangSwitcher } from '@/components/site/lang-switcher';
import { BRAND, getBrandDict } from '@/lib/i18n/brand';
import { getClientDict } from '@/lib/i18n/client';
import { COMPARE, getCompareDict } from '@/lib/i18n/compare';
import { DEFAULT_LOCALE, localePath, type Locale } from '@/lib/i18n/config';
import { getGithubDict, GITHUB } from '@/lib/i18n/github';
import { getServerDict } from '@/lib/i18n/server';
import { getToolsDict } from '@/lib/i18n/tools';
import { PLUGIN_STORE, SITE, TOOLS } from '@/lib/site';

// The links, split as the pages' heads are, then the ground across the whole window, standing on
// the bottom bar: a cut through a world, to bedrock, that can be mined (ground.tsx).
export function SiteFooter({ locale = DEFAULT_LOCALE }: { locale?: Locale }) {
	const d = getServerDict(locale);
	const c = getClientDict(locale);
	const tools = getToolsDict(locale);
	const nav = [
		{ href: localePath(locale, '/docs'), label: c.nav.docs },
		{ href: localePath(locale, '/benchmarks'), label: c.nav.benchmarks },
		{ href: localePath(locale, COMPARE), label: getCompareDict(locale).nav },
		{ href: localePath(locale, GITHUB), label: getGithubDict(locale).nav },
		{ href: localePath(locale, PLUGIN_STORE), label: c.nav.plugins },
		{ href: localePath(locale, '/profile'), label: c.nav.profiler },
		{ href: localePath(locale, TOOLS.motd), label: tools.motd.title },
		{ href: localePath(locale, TOOLS.properties), label: tools.properties.title },
		{ href: localePath(locale, TOOLS.pregen), label: tools.pregen.title },
		{ href: localePath(locale, '/download'), label: c.nav.download },
		{ href: localePath(locale, BRAND), label: getBrandDict(locale).title },
	];
	const out = [
		{ href: SITE.github, label: 'GitHub' },
		{ href: SITE.discord, label: 'Discord' },
		{ href: SITE.calx, label: d.footer.calxTheLanguage },
	];
	return (
		<footer className="mt-24 rule-t md:mt-32">
			<div className="wrap grid grid-cols-1 gap-10 py-14 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:gap-x-10">
				<div className="flex items-start gap-5">
					<Link href={localePath(locale, '/')} aria-label={c.nav.homeAria} className="shrink-0">
						<Mark size={64} cells={32} />
					</Link>
					<div className="grid min-w-0 justify-items-start gap-3">
						<p className="max-w-[34ch] text-[15px] leading-normal">{d.footer.blurb}</p>{' '}
						<LangSwitcher />
					</div>
				</div>{' '}
				<div className="grid grid-cols-2 gap-10">
					<nav aria-label={d.footer.theSite}>
						<p className="label mb-3">{d.footer.theSite}</p>{' '}
						<ul className="grid gap-2 text-[15px]">
							{nav.map((n) => (
								<li key={n.href}>
									<Link href={n.href} className="link">
										{n.label}
									</Link>{' '}
								</li>
							))}
						</ul>
					</nav>{' '}
					<nav aria-label={d.footer.elsewhere}>
						<p className="label mb-3">{d.footer.elsewhere}</p>{' '}
						<ul className="grid gap-2 text-[15px]">
							{out.map((n) => (
								<li key={n.href}>
									<a href={n.href} className="link">
										{n.label}
									</a>{' '}
								</li>
							))}
						</ul>
					</nav>
				</div>
			</div>
			<Ground />{' '}
			<div className="rule-t">
				<div className="wrap flex flex-wrap items-center justify-between gap-x-8 gap-y-2 py-6 font-mono text-xs leading-[1.6]">
					<a href={SITE.studio} className="inline-flex items-center gap-2">
						<AaenMark size={16} />
						<span className="link">{d.footer.aaenCredit}</span>
					</a>{' '}
					<p>{d.footer.licenseLine}</p>{' '}
					<p>{d.site.notMojang}</p>
				</div>
			</div>
		</footer>
	);
}
