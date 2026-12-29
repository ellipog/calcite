import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { DownloadSections } from '@/components/site/download-sections';
import { ToolLinks } from '@/components/site/tools/tool-page';
import { Disclosure } from '@/components/ui/feedback';
import { DATA } from '@/lib/data';
import { DEFAULT_RELEASE_LINE } from '@/lib/downloads';
import { t } from '@/lib/i18n/client-en';
import { INTL_LOCALE, isLocale, localePath } from '@/lib/i18n/config';
import { getForumDict } from '@/lib/i18n/forum';
import { getServerDict } from '@/lib/i18n/server';
import { getVersionsDict } from '@/lib/i18n/versions';
import { JsonLd, trail } from '@/lib/ld';
import { meta } from '@/lib/meta';
import { fetchMinecraftVersions, fetchReleaseCatalog, fetchReleases } from '@/lib/releases';
import { SITE } from '@/lib/site';
import { FORUM_BASE } from '@/lib/store/config';
import { versionPath } from '@/lib/versions';

export const revalidate = 300;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
	const { locale } = await params;
	if (!isLocale(locale)) return {};
	const p = getServerDict(locale).search.download;
	const version = DEFAULT_RELEASE_LINE.version;
	return meta({ full: t(p.title, { version }), description: t(p.description, { version }), path: '/download', locale });
}

export default async function Download({ params }: { params: Promise<{ locale: string }> }) {
	const { locale } = await params;
	if (!isLocale(locale)) notFound();
	const sd = getServerDict(locale);
	const dl = sd.download;
	const lp = (p: string) => localePath(locale, p);
	const day = (iso: string) =>
		iso ? new Date(iso).toLocaleDateString(locale === 'en' ? 'en-GB' : INTL_LOCALE[locale], { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : '';

	const [lines, releases, pages] = await Promise.all([fetchReleaseCatalog(day), fetchReleases(day), fetchMinecraftVersions()]);
	return (
		<>
			<JsonLd things={[trail([[sd.pages.download.title, '/download']], locale)]} />
			<div className="wrap">
				<header className="flex flex-wrap items-end justify-between gap-5 pt-10 pb-8 lg:pt-16">
					<h1 className="font-display text-[clamp(40px,7vw,112px)] leading-none font-extrabold tracking-display">{dl.title}</h1>
					<p className="max-w-[46ch] text-sm leading-normal">
						{dl.devBefore} <Link href={lp('/docs#what-works-today')} className="link">{dl.devLink}</Link>
					</p>
				</header>
				<DownloadSections lines={lines} releases={releases} defaults={DATA.calciteProperties} setupTitle={sd.home.setup} />
				<Disclosure big summary={dl.licenseTitle}>{dl.licenseLead}</Disclosure>
				<div className="flex flex-wrap gap-x-8 gap-y-3 pt-8">
					<Link href={lp('/docs/start')} className="link">
						{dl.gettingStarted}
					</Link>
					<Link href={lp(`${FORUM_BASE}?area=release`)} className="link">
						{getForumDict(locale).releaseLink}
					</Link>
					{pages?.versions.map(({ version }) => (
						<Link key={version} href={lp(versionPath(version))} className="link">
							{t(getVersionsDict(locale).title, { version })}
						</Link>
					))}
					<ToolLinks locale={locale} />
					<a href={`${SITE.blob}LICENSE`} className="link">
						{dl.mitLicense}
					</a>
					<a href={SITE.releases} className="link">
						{dl.nightlyOnGithub}
					</a>
				</div>
			</div>
		</>
	);
}
