'use client';

// CI time and time to merge by day, on one scale in minutes.

import { useMemo } from 'react';
import { LineChart, type LineCfg } from '@/components/charts';
import { useLocale } from '@/components/locale-provider';

export interface SpeedDay {
	/** The day as it's shown. */
	label: string;
	merge: number;
	ci: number;
}

export function SpeedChart({ days, merge, ci, label }: { days: SpeedDay[]; merge: string; ci: string; label: string }) {
	const { intl } = useLocale();
	const cfg = useMemo<LineCfg>(() => {
		const min = (v: number) => v.toLocaleString(intl, { style: 'unit', unit: 'minute', unitDisplay: 'short' });
		const last = days.length - 1;
		const most = Math.max(1, ...days.map((d) => Math.max(d.merge, d.ci)));
		// at most four lines over the baseline, however slow the slowest day was
		let step = 15;
		while (most > step * 4) step *= 2;
		const top = Math.ceil(most / step) * step;
		return {
			x: [0, last],
			y: [0, top],
			xTicks: days.map((_, i) => i).filter((i) => (last - i) % 7 === 0),
			yTicks: Array.from({ length: top / step + 1 }, (_, i) => i * step),
			xFmt: (i) => days[i].label,
			yFmt: (v) => (v === top ? min(v) : `${v}`),
			series: [
				{ pts: days.map((d, i) => [i, d.ci] as const), area: 0.62, end: `<b>${ci}</b>` },
				{ pts: days.map((d, i) => [i, d.merge] as const), dotted: true, markers: true, end: merge },
			],
			// room for the longer name, so a phone's chart isn't narrower than it has to be
			endW: 18 + Math.max(...[ci, merge].map((n) => [...n].reduce((w, c) => w + (c > '⺀' ? 11 : 6.7), 0))),
			tip: (i, v) => `<b>${days[i].label}</b><br>${ci} ${min(v[0][1])}<br>${merge} ${min(v[1][1])}`,
		};
	}, [days, merge, ci, intl]);
	return <LineChart cfg={cfg} label={label} className="h-[340px]" />;
}
