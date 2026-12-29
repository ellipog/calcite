// Merges by weekday and hour, each cell one level of the 8×8 matrix.

import { cn } from '@/lib/cn';

const TINTS = ['', 'tint-12', 'tint-25', 'tint-50', 'tint-75', 'bg-ink'];

/** `hours` is 7 × 24 counts, Monday first. */
export function HourGrid({ hours, weekdays, less, more, cell }: { hours: number[]; weekdays: string[]; less: string; more: string; cell: (weekday: number, hour: number, n: number) => string }) {
	const most = Math.max(...hours);
	const tint = (n: number) => TINTS[n === 0 ? 0 : Math.min(TINTS.length - 1, Math.ceil((n / most) * (TINTS.length - 1)))];
	return (
		<div>
			<table className="w-full table-fixed border-separate border-spacing-[2px] font-mono text-[11px] leading-none sm:border-spacing-1">
				<thead>
					<tr>
						<td className="w-9 sm:w-12" />
						{Array.from({ length: 24 }, (_, h) => (
							<th key={h} scope="col" className="overflow-visible pb-1.5 text-left font-normal whitespace-nowrap">
								<span className={cn(h % 6 !== 0 && 'sr-only')}>{String(h).padStart(2, '0')}</span>
							</th>
						))}
					</tr>
				</thead>
				<tbody>
					{weekdays.map((w, d) => (
						<tr key={w}>
							<th scope="row" className="text-left font-normal">
								{w}
							</th>
							{hours.slice(d * 24, d * 24 + 24).map((n, h) => (
								<td key={h} title={cell(d, h, n)} className={cn('h-6 border border-ink/25 p-0 hover:border-ink sm:h-9', tint(n))}>
									<span className="sr-only">{n}</span>
								</td>
							))}
						</tr>
					))}
				</tbody>
			</table>
			<p aria-hidden className="mt-4 flex items-center justify-end gap-1.5 font-mono text-[11px] leading-none">
				<span className="mr-1">{less}</span>
				{TINTS.map((t) => (
					<i key={t} className={cn('size-4 border border-ink/25', t)} />
				))}
				<span className="ml-1">{more}</span>
			</p>
		</div>
	);
}
