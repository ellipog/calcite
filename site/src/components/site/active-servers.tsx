import Link from 'next/link';
import { INTL_LOCALE, localePath, type Locale } from '@/lib/i18n/config';
import { getServerDict } from '@/lib/i18n/server';
import { activeServers } from '@/lib/servers';

/** How many Calcite servers are running, linked to how they're counted. Nothing without a count. */
export async function ActiveServers({ locale }: { locale: Locale }) {
	const active = await activeServers();
	if (active === null) return null;
	const intl = INTL_LOCALE[locale];
	const words = getServerDict(locale).home.activeServers;
	return (
		<p className="mt-5">
			<Link href={localePath(locale, '/docs/configuration#heartbeat')} className="group inline-flex items-baseline gap-2.5">
				<b className="font-display text-[clamp(36px,3.2vw,60px)] leading-none font-extrabold tracking-[-0.035em] tabular-nums">{active.toLocaleString(intl)}</b>{' '}
				<span className="text-[clamp(18px,1.6vw,32px)] leading-tight tracking-tight group-hover:underline">{words[new Intl.PluralRules(intl).select(active)] ?? words.other}</span>
			</Link>
		</p>
	);
}
