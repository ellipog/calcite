'use client';

// How a publisher's projects are doing, by UTC day over 7, 14 or 28 days, beside the period before:
// the directory's downloads, page views and saves of each project (CAL-2310), and their uploads.

import { useEffect, useMemo, useState } from 'react';
import { fill } from '@/lib/i18n/store-en';
import {
	activity,
	change,
	csv,
	daily,
	dailyActivity,
	dailyRate,
	dates,
	METRICS,
	PERIODS,
	points,
	rate,
	split,
	timesOf,
	total,
	viewsOf,
	type ActivityDay,
	type Metric,
	type Period,
} from '@/lib/store/analytics';
import { formatTimestamp } from '@/lib/store/admin';
import { number } from '@/lib/store/format';
import { labelOf } from '@/lib/store/studio';
import { SOURCES, type Source } from '@/lib/store/visits';
import { Select } from '../parts';
import { useStore } from '../context';
import { WorkHead } from '../workspace';
import { releaseState } from './project';
import { useStudio } from './shell';

const LONGEST = PERIODS[PERIODS.length - 1];

const percent = (intl: string, n: number) => new Intl.NumberFormat(intl, { style: 'percent', maximumFractionDigits: 1 }).format(n / 100);

export function Performance() {
	const { d, intl } = useStore();
	const s = d.studio;
	const a = s.analytics;
	const { uploads, projects, fail } = useStudio();
	const [rows, setRows] = useState<ActivityDay[] | null>(null);
	const [project, setProject] = useState('');
	const [metric, setMetric] = useState<Metric>('views');
	const [period, setPeriod] = useState<Period>(14);
	const [compare, setCompare] = useState(true);
	// The page's "today", fixed when it opens so the chart doesn't move while it's read.
	const [now] = useState(() => Math.floor(Date.now() / 1000));
	useEffect(() => {
		let live = true;
		activity(2 * LONGEST).then(
			(list) => live && setRows(list),
			(e: unknown) => live && fail(e),
		);
		return () => {
			live = false;
		};
	}, [fail]);
	const list = useMemo(() => (uploads ?? []).filter((u) => !project || u.id === project), [uploads, project]);
	const days = useMemo(() => (rows ?? []).filter((r) => !project || r.id === project), [rows, project]);
	const series = useMemo(() => {
		const n = 2 * period;
		const downloads = dailyActivity(days, (r) => r.downloads, n, now);
		const views = dailyActivity(days, viewsOf, n, now);
		const metrics: Record<Metric, number[]> = {
			downloads,
			views,
			saves: dailyActivity(days, (r) => r.saves, n, now),
			conversion: dailyRate(downloads, views),
			uploads: daily(timesOf('uploads', list), n, now),
			approvals: daily(timesOf('approvals', list), n, now),
			releases: daily(timesOf('releases', list), n, now),
		};
		const sources = Object.fromEntries(SOURCES.map((k) => [k, dailyActivity(days, (r) => r.views[k], n, now)])) as Record<Source, number[]>;
		return { metrics, sources };
	}, [days, list, period, now]);
	if (uploads === null || rows === null) return null;

	const shown = (m: Metric, v: number | null) => (v === null ? '-' : m === 'conversion' ? percent(intl, v) : number(intl, v));
	const summary = (m: Metric): { value: number | null; delta: number | null } => {
		const here = split(series.metrics[m], period);
		if (m !== 'conversion') return { value: total(here.current), delta: change(total(here.current), total(here.previous)) };
		const got = split(series.metrics.downloads, period);
		const seen = split(series.metrics.views, period);
		const value = rate(total(got.current), total(seen.current));
		return { value, delta: points(value, rate(total(got.previous), total(seen.previous))) };
	};
	const chosen = split(series.metrics[metric], period);
	const labels = dates(period, now);
	const top = ceiling(Math.max(1, ...chosen.current, ...(compare ? chosen.previous : [])));
	const traffic = SOURCES.map((k): [Source, number] => [k, total(split(series.sources[k], period).current)]).sort((x, y) => y[1] - x[1]);
	const viewed = total(traffic.map(([, n]) => n));
	const events = list.filter((u) => u.published_at !== null && u.published_at > now - period * 86400).sort((x, y) => (y.published_at ?? 0) - (x.published_at ?? 0));

	const exported = () => {
		const header = [a.date, ...METRICS.map((m) => a.metrics[m]), ...SOURCES.map((k) => a.sources[k])];
		const at = (values: number[], n: number) => split(values, period).current[n];
		const rowsOut = labels.map((day, n) => {
			const conversion = rate(at(series.metrics.downloads, n), at(series.metrics.views, n));
			return [
				day,
				...METRICS.map((m) => (m === 'conversion' ? (conversion === null ? '' : Number(conversion.toFixed(2))) : at(series.metrics[m], n))),
				...SOURCES.map((k) => at(series.sources[k], n)),
			];
		});
		return `data:text/csv;charset=utf-8,${encodeURIComponent(csv(header, rowsOut))}`;
	};

	const day = (ymd: string) => new Intl.DateTimeFormat(intl, { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${ymd}T00:00:00Z`));
	const said = (n: number) => `${day(labels[n])}: ${a.thisPeriod} ${shown(metric, chosen.current[n])}${compare ? `, ${a.lastPeriod} ${shown(metric, chosen.previous[n])}` : ''}`;
	// Every day has its bars; the days named under them are as many as fit.
	const every = period === 7 ? 1 : period === 14 ? 2 : 4;

	return (
		<>
			<WorkHead title={s.performance}>
				<Select
					label={a.project}
					value={project}
					options={[['', a.allProjects], ...projects.filter((p) => p.releases.length).map((p): [string, string] => [p.id, labelOf(p.id, projects)])]}
					onChange={setProject}
				/>
				<Select label={a.period} value={String(period)} options={PERIODS.map((n): [string, string] => [String(n), fill(a.days, { n })])} onChange={(v) => setPeriod(Number(v) as Period)} />
				<a className="btn" download="calcite-studio.csv" href={exported()}>
					{a.export}
				</a>
			</WorkHead>
			<div className="insights">
				<div className="metrics" role="group" aria-label={a.metric}>
					{METRICS.map((m) => {
						const { value, delta } = summary(m);
						const signed = delta === null ? '' : `${delta > 0 ? '+' : ''}${number(intl, delta)}`;
						return (
							<button key={m} type="button" aria-pressed={metric === m} onClick={() => setMetric(m)}>
								<span>{a.metrics[m]}</span>
								<b>{shown(m, value)}</b>
								<small data-trend={delta === null ? undefined : delta < 0 ? 'down' : 'up'}>{compare && delta !== null && fill(m === 'conversion' ? a.points : a.change, { n: signed })}</small>
							</button>
						);
					})}
				</div>
				<figure className="chart" aria-label={fill(a.chart, { metric: a.metrics[metric], n: period })}>
					<div className="chart-head">
						<h2>{a.metrics[metric]}</h2>
						{compare && (
							<span className="legend">
								<i /> {a.thisPeriod} <i className="before" /> {a.lastPeriod}
							</span>
						)}
						<label className="check">
							<input type="checkbox" checked={compare} onChange={(e) => setCompare(e.target.checked)} />
							{a.compare}
						</label>
					</div>
					<div className="plot">
						{[1, 0.5, 0].map((part) => (
							<span key={part} className="grid-line" style={{ bottom: `${part * 100}%` }}>
								{part === 0.5 && metric !== 'conversion' && top < 2 ? '' : shown(metric, top * part)}
							</span>
						))}
						<div className="bars" style={{ gridTemplateColumns: `repeat(${period}, minmax(0, 1fr))` }}>
							{chosen.current.map((v, n) => (
								<div key={labels[n]} className="day" tabIndex={0} role="img" aria-label={said(n)} data-side={n > period / 2 ? 'left' : undefined}>
									{compare && <i className="before" style={{ height: `${(chosen.previous[n] / top) * 100}%` }} />}
									<i style={{ height: `${(v / top) * 100}%` }} />
									<span className="tip">
										<b>{day(labels[n])}</b>
										<span>
											{a.thisPeriod} <b>{shown(metric, v)}</b>
										</span>
										{compare && (
											<span>
												{a.lastPeriod} <b>{shown(metric, chosen.previous[n])}</b>
											</span>
										)}
									</span>
								</div>
							))}
						</div>
					</div>
					<div className="days" aria-hidden="true" style={{ gridTemplateColumns: `repeat(${period}, minmax(0, 1fr))` }}>
						{labels.map((ymd, n) => (
							<span key={ymd}>{n % every === 0 && day(ymd)}</span>
						))}
					</div>
				</figure>
			</div>
			<div className="work-columns">
				<section>
					<h2>{a.traffic}</h2>
					<ul className="sources">
						{traffic.map(([k, n]) => (
							<li key={k}>
								<span>{a.sources[k]}</span>
								<b>{number(intl, n)}</b>
								<i style={{ width: `${viewed ? (n / viewed) * 100 : 0}%` }} />
							</li>
						))}
					</ul>
				</section>
				<section>
					<h2>{a.events}</h2>
					{events.length ? (
						<ul className="event-list">
							{events.map((u) => {
								const state = releaseState(u);
								return (
									<li key={u.sha256}>
										<b>{labelOf(u.id, projects)}</b> <span>v{u.version}</span>
										{state !== 'published' && (
											<small className="state" data-state={state}>
												{s.releaseStates[state]}
											</small>
										)}
										<small className="when">{formatTimestamp(intl, u.published_at ?? 0)}</small>
									</li>
								);
							})}
						</ul>
					) : (
						<p>{a.noEvents}</p>
					)}
				</section>
			</div>
		</>
	);
}

/** The first round number at or over `peak`, for the top of the chart. */
function ceiling(peak: number): number {
	const unit = 10 ** Math.floor(Math.log10(peak));
	return [1, 2, 4, 5, 10].map((n) => n * unit).find((n) => n >= peak) ?? peak;
}
