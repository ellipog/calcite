import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { MarkdownLine } from '@/components/markdown';
import { PageNav } from '@/components/site/page-nav';
import { PageHead, SectionHead } from '@/components/site/parts';
import { Table } from '@/components/ui/feedback';
import { basaltComparison } from '@/lib/basalt';
import { DATA } from '@/lib/data';
import { t as tpl } from '@/lib/i18n/client-en';
import { CHECKED, COMPARE, getCompareDict } from '@/lib/i18n/compare';
import { INTL_LOCALE, isLocale, localePath, type Locale } from '@/lib/i18n/config';
import { getServerDict } from '@/lib/i18n/server';
import { article, JsonLd, trail } from '@/lib/ld';
import { inline, plain } from '@/lib/markdown';
import { SITE } from '@/lib/site';
import { meta } from '@/lib/meta';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
	const { locale } = await params;
	if (!isLocale(locale)) return {};
	const c = getCompareDict(locale);
	return meta({ full: c.full, description: c.description, path: COMPARE, locale });
}

/** A line of the page's text, with its links to this site kept in the reader's language. */
function Line({ text, locale }: { text: string; locale: Locale }) {
	return <MarkdownLine text={text.replace(/\]\((\/[^)]*)\)/g, (_, p: string) => `](${localePath(locale, p)})`)} path="README.md" />;
}

const Section = ({ children }: { children: React.ReactNode }) => (
	<section className="mt-16 nth-[2]:mt-0">
		<div className="rule-t pt-10">{children}</div>
	</section>
);

const THREADS = [1, 8, 32];

export default async function Compare({ params }: { params: Promise<{ locale: string }> }) {
	const { locale } = await params;
	if (!isLocale(locale)) notFound();
	const c = getCompareDict(locale);
	const intl = INTL_LOCALE[locale];
	const date = new Date(`${CHECKED}T12:00:00Z`).toLocaleDateString(intl === 'en-US' ? 'en-GB' : intl, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

	const W = DATA.worldgen, M = DATA.machine;
	const cps = (runs: readonly { threads: number; cps: number }[]) =>
		THREADS.map((n) => Math.round(runs.find((r) => r.threads === n)?.cps ?? NaN).toLocaleString(intl));
	const speeds: [string, readonly { threads: number; cps: number }[]][] = [
		['Calcite', W.runs],
		['Pumpkin', W.pumpkin],
		[c.speed.c2me, W.c2me],
		['Paper', W.paper],
		['Vanilla', W.vanilla],
	];

	const longest = Math.max(...basaltComparison.map(({ times }) => times[2]));
	const seconds = new Intl.NumberFormat(intl, { style: 'unit', unit: 'second', unitDisplay: 'short', minimumFractionDigits: 2, maximumFractionDigits: 2 });
	const CONTENTS = [
		['pick', c.picks.title],
		['table', c.table.title],
		['speed', c.speed.title],
		['basalt', c.basalt.title],
		['questions', c.questions.title],
	] as const;

	return (
		<>
			<JsonLd
				things={[
					trail([[c.title, COMPARE]], locale),
					article({ title: c.full, description: c.description, path: COMPARE, locale, modified: CHECKED }),
					{
						'@type': 'FAQPage',
						mainEntity: c.questions.items.map(({ q, a }) => ({
							'@type': 'Question',
							name: q,
							acceptedAnswer: { '@type': 'Answer', text: plain(inline(a)) },
						})),
					},
				]}
			/>
			<div className="wrap xl:grid xl:grid-cols-[200px_minmax(0,1fr)] xl:gap-x-16">
				<aside className="max-xl:hidden">
					<PageNav items={CONTENTS} className="mt-24" />
				</aside>
				<div className="min-w-0">
					<PageHead
						bare
						title={c.title}
						lead={
							<>
								<p>{c.lead}</p>
								<p className="mt-5 font-mono text-xs leading-normal">{tpl(c.checked, { date })}</p>
							</>
						}
					>
						<nav aria-label={getServerDict(locale).benchmarks.onThisPage} className="mt-10 flex flex-wrap gap-2 xl:hidden">
							{CONTENTS.map(([id, title]) => (
								<a key={id} href={`#${id}`} className="rule px-3 py-2 font-mono text-[13px] leading-none hover:bg-ink hover:text-paper hover:[border-style:solid]">
									{title}
								</a>
							))}
						</nav>
					</PageHead>

					<Section>
						<SectionHead id="pick" title={c.picks.title} />
						<div className="rule-t">
							{c.picks.items.map((p) => (
								<div key={p.want} className="grid gap-x-10 gap-y-3 py-6 not-last:rule-b lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
									<h3>
										<span className="block text-[15px] leading-snug text-(--read)">{p.want}</span>
										<span className="mt-1.5 block font-display text-[clamp(26px,2.4vw,36px)] leading-none font-extrabold tracking-title">
											<Line text={p.pick} locale={locale} />
										</span>
									</h3>
									<p className="max-w-[68ch] text-[17px] leading-[1.6]">
										<Line text={p.text} locale={locale} />
									</p>
								</div>
							))}
						</div>
					</Section>

					<Section>
						<SectionHead id="table" title={c.table.title} />
						<div className="overflow-x-auto">
							<Table
								stack
								className="leading-[1.4] sm:min-w-[860px] [&_tbody>tr>*]:align-top [&_tbody>tr>th]:font-semibold"
								columns={c.table.columns.map((label) => ({ label }))}
								rows={c.table.rows}
							/>
						</div>
					</Section>

					<Section>
						<SectionHead
							split
							id="speed"
							title={c.speed.title}
							lead={
								<p className="text-base leading-relaxed">
									<Line text={tpl(c.speed.text, { cpu: M.cpu, os: M.os })} locale={locale} />
								</p>
							}
						/>
						<Table
							className="max-sm:text-[13px]"
							columns={[{ label: c.speed.server }, ...THREADS.map((n) => ({ label: c.speed.threads(n), num: true }))]}
							rows={speeds.map(([name, runs]) => [name, ...cps(runs)])}
						/>
					</Section>

					<Section>
						<SectionHead
							split
							id="basalt"
							title={c.basalt.title}
							lead={
								<>
									<p><Line text={tpl(c.basalt.lead, { chunks: (1024).toLocaleString(intl), version: '26.4.1' })} locale={locale} /></p>
									<p className="mt-4 text-base">{c.basalt.note}</p>
								</>
							}
						/>
						<Table
							stack
							className="sm:table-fixed sm:[&_th]:break-words max-sm:[&_td]:whitespace-normal"
							columns={[{ label: c.speed.server }, ...[c.basalt.loaded, c.basalt.saved, c.basalt.exit].map((label) => ({ label, num: true }))]}
							rows={basaltComparison.map(({ server, times }) => [
								server,
								...times.map((ms, i) => (
									<span key={i} className="relative inline-block w-full pb-2 max-sm:w-auto max-sm:pb-0">
										{i === 2 && <span className="label mr-2 sm:hidden">{c.basalt.exit}</span>}
										{seconds.format(ms / 1000)}
										<span aria-hidden className="absolute bottom-0 left-0 h-1 bg-ink max-sm:hidden" style={{ width: `${(ms / longest) * 100}%` }} />
									</span>
								)),
							])}
						/>
						<p className="mt-5 max-w-[72ch] leading-relaxed">
							{c.basalt.scope}{' '}
							<a className="link" href={`${SITE.blob}bench/basalt.md`}>{c.basalt.method}</a>
						</p>
					</Section>

					<Section>
						<SectionHead id="questions" title={c.questions.title} />
						<div className="rule-t">
							{c.questions.items.map(({ q, a }) => (
								<div key={q} className="grid gap-x-10 gap-y-2 py-6 not-last:rule-b lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
									<h3 className="text-lg leading-snug font-semibold">{q}</h3>
									<p className="max-w-[68ch] text-[17px] leading-[1.6]">
										<Line text={a} locale={locale} />
									</p>
								</div>
							))}
						</div>
					</Section>
				</div>
			</div>
		</>
	);
}
