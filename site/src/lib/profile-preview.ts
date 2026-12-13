// What a shared profile's link preview says: its title and description for the tags, and the
// figures its card (profile/[id]/opengraph-image.tsx) draws. Plain functions of the profile, so
// the page's metadata and its card always agree.

import { fmtDuration, PHASE_META, type CalciteProfile, type PhaseId } from '@/lib/profile-types';

export interface PhaseShare {
	label: string;
	/** Share of the profile's tick time, 0..1. */
	share: number;
}

export interface ProfilePreview {
	title: string;
	description: string;
	tps: string;
	rate: number;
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

export function phaseShares(p: CalciteProfile): PhaseShare[] {
	const rows = (p.phases ?? []).map((ph) => ({ id: ph.id, ns: Math.max(0, finite(ph.total_ns)) })).filter((r) => r.ns > 0);
	const total = rows.reduce((a, r) => a + r.ns, 0);
	if (total <= 0) return [];
	rows.sort((a, b) => b.ns - a.ns);
	return rows.slice(0, 3).map((r) => ({ label: PHASE_META[r.id as PhaseId]?.label ?? r.id, share: r.ns / total }));
}

export function profilePreview(p: CalciteProfile): ProfilePreview {
	const s = p.summary, sv = p.server;
	const rate = Math.max(1, Math.round(finite(sv?.tick_rate, 20)));
	const tps = finite(s?.tps_avg).toFixed(1);
	const mean = finite(s?.mspt_mean).toFixed(1);
	const slowest = finite(s?.mspt_max).toFixed(1);
	const ticks = Math.max(0, Math.round(finite(p.tick_count)));
	const length = `${fmtDuration(finite(p.duration_ms))}, ${ticks} ${ticks === 1 ? 'tick' : 'ticks'}`;
	const version = sv?.mc_version ? `Minecraft ${sv.mc_version}` : '';
	const who = players(Math.max(0, Math.round(finite(sv?.players))));
	const phases = phaseShares(p);
	const where = phases.length
		? ` ${phases[0].label} took ${pct(phases[0].share)} of the tick time${phases
				.slice(1)
				.map((ph) => `, ${ph.label.toLowerCase()} ${pct(ph.share)}`)
				.join('')}.`
		: '';
	const description = `${length}${version ? ` on ${version}` : ''} with ${who}.${where} Slowest tick ${slowest} ms.`;
	return {
		title: `Profile: ${tps} TPS, ${mean} ms a tick`,
		description,
		tps,
		rate,
		mean,
		slowest,
		phases,
		facts: [version, who, length].filter(Boolean).join(' · '),
	};
}
