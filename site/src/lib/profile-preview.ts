// What a shared profile's link preview says: its title and description for the tags, and the
// figures its card (profile/[id]/opengraph-image.tsx) draws. Plain functions of the profile, so
// the page's metadata and its card always agree.

import { INTL_LOCALE, spacesUnits, type Locale } from './i18n/config';
import { profilePhases } from './i18n/profile-charts';
import { profileNumbers } from './i18n/profile';
import { fmtDuration, type CalciteProfile, type PhaseId } from '@/lib/profile-types';

export interface PhaseShare {
	label: string;
	/** The viewer's short name for the phase, for when the full label doesn't fit. */
	short: string;
	/** Share of the profile's tick time, 0..1. */
	share: number;
}

export interface ProfilePreview {
	title: string;
	/** 160 characters or less, always ending with the slowest tick. */
	description: string;
	tps: string;
	/** The target tick rate as the server set it: "20", "12.5". */
	rate: string;
	mean: string;
	slowest: string;
	/** The three phases that took the most time, largest first. */
	phases: PhaseShare[];
	/** Minecraft version, players, length: the line under the card's title. */
	facts: string;
}

const finite = (v: unknown, or = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : or);
const pct = (share: number) => `${Math.round(share * 100)}%`;
const players = (n: number) => (n === 1 ? '1 player' : `${n} players`);

export function phaseShares(p: CalciteProfile, locale: Locale = 'en'): PhaseShare[] {
	const rows = (p.phases ?? []).map((ph) => ({ id: ph.id, ns: Math.max(0, finite(ph.total_ns)) })).filter((r) => r.ns > 0);
	const total = rows.reduce((a, r) => a + r.ns, 0);
	if (total <= 0) return [];
	rows.sort((a, b) => b.ns - a.ns);
	return rows.slice(0, 3).map((r) => {
		const m = profilePhases(locale)[r.id as PhaseId];
		return { label: m?.label ?? r.id, short: m?.short ?? r.id, share: r.ns / total };
	});
}

/** The longest description a search result or chat app shows whole. */
const MAX_DESCRIPTION = 160;

// Where the tick time went, as long as it fits: every phase by its full label, then by its short
// one, then one phase fewer, down to none. The slowest tick always stays.
function describe(head: string, phases: PhaseShare[], tail: string, nb: boolean): string {
	for (let n = phases.length; n > 0; n--) {
		for (const name of [(ph: PhaseShare) => ph.label, (ph: PhaseShare) => ph.short]) {
			const shown = phases.slice(0, n);
			const where = nb
				? ` ${shown.map((ph) => `${name(ph)} ${Math.round(ph.share * 100)} %`).join(' · ')}.`
				: ` ${name(shown[0])} took ${pct(shown[0].share)} of the tick time${shown
				.slice(1)
				.map((ph) => `, ${name(ph).toLowerCase()} ${pct(ph.share)}`)
				.join('')}.`;
			const d = `${head}${where}${tail}`;
			if (d.length <= MAX_DESCRIPTION) return d;
		}
	}
	const d = `${head}${tail}`;
	if (d.length <= MAX_DESCRIPTION) return d;
	// only a version string far longer than any real one gets here
	return `${head.slice(0, MAX_DESCRIPTION - tail.length - 1).trimEnd()}…${tail}`;
}

export function profilePreview(p: CalciteProfile, locale: Locale = 'en'): ProfilePreview {
	// Norwegian and Swedish describe a profile alike: grouped numbers, `%` after a space, `tick` for one or more.
	const nb = spacesUnits(locale);
	const swedish = locale === 'sv';
	const fixed = nb ? profileNumbers(locale).fixed : (v: number, digits = 0) => v.toFixed(digits);
	const s = p.summary, sv = p.server;
	// the server sets any rate, 12.5 as well as 20, and the viewer shows it as set
	const rate = Number(Math.max(1, finite(sv?.tick_rate, 20)).toFixed(2)).toLocaleString(nb ? INTL_LOCALE[locale] : 'en-US', { useGrouping: false });
	const tps = fixed(finite(s?.tps_avg), 1);
	const mean = fixed(finite(s?.mspt_mean), 1);
	const slowest = fixed(finite(s?.mspt_max), 1);
	const ticks = Math.max(0, Math.round(finite(p.tick_count)));
	const length = `${fmtDuration(finite(p.duration_ms), locale)}, ${nb ? fixed(ticks) : ticks} ${nb || ticks === 1 ? 'tick' : 'ticks'}`;
	const version = sv?.mc_version ? `Minecraft ${sv.mc_version}` : '';
	const count = Math.max(0, Math.round(finite(sv?.players)));
	const who = swedish ? `${fixed(count)} spelare` : nb ? `${fixed(count)} ${count === 1 ? 'spiller' : 'spillere'}` : players(count);
	const phases = phaseShares(p, locale);
	const description = nb
		? describe(`${length}${version ? ` i ${version}` : ''} med ${who}.`, phases, swedish ? ` Långsammaste tick tog ${slowest} ms.` : ` Tregeste tick tok ${slowest} ms.`, true)
		: describe(`${length}${version ? ` on ${version}` : ''} with ${who}.`, phases, ` Slowest tick ${slowest} ms.`, false);
	return {
		title: nb ? `Profil · ${tps} TPS, ${mean} ms per tick` : `Profile: ${tps} TPS, ${mean} ms a tick`,
		description,
		tps,
		rate,
		mean,
		slowest,
		phases,
		facts: [version, who, length].filter(Boolean).join(' · '),
	};
}
