import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { GithubLive } from '@/components/site/github-live';
import { HourGrid } from '@/components/site/hour-grid';
import { ModelShare } from '@/components/site/model-share';
import { Band, PageHead, SectionHead, Stats } from '@/components/site/parts';
import { SpeedChart } from '@/components/site/speed-chart';
import { cn } from '@/lib/cn';
import { modelBands, modelName, type GithubNumbers } from '@/lib/github';
import { githubNumbers } from '@/lib/github-live';
import { t as tpl } from '@/lib/i18n/client-en';
import { INTL_LOCALE, isLocale, type Locale } from '@/lib/i18n/config';
import { getGithubDict, GITHUB } from '@/lib/i18n/github';
import { JsonLd, trail } from '@/lib/ld';
import { meta } from '@/lib/meta';
import { SITE } from '@/lib/site';

// Next may hand out a cached page once more after a change, so none is cached.
export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
	const { locale } = await params;
	if (!isLocale(locale)) return {};
	const g = getGithubDict(locale);
	return meta({ full: g.full, description: g.description, path: GITHUB, locale });
}

const MOST_MODELS = 5, MODEL_DAYS = 90;
// any week from a Monday, for the weekdays' names
const WEEK = ['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13'];

const date = (intl: string, d: string, o: Intl.DateTimeFormatOptions = { dateStyle: 'long' }) => new Date(`${d}T00:00:00Z`).toLocaleDateString(intl, { ...o, timeZone: 'UTC' });

export default async function Github({ params }: Props) {
	const { locale } = await params;
	if (!isLocale(locale)) notFound();
	const g = getGithubDict(locale);
	const now = await githubNumbers();
	return (
		<>
			<JsonLd things={[trail([[g.title, GITHUB]], locale)]} />
			<PageHead title={g.title} lead={<p>{now ? g.lead : g.away}</p>}>
				<a href={SITE.github} className="mt-10 inline-flex items-center gap-2 rule px-4 py-3 font-mono text-[14px] leading-none hover:bg-ink hover:text-paper hover:[border-style:solid]">
					{g.open} <span aria-hidden>↗</span>
				</a>
			</PageHead>
			<GithubLive version={now?.version ?? ''} />
			{now && <Numbers numbers={now.numbers} locale={locale} />}
		</>
	);
}

function Numbers({ numbers, locale }: { numbers: GithubNumbers; locale: Locale }) {
	const g = getGithubDict(locale);
	const intl = INTL_LOCALE[locale];
	const n0 = (v: number) => Math.round(v).toLocaleString(intl);
	const short = (d: string) => date(intl, d, { day: 'numeric', month: 'short' });
	const dayName = (d: string) => (d === numbers.today ? g.today : short(d));
	const unit = (v: number, u: 'minute' | 'hour') => v.toLocaleString(intl, { style: 'unit', unit: u, unitDisplay: 'short' });
	const time = (m: number) => (m < 60 ? unit(m, 'minute') : m % 60 === 0 ? unit(m / 60, 'hour') : `${unit(Math.floor(m / 60), 'hour')} ${unit(m % 60, 'minute')}`);
	const percent = (v: number) => v.toLocaleString(intl, { style: 'percent', maximumFractionDigits: 0 });

	const modelDays = numbers.models.slice(-MODEL_DAYS);
	const { bands, shares } = modelBands(modelDays, MOST_MODELS);
	const names = bands.map((m) => (m === null ? g.models.other : m === 'none' ? g.models.none : modelName(m)));
	const percents = shares.map((s) => s.map((v) => (v > 0 && v < 0.01 ? `<${percent(0.01)}` : percent(v))));
	const most = Math.max(...numbers.days.map((d) => d.merged), 1);
	const { ci } = numbers;
	const runs = ci.passed + ci.failed;

	return (
		<>
			<div className="wrap">
				<Stats
					bleed
					items={[
						{ label: g.merged, value: n0(numbers.merged), note: tpl(g.mergedNote, { date: date(intl, numbers.first) }) },
						{ label: g.week, value: n0(numbers.week.merged), note: tpl(g.weekNote, { n: n0(numbers.week.merged / 7) }) },
						{ label: g.wait, value: time(numbers.week.minutes), note: g.waitNote },
						{ label: g.people, value: n0(numbers.people.length), note: g.peopleNote },
					]}
				/>
			</div>

			<section id="models" className="wrap scroll-mt-16 pt-10 md:pt-14">
				<SectionHead split title={g.models.title} lead={<p>{g.models.lead}</p>} />
				<ModelShare
					names={names}
					days={modelDays.map((d, i) => ({ label: dayName(d.day), shares: shares[i] }))}
					percent={percents}
					label={`${g.models.title}, ${date(intl, modelDays[modelDays.length - 1].day)}: ${names.map((n, k) => `${n} ${percents[percents.length - 1][k]}`).join(', ')}`}
				/>
			</section>

			<Band id="days">
				<SectionHead title={g.days.title} />
				<ol className="flex h-[280px] items-end gap-[3px] pb-7 sm:gap-1.5">
					{numbers.days.map((d, i, all) => (
						<li key={d.day} title={`${dayName(d.day)}: ${n0(d.merged)}`} className="group relative flex h-full min-w-0 flex-1 flex-col items-center justify-end">
							<span className="mb-1.5 font-mono text-[11px] leading-none max-md:sr-only">{n0(d.merged)}</span>
							<i aria-hidden className={cn('block w-full shrink-0 border border-ink group-hover:bg-ink', d.day === numbers.today ? 'border-dashed tint-12' : 'tint-50')} style={{ height: `${(d.merged / most) * 88}%` }} />
							<span className={cn('absolute top-full right-0 pt-2 font-mono text-[11px] leading-none whitespace-nowrap', (all.length - 1 - i) % 7 !== 0 && 'sr-only')}>{dayName(d.day)}</span>
						</li>
					))}
				</ol>
			</Band>

			<Band id="speed">
				<SectionHead split title={g.speed.title} lead={<p>{g.speed.lead}</p>} />
				<div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_260px]">
					<SpeedChart
						days={numbers.speed.map((d) => ({ label: dayName(d.day), merge: d.merge, ci: d.ci }))}
						merge={g.speed.merge}
						ci={g.speed.ci}
						label={`${g.speed.title}: ${g.speed.ci} ${time(ci.minutes)}, ${g.speed.merge} ${time(numbers.week.minutes)}`}
					/>
					<dl className="grid content-start gap-8 sm:max-lg:grid-cols-2">
						{[
							[g.speed.pass, runs ? percent(ci.passed / runs) : '0', tpl(g.speed.passNote, { passed: n0(ci.passed), all: n0(runs) })],
							[g.speed.ci, time(ci.minutes), tpl(g.speed.typicalNote, { slow: time(ci.slow) })],
						].map(([name, value, note]) => (
							<div key={name}>
								<dt className="label leading-none">{name}</dt>
								<dd className="mt-3 mb-2.5 font-display text-[56px] leading-none font-extrabold tracking-[-0.035em] text-ink">{value}</dd>
								<dd className="max-w-[34ch] font-mono text-xs leading-normal">{note}</dd>
							</div>
						))}
					</dl>
				</div>
			</Band>

			<Band id="hours">
				<SectionHead split title={g.hours.title} lead={<p>{g.hours.lead}</p>} />
				<HourGrid
					hours={numbers.hours}
					weekdays={WEEK.map((d) => date(intl, d, { weekday: 'short' }))}
					less={g.hours.less}
					more={g.hours.more}
					cell={(d, h, n) => tpl(g.hours.cell, { weekday: date(intl, WEEK[d], { weekday: 'long' }), hour: String(h).padStart(2, '0'), n })}
				/>
			</Band>

			<Band id="contributors">
				<SectionHead
					title={`${g.contributors.title} (${n0(numbers.people.length)})`}
					more={
						<a href={`${SITE.blob}CONTRIBUTING.md`} className="link">
							{g.contributors.how}
						</a>
					}
				/>
				<ol className="grid grid-cols-1 gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
					{numbers.people.map((p) => (
						<li key={p.login} className="rule-b">
							<a href={`${SITE.github}/pulls?q=${encodeURIComponent(`is:pr is:merged author:${p.login}`)}`} className="group flex items-center gap-3.5 py-3">
								{/* eslint-disable-next-line @next/next/no-img-element */}
								<img src={`https://avatars.githubusercontent.com/u/${p.id}?s=80&v=4`} alt="" width={40} height={40} loading="lazy" referrerPolicy="no-referrer" className="size-10 border border-ink" />
								<b className="min-w-0 flex-1 truncate font-display text-lg leading-tight font-bold group-hover:underline">{p.login}</b>
								<span className="font-mono text-[15px] tabular-nums">{n0(p.merged)}</span>
							</a>
						</li>
					))}
				</ol>
			</Band>
		</>
	);
}
