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
import { utc } from '@/lib/store/admin';
import { number } from '@/lib/store/format';
import { directoryText } from '@/lib/store/safe';
import { SOURCES, type Source } from '@/lib/store/visits';
import { Select } from '../parts';
import { useStore } from '../context';
import { Icon } from '../icons';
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
	const peak = Math.max(1, ...chosen.current, ...(compare ? chosen.previous : []));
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

	return (
		<section className="insights">
			<div className="insight-tools">
				<Select
					label={a.project}
					value={project}
					options={[['', a.allProjects], ...projects.filter((p) => p.releases.length).map((p): [string, string] => [p.id, directoryText(p.name)])]}
					onChange={setProject}
				/>
				<Select label={a.period} value={String(period)} options={PERIODS.map((n): [string, string] => [String(n), fill(a.days, { n })])} onChange={(v) => setPeriod(Number(v) as Period)} />
				<label className="check">
					<input type="checkbox" checked={compare} onChange={(e) => setCompare(e.target.checked)} />
					{a.compare}
				</label>
				<a className="btn" download="calcite-studio.csv" href={exported()}>
					{a.export} <Icon name="download" />
				</a>
			</div>
			<div className="metrics" role="group" aria-label={a.metric}>
				{METRICS.map((m) => {
					const { value, delta } = summary(m);
					const signed = delta === null ? '' : `${delta > 0 ? '+' : ''}${number(intl, delta)}`;
					return (
						<button key={m} type="button" aria-pressed={metric === m} onClick={() => setMetric(m)}>
							<small>{a.metrics[m]}</small>
							<b>{shown(m, value)}</b>
							{compare && delta !== null && <small data-trend={delta < 0 ? 'down' : 'up'}>{fill(m === 'conversion' ? a.points : a.change, { n: signed })}</small>}
						</button>
					);
				})}
			</div>
			<figure className="chart" aria-label={fill(a.chart, { metric: a.metrics[metric], n: period })}>
				<div className="bars" style={{ gridTemplateColumns: `repeat(${period}, minmax(0, 1fr))` }}>
					{chosen.current.map((v, n) => (
						<span key={labels[n]} title={`${labels[n]}: ${shown(metric, v)}`}>
							{compare && <i className="before" style={{ height: `${(chosen.previous[n] / peak) * 100}%` }} />}
							<i style={{ height: `${(v / peak) * 100}%` }} />
						</span>
					))}
				</div>
				<figcaption>
					<small>{labels[0]}</small>
					{compare && (
						<small className="legend">
							<i /> {a.thisPeriod} <i className="before" /> {a.lastPeriod}
						</small>
					)}
					<small>{labels[labels.length - 1]}</small>
				</figcaption>
			</figure>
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
			<h2>{a.events}</h2>
			{events.length ? (
				<ul className="release-list">
					{events.map((u) => (
						<li key={u.sha256} className="release-row">
							<div className="row-head">
								<b>
									<code>{u.id}</code> v{u.version}
								</b>
								<small className="state" data-state={releaseState(u)}>
									{s.releaseStates[releaseState(u)]}
								</small>
								<small className="when">{utc(intl, u.published_at ?? 0)}</small>
							</div>
						</li>
					))}
				</ul>
			) : (
				<p>{a.noEvents}</p>
			)}
		</section>
	);
}
