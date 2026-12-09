import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { DownloadSections } from '@/components/site/download-sections';
import { Band, PageHead, SectionHead } from '@/components/site/parts';
import { Callout } from '@/components/ui/feedback';
import { DATA } from '@/lib/data';
import { INTL_LOCALE, isLocale, localePath } from '@/lib/i18n/config';
import { getServerDict } from '@/lib/i18n/server';
import { JsonLd, trail } from '@/lib/ld';
import { meta } from '@/lib/meta';
import { fetchReleaseCatalog } from '@/lib/releases';
import { SITE } from '@/lib/site';

export const revalidate = 3600;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
	const { locale } = await params;
	if (!isLocale(locale)) return {};
	const p = getServerDict(locale).pages.download;
	return meta({ title: p.title, description: p.description, path: '/download', locale });
}

export default async function Download({ params }: { params: Promise<{ locale: string }> }) {
	const { locale } = await params;
	if (!isLocale(locale)) notFound();
	const sd = getServerDict(locale);
	const dl = sd.download;
	const lp = (p: string) => localePath(locale, p);
	const day = (iso: string) =>
		iso ? new Date(iso).toLocaleDateString(locale === 'en' ? 'en-GB' : INTL_LOCALE[locale], { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : '';

	const lines = await fetchReleaseCatalog(day);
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

			<DownloadSections
				lines={lines}
				defaults={DATA.calciteProperties}
				metaText={{
					builtFrom: dl.builtFrom,
					committedOn: dl.committedOn,
					withCalxAt: dl.withCalxAt,
					notesBefore: dl.notesBefore,
					notesLink: dl.notesLink,
					notesMid: dl.notesMid,
					notesSetupLink: dl.notesSetupLink,
					notesAfter: dl.notesAfter,
				}}
				setupHead={<SectionHead split title={dl.setupTitle} lead={<p>{dl.setupLead}</p>} />}
			/>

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
					<a href={SITE.releases} className="link">
						{dl.nightlyOnGithub}
					</a>
				</div>
			</section>
		</>
	);
}
