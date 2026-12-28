import Link from 'next/link';
import { cn } from '@/lib/cn';
import { INTL_LOCALE, localePath, type Locale } from '@/lib/i18n/config';
import { getServerDict } from '@/lib/i18n/server';
import { activeServers } from '@/lib/servers';

/**
 * How many Calcite servers are running, linked to how they're counted, beside the most at once on
 * each of the last days. Nothing without a count.
 */
export async function ActiveServers({ locale }: { locale: Locale }) {
	const servers = await activeServers();
	if (!servers) return null;
	const { active, days } = servers;
	const intl = INTL_LOCALE[locale];
	const d = getServerDict(locale).home.activeServers;
	const n0 = (v: number) => v.toLocaleString(intl);
	const date = (day: string) => new Date(day).toLocaleDateString(locale === 'en' ? 'en-GB' : intl, { day: 'numeric', month: 'long', timeZone: 'UTC' });
	const most = Math.max(...days.map((day) => day.most ?? 0));
	const highest = days.findIndex((day) => day.most === most);
	const last = days.length - 1;
	return (
		<section className="grid items-end gap-x-10 gap-y-8 rule-b px-(--gutter) py-8 md:py-12 lg:grid-cols-[1fr_2.2fr]">
			<Link href={localePath(locale, '/docs/configuration#heartbeat')} className="group w-fit">
				<b className="block font-display text-[clamp(88px,10.4vw,200px)] leading-[0.8] font-extrabold tracking-[-0.035em] tabular-nums">{n0(active)}</b>{' '}
				<span className="mt-5 block text-xl leading-tight group-hover:underline md:text-2xl">{d.words[new Intl.PluralRules(intl).select(active)] ?? d.words.other}</span>
			</Link>
			<figure>
				<ol className="flex h-40 items-stretch gap-1 md:h-60 md:gap-2">
					{days.map(({ day, most: n }, i) => (
						<li key={day} className="flex min-w-0 flex-1 flex-col justify-end">
							<span className="sr-only">{date(day)}: </span>
							{n !== null && (
								<>
									{/* A phone has room for the highest and the last. */}
									<span className={cn('mb-1 text-center font-mono text-[10px] leading-none whitespace-nowrap xl:text-xs', i !== highest && i !== last && 'max-md:sr-only')}>{n0(n)}</span>
									<span aria-hidden className="flex flex-col justify-end" style={{ height: `${(n / most) * 90}%` }}>
										<span className={cn('min-h-px flex-1', i === last ? 'bg-ink' : 'bg-(image:--q50)')} />
									</span>
								</>
							)}
						</li>
					))}
				</ol>
				<figcaption className="flex justify-between gap-4 rule-t pt-2 font-mono text-xs">
					<span aria-hidden>{date(days[0].day)}</span>
					<span className="text-center">{d.caption}</span>
					<span aria-hidden>{date(days[last].day)}</span>
				</figcaption>
			</figure>
		</section>
	);
}
