'use client';

import { useLocale } from '@/components/locale-provider';
import { duration } from '@/lib/pregen';

/** How long each server takes, as bars: the first is solid. */
export function PregenBars({ rows }: { rows: { name: string; seconds: number }[] }) {
	const { intl } = useLocale();
	const longest = Math.max(...rows.map((r) => r.seconds));
	return rows.map(({ name, seconds }, i) => (
		<div key={name} className="grid grid-cols-[5rem_1fr_minmax(5rem,auto)] items-center gap-3 text-sm">
			<b className="[overflow-wrap:anywhere]">{name}</b>
			<div className="rule-b">
				<div className={`h-4 min-w-px motion-safe:transition-[width] ${i ? 'bg-(image:--q50)' : 'bg-ink'}`} style={{ width: `${seconds * 100 / longest}%` }} />
			</div>
			<span className="text-right font-mono tabular-nums">{duration(seconds, intl)}</span>
		</div>
	));
}
