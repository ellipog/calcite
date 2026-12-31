import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { cache } from 'react';
import { Markdown, MarkdownLine } from '@/components/markdown';
import { PageHead, SectionHead } from '@/components/site/parts';
import { Callout } from '@/components/ui/feedback';
import { CodeBlock } from '@/components/ui/overlay';
import { routes } from '@/lib/docs';
import { buildPluginApi, buildProtocol, mb, releaseArchives, releaseDownloadBase, TARGET_LIST, targetAvailability, type ReleaseBuild } from '@/lib/downloads';
import { getClientDict } from '@/lib/i18n/client';
import { t } from '@/lib/i18n/client-en';
import { HTML_LANG, INTL_LOCALE, isLocale, localePath, type Locale } from '@/lib/i18n/config';
import { getServerDict } from '@/lib/i18n/server';
import { getVersionsDict } from '@/lib/i18n/versions';
import { JsonLd, trail, versionLd } from '@/lib/ld';
import { meta } from '@/lib/meta';
import { SITE } from '@/lib/site';
import { findVersion, versionNotes, versionPath } from '@/lib/versions';

// The locale layout says dynamicParams = false, so a version that comes out after the build is only
// found by a page drawn on each visit. What GitHub says is kept for five minutes (lib/releases.ts).
export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ locale: string; version: string }> };

const find = cache((version: string, locale: Locale) =>
	findVersion(version, (iso) =>
		iso ? new Date(iso).toLocaleDateString(locale === 'en' ? 'en-GB' : INTL_LOCALE[locale], { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : '',
	),
);

export async function generateMetadata({ params }: Params): Promise<Metadata> {
	const { locale, version } = await params;
	if (!isLocale(locale)) return {};
	const found = await find(version, locale);
	if (!found || !('page' in found)) return {};
	const d = getVersionsDict(locale);
	return meta({ full: t(d.full, { version }), description: t(d.description, { version }), path: versionPath(version), locale });
}

/** A line of the page's text, with its links to this site kept in the reader's language. */
function Line({ text, locale }: { text: string; locale: Locale }) {
	return <MarkdownLine text={text.replace(/\]\((\/[^)]*)\)/g, (_, p: string) => `](${localePath(locale, p)})`)} path="README.md" />;
}

const Section = ({ title, children, lang }: { title: string; children: React.ReactNode; lang?: string }) => (
	<section lang={lang} className="mt-16 rule-t pt-10">
		<SectionHead title={title} />
		{children}
	</section>
);

const TEXT = 'max-w-[68ch] text-[17px] leading-[1.6]';

export default async function Version({ params }: Params) {
	const { locale, version } = await params;
	if (!isLocale(locale)) notFound();
	const found = await find(version, locale);
	if (!found) notFound();
	const lp = (p: string) => localePath(locale, p);
	if ('moved' in found) redirect(lp(versionPath(found.moved)));

	const { page } = found;
	const { newest, nightly, stable } = page;
	const d = getVersionsDict(locale), sd = getServerDict(locale), dl = getClientDict(locale).downloads;
	const notes = versionNotes(version, locale);
	const title = t(d.title, { version });
	const outdated = page.support === 'current' || page.support === 'unknown' ? null : page.support;

	const build = (b: ReleaseBuild, name: string) => {
		const archives = releaseArchives(b);
		const protocol = buildProtocol(b), api = buildPluginApi(b);
		return (
			<div key={b.tag} className="grid gap-x-10 gap-y-4 py-6 not-last:rule-b lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
				<div>
					<h3 className="font-display text-[clamp(26px,2.4vw,36px)] leading-none font-extrabold tracking-title">{name}</h3>
					<p className="mt-3 font-mono text-xs leading-[1.8]">
						{[b.committedDate, protocol && t(d.protocol, { n: protocol }), api && t(d.pluginApi, { n: api })].filter(Boolean).join(' · ')}
						<br />
						<a href={b.htmlUrl} className="link">
							{b.tag}
						</a>
					</p>
				</div>
				<ul className="grid content-start gap-2 text-[15px] sm:grid-cols-2">
					{TARGET_LIST.filter((target) => targetAvailability(target, archives) === 'available').map((target) => {
						const size = b.nightly?.assets.find((a) => a.name === target.file)?.size;
						return (
							<li key={target.id}>
								<a href={releaseDownloadBase(b.tag) + target.file} className="link">
									{target.label}
								</a>
								{size ? <span className="ml-2 font-mono text-xs whitespace-nowrap">{mb(size)}</span> : null}
							</li>
						);
					})}
				</ul>
			</div>
		);
	};

	return (
		<>
			<JsonLd things={[trail([[title, versionPath(version)]], locale), versionLd({ page, title, description: t(d.description, { version }), locale })]} />
			<div className="wrap">
				<PageHead bare title={title} lead={page.support === 'current' && <p>{t(d.support.current, { version })}</p>} />
				{outdated && (
					<Callout strong title={outdated === 'lastStable' ? t(dl.stable, { version: stable[0].version }) : outdated === 'maintenance' ? dl.maintenanceOnly : dl.noLongerSupported}>
						<p>{t(d.support[outdated], { version, newest, stable: stable[0]?.version ?? '' })}</p>
						<Link href={lp(versionPath(newest))} className="link">
							{t(d.title, { version: newest })}
						</Link>
					</Callout>
				)}

				<Section title={t(d.builds, { version })}>
					<div className="rule-t">
						{nightly && build(nightly, nightly.kind === 'nightly' ? dl.nightly : d.fixes)}
						{stable[0] && build(stable[0], t(dl.stable, { version: stable[0].version }))}
						{!outdated && nightly && stable.length === 0 && <p className={`${TEXT} py-6`}>{t(d.noStable, { version })}</p>}
					</div>
					{stable.length > 1 && (
						<p className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-[15px]">
							{d.earlier}
							{stable.slice(1).map((r) => (
								<a key={r.tag} href={r.htmlUrl} className="link">
									{r.version}
								</a>
							))}
						</p>
					)}
					{!outdated && (
						<p className="mt-8 flex flex-wrap gap-x-8 gap-y-3 text-[15px]">
							<Link href={lp('/download')} className="link">
								{sd.download.title}
							</Link>
							{page.support === 'unknown' && (
								<a href={SITE.releases} className="link">
									{sd.download.nightlyOnGithub}
								</a>
							)}
							<Link href={lp('/docs/start')} className="link">
								{sd.download.gettingStarted}
							</Link>
						</p>
					)}
				</Section>

				{notes?.sections.map((s) => (
					<Section key={s.title} title={s.title} lang={notes.english && locale !== 'en' ? HTML_LANG.en : undefined}>
						<Markdown source={s.body} path={notes.path} routes={routes(locale)} sectionLinkAria={sd.docPage.sectionLinkAria} className="max-w-[76ch]" />
					</Section>
				))}

				<Section title={d.join}>
					<p className={TEXT}>
						<Line text={t(d.joinText, { version })} locale={locale} />
					</p>
				</Section>

				<Section title={t(d.upgrade, { version })}>
					<div className={`grid max-w-[76ch] gap-5 ${TEXT}`}>
						{page.support !== 'unsupported' && (
							<>
								{page.channel && (
									<>
										<p>{t(page.channel === 'nightly' ? d.onlyNightly : d.onlyStable, { version })}</p>
										<CodeBlock code={`update channel ${page.channel}`} />
									</>
								)}
								<p>{d.upgradeType}</p>
								<CodeBlock code={`upgrade ${version}`} />
								<p>
									<Line text={t(d.upgradeDoes, { version })} locale={locale} />
								</p>
							</>
						)}
						<p>
							<Line text={d.fromOthers} locale={locale} />
						</p>
					</div>
				</Section>

				<Section title={d.back}>
					<p className={TEXT}>
						<Line text={d.backText} locale={locale} />
					</p>
				</Section>

				{page.others.length > 0 && (
					<Section title={d.others}>
						<p className="flex flex-wrap gap-x-8 gap-y-3">
							{page.others.map((v) => (
								<Link key={v} href={lp(versionPath(v))} className="link">
									{t(d.title, { version: v })}
								</Link>
							))}
						</p>
					</Section>
				)}
			</div>
		</>
	);
}
