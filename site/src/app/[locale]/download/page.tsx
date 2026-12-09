import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Downloads } from '@/components/site/downloads';
import { Band, PageHead, SectionHead } from '@/components/site/parts';
import { Setup } from '@/components/site/setup/setup';
import { Callout } from '@/components/ui/feedback';
import { DATA } from '@/lib/data';
import { TARGET_LIST, type Nightly, type TargetId } from '@/lib/downloads';
import { t } from '@/lib/i18n/client-en';
import { INTL_LOCALE, isLocale, localePath } from '@/lib/i18n/config';
import { getServerDict } from '@/lib/i18n/server';
import { JsonLd, trail } from '@/lib/ld';
import { meta } from '@/lib/meta';
import { SITE } from '@/lib/site';

export const revalidate = 3600;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
	const { locale } = await params;
	if (!isLocale(locale)) return {};
	const p = getServerDict(locale).pages.download;
	return meta({ title: p.title, description: p.description, path: '/download', locale });
}

async function nightly(): Promise<Nightly | null> {
	try {
		const r = await fetch(`${SITE.nightly}nightly.json`, { next: { revalidate: 3600 }, signal: AbortSignal.timeout(5000) });
		if (!r.ok) return null;
		return (await r.json()) as Nightly;
	} catch {
		return null;
	}
}

export default async function Download({ params }: { params: Promise<{ locale: string }> }) {
	const { locale } = await params;
	if (!isLocale(locale)) notFound();
	const sd = getServerDict(locale);
	const dl = sd.download;
	const lp = (p: string) => localePath(locale, p);
	const day = (iso: string) => new Date(iso).toLocaleDateString(locale === 'en' ? 'en-GB' : INTL_LOCALE[locale], { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

	const n = await nightly();
	const sizes: Partial<Record<TargetId, number>> = {};
	const available: TargetId[] | undefined = n ? [] : undefined;
	for (const target of TARGET_LIST) {
		const a = n?.assets.find((x) => x.name === target.file);
		if (a) {
			sizes[target.id] = a.size;
			available?.push(target.id);
		}
	}
	return (
		<>
			<JsonLd things={[trail([[sd.pages.download.title, '/download']], locale)]} />
			<PageHead
				title={dl.title}
				lead={
					<p>
						{dl.leadBefore}
						<Link href={lp('/docs/start')} className="link">
							{dl.leadLink}
						</Link>
						{dl.leadAfter}
					</p>
				}
			>
				<div className="mt-10 max-w-[72ch]">
					<Callout title={dl.devTitle} strong>
						{dl.devBefore}
						<Link href={lp('/docs#what-works-today')} className="link">
							{dl.devLink}
						</Link>
						{dl.devAfter}
					</Callout>
				</div>
			</PageHead>

			<section className="wrap mt-8">
				<Downloads nightly={n} />
				<p className="mt-6 max-w-[72ch] text-[15px] leading-normal">
					{n ? (
						<>
							{dl.builtFrom}
							<a href={`${SITE.github}/commit/${n.commit}`} className="link font-mono text-sm">
								{n.commit.slice(0, 7)}
							</a>
							{t(dl.committedOn, { date: day(n.committed) })}
							<a href={`https://github.com/ellipog/calx/commit/${n.calx}`} className="link font-mono text-sm">
								{n.calx.slice(0, 7)}
							</a>
							{dl.withCalxAt}
						</>
					) : null}
					{dl.notesBefore}
					<a href={SITE.nightlyRelease} className="link">
						{dl.notesLink}
					</a>
					{dl.notesMid}
					<a href="#setup" className="link">
						{dl.notesSetupLink}
					</a>
					{dl.notesAfter}
				</p>
			</section>

			<Band id="setup">
				<SectionHead split title={dl.setupTitle} lead={<p>{dl.setupLead}</p>} />
				<Setup defaults={DATA.calciteProperties} sizes={sizes} available={available} />
			</Band>

			<Band>
				<SectionHead split title={dl.firstStartTitle} lead={<p>{dl.firstStartLead}</p>} />
				<div className="grid grid-cols-1 gap-5 md:grid-cols-3">
					{dl.cards.map(([title, text]) => (
						<div key={title} className="grid content-start gap-2 rule p-5">
							<h3 className="font-display text-lg leading-tight font-bold">{title}</h3>
							<p className="text-[15px] leading-normal">{text}</p>
						</div>
					))}
				</div>
			</Band>

			<Band>
				<SectionHead split title={dl.licenseTitle} lead={<p>{dl.licenseLead}</p>} />
			</Band>

			<section className="mt-24 rule-t">
				<div className="wrap flex flex-wrap gap-x-8 gap-y-3 pt-8">
					<Link href={lp('/docs/start')} className="link">
						{dl.gettingStarted}
					</Link>
					<a href={`${SITE.blob}LICENSE`} className="link">
						{dl.mitLicense}
					</a>
					<a href={SITE.nightlyRelease} className="link">
						{dl.nightlyOnGithub}
					</a>
				</div>
			</section>
		</>
	);
}
