// What a shared profile's link preview says: its title and description for the tags, and the
// figures its card (profile/[id]/opengraph-image.tsx) draws. Plain functions of the profile, so
// the page's metadata and its card always agree.

import { INTL_LOCALE, type Locale } from './i18n/config';
import { profilePhases } from './i18n/profile-charts';
import { countedProfileNoun, profileNumbers, unitsOf } from './i18n/profile';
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
/** A figure to write out. An uploaded file can hold any number, and past this one its digits would fill the preview. */
const figure = (v: unknown, or = 0) => Math.min(Math.max(0, finite(v, or)), 1e12);

/** How a language says it all. Numbers come written out, and each sentence brings the space before it. */
interface Words {
	comma: string;
	title: (tps: string, mean: string) => string;
	ticks: (count: number, n: string) => string;
	players: (count: number, n: string) => string;
	head: (length: string, players: string, version: string) => string;
	/** The phases that took the most time, largest first, each with its share. */
	shares: (phases: { name: string; share: string }[]) => string;
	slowest: (ms: string) => string;
}

const lowerList = (phases: { name: string; share: string }[]) => phases.map((ph) => `${ph.name.toLowerCase()} ${ph.share}`).join(', ');
const list = (phases: { name: string; share: string }[], between: string) => phases.map((ph) => `${ph.name} ${ph.share}`).join(between);

const WORDS: Record<Locale, Words> = {
	en: {
		comma: ', ',
		title: (tps, mean) => `Profile: ${tps} TPS, ${mean} ms a tick`,
		ticks: (count, n) => (count === 1 ? '1 tick' : `${n} ticks`),
		players: (count, n) => (count === 1 ? '1 player' : `${n} players`),
		head: (length, players, version) => `${length}${version && ` on ${version}`} with ${players}.`,
		shares: ([top, ...rest]) => ` ${top.name} took ${top.share} of the tick time${rest.length ? `, ${lowerList(rest)}` : ''}.`,
		slowest: (ms) => ` Slowest tick ${ms} ms.`,
	},
	zh: {
		comma: '，',
		title: (tps, mean) => `性能报告：${tps} TPS，每刻 ${mean} ms`,
		ticks: (_, n) => `${n} 刻`,
		players: (_, n) => `${n} 名玩家`,
		head: (length, players, version) => `${version && `${version}，`}${players}，${length}。`,
		shares: (phases) => `刻处理时间占比：${list(phases, '，')}。`,
		slowest: (ms) => `最慢的刻耗时 ${ms} ms。`,
	},
	ja: {
		comma: '、',
		title: (tps, mean) => `プロファイル: ${tps} TPS、1 ティックあたり ${mean} ms`,
		ticks: (_, n) => `${n} ティック`,
		players: (_, n) => `プレイヤー ${n} 人`,
		head: (length, players, version) => `${version && `${version}、`}${players}、${length}。`,
		shares: (phases) => `ティック処理時間の内訳: ${list(phases, '、')}。`,
		slowest: (ms) => `最も遅いティックは ${ms} ms。`,
	},
	es: {
		comma: ', ',
		title: (tps, mean) => `Perfil: ${tps} TPS, ${mean} ms por tick`,
		ticks: (count, n) => `${n} ${count === 1 ? 'tick' : 'ticks'}`,
		players: (count, n) => `${n} ${count === 1 ? 'jugador' : 'jugadores'}`,
		head: (length, players, version) => `${length}${version && ` en ${version}`} con ${players}.`,
		shares: (phases) => ` Tiempo de los ticks: ${lowerList(phases)}.`,
		slowest: (ms) => ` El tick más lento duró ${ms} ms.`,
	},
	pt: {
		comma: ', ',
		title: (tps, mean) => `Perfil: ${tps} TPS, ${mean} ms por tick`,
		ticks: (count, n) => `${n} ${count === 1 ? 'tick' : 'ticks'}`,
		players: (count, n) => `${n} ${count === 1 ? 'jogador' : 'jogadores'}`,
		head: (length, players, version) => `${length}${version && ` no ${version}`} com ${players}.`,
		shares: (phases) => ` Tempo dos ticks: ${lowerList(phases)}.`,
		slowest: (ms) => ` O tick mais lento levou ${ms} ms.`,
	},
	nb: {
		comma: ', ',
		title: (tps, mean) => `Profil · ${tps} TPS, ${mean} ms per tick`,
		ticks: (_, n) => `${n} tick`,
		players: (count, n) => `${n} ${count === 1 ? 'spiller' : 'spillere'}`,
		head: (length, players, version) => `${length}${version && ` i ${version}`} med ${players}.`,
		shares: (phases) => ` ${list(phases, ' · ')}.`,
		slowest: (ms) => ` Tregeste tick tok ${ms} ms.`,
	},
	pl: {
		comma: ', ',
		title: (tps, mean) => `Profil · ${tps} TPS, ${mean} ms na tick`,
		ticks: (count, n) => `${n} ${countedProfileNoun('pl', count, 'tick')}`,
		players: (count, n) => `${n} ${countedProfileNoun('pl', count, 'player')}`,
		head: (length, players, version) => `${length}${version && ` · ${version}`} · ${players}.`,
		shares: (phases) => ` ${list(phases, ' · ')}.`,
		slowest: (ms) => ` Najwolniejszy tick: ${ms} ms.`,
	},
	ru: {
		comma: ', ',
		title: (tps, mean) => `Профиль · ${tps} TPS, ${mean} мс за тик`,
		ticks: (count, n) => `${n} ${countedProfileNoun('ru', count, 'tick')}`,
		players: (count, n) => `${n} ${countedProfileNoun('ru', count, 'player')}`,
		head: (length, players, version) => `${length}${version && ` · ${version}`} · ${players}.`,
		shares: (phases) => ` ${list(phases, ' · ')}.`,
		slowest: (ms) => ` Самый долгий тик занял ${ms} мс.`,
	},
	de: {
		comma: ', ',
		title: (tps, mean) => `Profil · ${tps} TPS, ${mean} ms pro Tick`,
		ticks: (count, n) => (count === 1 ? '1 Tick' : `${n} Ticks`),
		players: (_, n) => `${n} Spieler`,
		head: (length, players, version) => `${length}${version && ` in ${version}`} · ${players}.`,
		shares: (phases) => ` ${list(phases, ' · ')}.`,
		slowest: (ms) => ` Langsamster Tick: ${ms} ms.`,
	},
	sv: {
		comma: ', ',
		title: (tps, mean) => `Profil · ${tps} TPS, ${mean} ms per tick`,
		ticks: (_, n) => `${n} tick`,
		players: (_, n) => `${n} spelare`,
		head: (length, players, version) => `${length}${version && ` i ${version}`} med ${players}.`,
		shares: (phases) => ` ${list(phases, ' · ')}.`,
		slowest: (ms) => ` Långsammaste tick tog ${ms} ms.`,
	},
};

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
function describe(head: string, phases: PhaseShare[], tail: string, locale: Locale): string {
	const { percent } = unitsOf(locale);
	for (let n = phases.length; n > 0; n--) {
		for (const name of ['label', 'short'] as const) {
			const where = WORDS[locale].shares(phases.slice(0, n).map((ph) => ({ name: ph[name], share: `${Math.round(ph.share * 100)}${percent}` })));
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
	const words = WORDS[locale];
	const { fixed } = profileNumbers(locale);
	const s = p.summary, sv = p.server;
	// the server sets any rate, 12.5 as well as 20, and the viewer shows it as set
	const rate = Number(Math.max(1, figure(sv?.tick_rate, 20)).toFixed(2)).toLocaleString(INTL_LOCALE[locale], { useGrouping: false });
	const tps = fixed(figure(s?.tps_avg), 1);
	const mean = fixed(figure(s?.mspt_mean), 1);
	const slowest = fixed(figure(s?.mspt_max), 1);
	const ticks = Math.round(figure(p.tick_count));
	const length = `${fmtDuration(figure(p.duration_ms), locale)}${words.comma}${words.ticks(ticks, fixed(ticks))}`;
	const version = sv?.mc_version ? `Minecraft ${sv.mc_version}` : '';
	const count = Math.round(figure(sv?.players));
	const who = words.players(count, fixed(count));
	const phases = phaseShares(p, locale);
	return {
		title: words.title(tps, mean),
		description: describe(words.head(length, who, version), phases, words.slowest(slowest), locale),
		tps,
		rate,
		mean,
		slowest,
		phases,
		facts: [version, who, length].filter(Boolean).join(' · '),
	};
}
