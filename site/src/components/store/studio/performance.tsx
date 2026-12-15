'use client';

// How a publisher's projects are doing, by UTC day over 7, 14 or 28 days, beside the period before.
// The numbers come from their uploads; downloads show once the directory counts them (CAL-1957).

import { useMemo, useState } from 'react';
import { fill } from '@/lib/i18n/store-en';
import { change, csv, daily, dates, DOWNLOADS, METRICS, PERIODS, split, timesOf, total, type Metric, type Period } from '@/lib/store/analytics';
import { utc } from '@/lib/store/admin';
import { number } from '@/lib/store/format';
import { Select } from '../parts';
import { useStore } from '../context';
import { Icon } from '../icons';
import { releaseState } from './project';
import { useStudio } from './shell';

export function Performance() {
	const { d, intl } = useStore();
	const s = d.studio;
	const a = s.analytics;
	const { uploads, projects } = useStudio();
	const [project, setProject] = useState('');
	const [metric, setMetric] = useState<Exclude<Metric, 'downloads'> | 'downloads'>('uploads');
	const [period, setPeriod] = useState<Period>(14);
	const [compare, setCompare] = useState(true);
	// The page's "today", fixed when it opens so the chart doesn't move while it's read.
	const [now] = useState(() => Math.floor(Date.now() / 1000));
	const list = useMemo(() => (uploads ?? []).filter((u) => !project || u.id === project), [uploads, project]);
	const series = useMemo(
		() => Object.fromEntries(METRICS.filter((m) => m !== 'downloads').map((m) => [m, daily(timesOf(m as Exclude<Metric, 'downloads'>, list), 2 * period, now)])),
		[list, period, now],
	) as Record<Exclude<Metric, 'downloads'>, number[]>;
	if (uploads === null) return null;

	const counted = metric !== 'downloads' || DOWNLOADS !== null;
	const chosen = metric === 'downloads' ? null : split(series[metric], period);
	const days = dates(period, now);
	const peak = Math.max(1, ...(chosen ? [...chosen.current, ...(compare ? chosen.previous : [])] : []));
	const events = list.filter((u) => u.published_at !== null && u.published_at > now - period * 86400).sort((x, y) => (y.published_at ?? 0) - (x.published_at ?? 0));

	const exported = () => {
		const header = [a.date, ...METRICS.filter((m) => m !== 'downloads').map((m) => a.metrics[m])];
		const rows = days.map((day, n) => [day, ...METRICS.filter((m) => m !== 'downloads').map((m) => split(series[m as Exclude<Metric, 'downloads'>], period).current[n])]);
		return `data:text/csv;charset=utf-8,${encodeURIComponent(csv(header, rows))}`;
	};

	return (
		<section className="insights">
			<div className="insight-tools">
				<Select
					label={a.project}
					value={project}
					options={[['', a.allProjects], ...projects.filter((p) => p.releases.length).map((p): [string, string] => [p.id, p.name])]}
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
					const here = m === 'downloads' ? null : split(series[m], period);
					const now = here ? total(here.current) : null;
					const delta = here ? change(total(here.current), total(here.previous)) : null;
					return (
						<button key={m} type="button" aria-pressed={metric === m} onClick={() => setMetric(m)}>
							<small>{a.metrics[m]}</small>
							<b>{now === null ? a.notCounted : number(intl, now)}</b>
							{compare && delta !== null && <small data-trend={delta < 0 ? 'down' : 'up'}>{fill(a.change, { n: `${delta > 0 ? '+' : ''}${delta}` })}</small>}
						</button>
					);
				})}
			</div>
			{counted && chosen ? (
				<figure className="chart" aria-label={fill(a.chart, { metric: a.metrics[metric], n: period })}>
					<div className="bars" style={{ gridTemplateColumns: `repeat(${period}, minmax(0, 1fr))` }}>
						{chosen.current.map((v, n) => (
							<span key={days[n]} title={`${days[n]}: ${number(intl, v)}`}>
								{compare && <i className="before" style={{ height: `${(chosen.previous[n] / peak) * 100}%` }} />}
								<i style={{ height: `${(v / peak) * 100}%` }} />
							</span>
						))}
					</div>
					<figcaption>
						<small>{days[0]}</small>
						{compare && (
							<small className="legend">
								<i /> {a.thisPeriod} <i className="before" /> {a.lastPeriod}
							</small>
						)}
						<small>{days[days.length - 1]}</small>
					</figcaption>
				</figure>
			) : (
				<p className="empty">{a.downloadsLater}</p>
			)}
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
