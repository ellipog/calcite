'use client';

// The profile page's sections: the landing, the link's lifecycle, the summary and its tick budget,
// the findings, the A/B comparison, and the tabs below the timeline.

import { useMemo, useRef, useState, type ReactNode } from 'react';
import { useLocale } from '@/components/locale-provider';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/overlay';
import { t as tpl } from '@/lib/i18n/client-en';
import { profileNoun, profileNumbers, profileText, profileTickTotal, unitsOf } from '@/lib/i18n/profile';
import { profilePhases } from '@/lib/i18n/profile-charts';
import { chunkLabel, poolLabel, runText, waitLabel } from '@/lib/i18n/profile-run';
import { packetsText } from '@/lib/i18n/profile-packets';
import { samplesText, type SamplesText } from '@/lib/i18n/profile-samples';
import { stepLabel, stepText } from '@/lib/i18n/profile-steps';

import { cn } from '@/lib/cn';
import { FLAG_AUTOSAVE, FLAG_JOURNAL, fmtDuration, fmtMs, fmtRam, shortId, tickCause, TICK_PHASE_IDS, type CalciteProfile, type DiagnosticFinding, type DiffRow, type PhaseId, type ProfileDiff, type ProfileMode, type ProfilePoolUse, type ProfileSample } from '@/lib/profile-types';
import { DataTable, Empty, Flag, Head, Meter, niceStep, PhaseBar, Search, Seg, Swatch, type Fill, type Fills } from './parts';

const ACCEPT = '.json,.zip,application/json,application/zip';
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
function usePanel() {
	const { locale, intl } = useLocale();
	const labels = profilePhases(locale);
	const phaseLabel = (id: string, fallback = id) => Object.hasOwn(labels, id) ? labels[id as PhaseId].label : fallback;
	const { milli, microSymbol } = unitsOf(locale);
	return { locale, intl, ui: profileText(locale), milli, microSymbol, phaseLabel, ...profileNumbers(locale) };
}

function useCopy() {
	const toast = useToast();
	const { dict } = useLocale();
	return (text: string) => void navigator.clipboard.writeText(text).then(() => toast(`${dict.code.copied} ${text}`));
}

/* ---- the landing ------------------------------------------------------------------------------ */

const COMMANDS = [
	{ cmds: ['/profile start 30s'], desc: 'start' },
	{ cmds: ['/profile stop'], desc: 'stop' },
	{ cmds: ['/profile stop --share'], desc: 'share' },
	{ cmds: ['/profile spikes'], desc: 'spikes' },
	{ cmds: ['/tps', '/mspt', '/health'], desc: 'stats' },
	{ cmds: ['--replay log.inputs --profile out.json'], desc: 'replay' },
] as const;

export function Landing({ onFile, onSample }: { onFile: (f: File) => void; onSample: () => void }) {
	const { dict } = useLocale();
	const t = dict.profileLanding;
	const copy = useCopy();
	const [over, setOver] = useState(false);
	const input = useRef<HTMLInputElement>(null);
	return (
		<div className="wrap pt-14 pb-20 md:pt-20 md:pb-28">
			<div className="grid gap-x-16 gap-y-14 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
				<div className="grid content-start gap-8 md:gap-10">
					<h1 className="font-display text-[clamp(52px,7vw,120px)] leading-[0.88] font-extrabold tracking-display [overflow-wrap:anywhere] [html:lang(ru)_&]:text-[clamp(28px,8vw,76px)] [html:lang(ru)_&]:leading-none">{dict.nav.profiler}</h1>
					<div
						onDragOver={(e) => {
							e.preventDefault();
							setOver(true);
						}}
						onDragLeave={(e) => {
							if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(false);
						}}
						onDrop={(e) => {
							e.preventDefault();
							setOver(false);
							const f = e.dataTransfer.files?.[0];
							if (f) onFile(f);
						}}
						className={cn('p-3 sm:p-4', over ? 'tint-50 march-16' : 'tint-12')}
					>
						<div className="grid gap-8 border border-ink bg-paper px-6 py-10 sm:px-10 sm:py-14">
							<div className="grid gap-4">
								<p className="font-display text-[clamp(28px,2.8vw,40px)] leading-none font-bold tracking-[-0.025em]">{over ? t.release : t.drop}</p>
								<p className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[13px]">
									<code>.calcite-profile.json</code>
									<span aria-hidden>·</span>
									<code>/perf .zip</code>
								</p>
							</div>
							<div className="grid auto-rows-fr gap-3 sm:grid-cols-2">
								<Button onClick={() => input.current?.click()}>{t.choose}</Button>
								<Button variant="secondary" onClick={onSample}>
									{t.sample}
								</Button>
							</div>
							<p className="rule-t pt-4 font-mono text-[12px] leading-normal">{t.privacy}</p>
						</div>
						<input
							ref={input}
							type="file"
							accept={ACCEPT}
							className="hidden"
							onChange={(e) => {
								const f = e.target.files?.[0];
								if (f) onFile(f);
								e.target.value = '';
							}}
						/>
					</div>
				</div>

				<section aria-labelledby="commands" className="lg:pt-[calc(clamp(52px,7vw,120px)*0.88_+_2.5rem)]">
					<Head id="commands" title={t.commands} />
					<dl className="grid">
						{COMMANDS.map((c) => (
							<div key={c.cmds[0]} className="grid gap-1.5 rule-b pt-3 pb-3.5 first:pt-0.5">
								<dt className="flex flex-wrap gap-x-3 gap-y-1">
									{c.cmds.map((cmd) => (
										<button
											key={cmd}
											type="button"
											onClick={() => copy(cmd)}
											aria-label={`${dict.code.copy} ${cmd}`}
											className="text-left font-mono text-[13px] leading-snug text-ink underline decoration-dotted decoration-1 underline-offset-[5px] hover:decoration-solid hover:decoration-2"
										>
											{cmd}
										</button>
									))}
								</dt>
								<dd className="text-[14px] leading-normal">{t[c.desc]}</dd>
							</div>
						))}
					</dl>
				</section>
			</div>
		</div>
	);
}

/* ---- the header ------------------------------------------------------------------------------- */

export function ProfileHeader({ profile, actions }: { profile: CalciteProfile; actions: ReactNode }) {
	const { dict, intl, locale } = useLocale();
	const sv = profile.server;
	const when = profile.created_at > 1e12 ? new Date(profile.created_at).toLocaleString(intl, { dateStyle: 'medium', timeStyle: 'short' }) : null;
	const meta = [
		`Minecraft ${sv.mc_version}`,
		`${sv.brand} ${sv.calcite_commit}${sv.calcite_tag ? ` (${sv.calcite_tag})` : ''}`,
		`${(profile.duration_ms / 1000).toLocaleString(intl, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} ${unitsOf(locale).second.trim()}`,
		tpl(dict.profileLanding.ticks, { n: profile.tick_count.toLocaleString(intl) }),
		when,
	].filter(Boolean);
	return (
		<div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
			<div className="min-w-0">
				<h1 className="font-display text-[clamp(44px,5.4vw,84px)] leading-[0.88] font-extrabold tracking-display">{dict.profileLanding.title}</h1>
				<p className="mt-4 flex flex-wrap gap-x-2.5 gap-y-1 font-mono text-[12px] leading-normal tabular-nums">
					{meta.map((m, i) => (
						<span key={i} className="inline-flex gap-2.5">
							{m}
							{i < meta.length - 1 && <span aria-hidden>·</span>}
						</span>
					))}
				</p>
			</div>
			<div className="flex flex-wrap gap-2">{actions}</div>
		</div>
	);
}

/** Where the profile lives and how long for: private and gone when its tab closes, shared for a day, or here only. */
export function Lifecycle({
	mode,
	isSample,
	path,
	expiresIn,
	busy,
	canDelete,
	onShare,
	onCopy,
	onDelete,
}: {
	mode: ProfileMode;
	isSample: boolean;
	path: string | null;
	expiresIn: string | null;
	busy: 'share' | 'delete' | null;
	canDelete: boolean;
	onShare: () => void;
	onCopy: () => void;
	onDelete: () => void;
}) {
	const { ui } = usePanel();
	return (
		<div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3 border border-ink px-4 py-3 sm:px-5">
			<span className="flex min-w-0 flex-1 basis-[22rem] items-center gap-3.5">
				<i aria-hidden className={cn('size-3.5 flex-none', mode === 'ephemeral' ? 'tile-ring march-8' : mode === 'shared' ? 'bg-ink' : 'border border-ink')} />
				<span className="min-w-0 text-[15px] leading-snug">
					{mode === 'ephemeral' && (
						<>
							<b className="font-bold">{ui.privateLink}</b> {ui.privateInfo}
						</>
					)}
					{mode === 'shared' && (
						<>
							<b className="font-bold">{ui.sharedLink}</b> {expiresIn ? tpl(ui.expires, { time: expiresIn }) : ui.lasts}
							{path && <code className="ml-2.5 font-mono text-[12px] break-all">{path}</code>}
						</>
					)}
					{mode === 'local' && (
						<>
							<b className="font-bold">{isSample ? ui.sample : ui.local}</b> {ui.localInfo}
						</>
					)}
				</span>
			</span>
			<span className="flex flex-wrap gap-2">
				{mode !== 'shared' && (
					<Button size="sm" busy={busy === 'share'} onClick={onShare}>
						{ui.share}
					</Button>
				)}
				{mode === 'shared' && path && (
					<Button size="sm" onClick={onCopy}>
						{ui.copyLink}
					</Button>
				)}
				{canDelete && (
					<Button size="sm" variant="secondary" busy={busy === 'delete'} onClick={onDelete}>
						{ui.remove}
					</Button>
				)}
			</span>
		</div>
	);
}

/* ---- the summary ------------------------------------------------------------------------------ */

export function Overview({ profile }: { profile: CalciteProfile }) {
	const { ui, locale, intl, fixed, percent, milli } = usePanel();
	const s = profile.summary, sv = profile.server;
	const rate = Math.max(1, sv.tick_rate || 20);
	const rateLabel = rate.toLocaleString(intl);
	const { second, minute } = unitsOf(locale);
	const budget = 1000 / rate;
	const [ramNum, ramUnit] = fmtRam(sv.rss_bytes, locale).split(' ');
	const over = profile.ticks.filter((t) => t.ns / 1e6 > budget).length;
	const chunks = sum(profile.dimensions.map((d) => d.loaded_chunks));
	const entities = sum(profile.dimensions.map((d) => d.entities));
	const kpis: { label: string; value: string; unit?: string; note: string }[] = [
		{ label: 'TPS', value: fixed(s.tps_avg, 1), unit: `/ ${rateLabel}`, note: `5${second} ${fixed(s.tps_5s, 1)} · 1${minute} ${fixed(s.tps_1m, 1)} · 5${minute} ${fixed(s.tps_5m, 1)}` },
		{ label: ui.avgMspt, value: fixed(s.mspt_mean, 2), unit: milli, note: `p50 ${fixed(s.mspt_p50, 2)} · p95 ${fixed(s.mspt_p95, 2)}` },
		{ label: ui.slowTick, value: fixed(s.mspt_max, 1), unit: milli, note: `p99 ${fixed(s.mspt_p99, 2)} · ${fixed(s.spike_count)} ${profileNoun(locale, s.spike_count, 'spike', s.spike_count === 1 ? ui.spike : ui.spikes)}` },
		{ label: ui.memory, value: ramNum, unit: ramUnit, note: `${fixed(sv.cpu_pct, 1)}${percent} CPU · ${sv.cpus} ${profileNoun(locale, sv.cpus, 'core', ui.cores)}` },
		{
			label: ui.players,
			value: `${sv.players}`,
			unit: `/ ${sv.max_players}`,
			note: `${fixed(chunks)} ${profileNoun(locale, chunks, 'chunk', ui.chunks)} · ${fixed(entities)} ${profileNoun(locale, entities, 'entity', ui.entitiesLower)}`,
		},
	];

	// The scale runs past the budget, and past the slowest tick unless that is far off, when its
	// marker waits at the end.
	const top = Math.max(budget * 1.25, Math.min(s.mspt_max * 1.06, budget * 3));
	const at = (v: number) => `${Math.min(100, (v / top) * 100)}%`;
	const step = niceStep(top / 5);
	const axis: number[] = [];
	for (let v = 0; v <= top + 1e-9; v += step) axis.push(v);
	const maxOff = s.mspt_max > top;
	const maxNear = Math.abs(Math.min(s.mspt_max, top) - budget) / top < 0.14;

	return (
		<section aria-label={ui.summary} className="mt-10 rule">
			<div className="grid grid-cols-2 lg:grid-cols-[1.35fr_1fr_1fr_1fr_1fr]">
				{kpis.map((k, i) => (
					<div key={k.label} className={cn('grid min-w-0 grid-rows-[auto_1fr_auto] px-5 py-5 lg:py-6', i === 0 && 'max-lg:col-span-2', i > 0 && 'max-lg:rule-t lg:rule-l', (i === 2 || i === 4) && 'max-lg:rule-l')}>
						<span className="label leading-none">{k.label}</span>
						<b className={cn('mt-4 mb-2.5 block self-end font-display leading-none font-extrabold tracking-[-0.035em] whitespace-nowrap tabular-nums', i === 0 ? 'text-[clamp(52px,5.2vw,84px)]' : 'text-[clamp(30px,2.7vw,46px)]')}>
							{k.value}
							{k.unit && <span className="ml-1.5 font-mono text-[13px] font-normal tracking-normal">{k.unit}</span>}
						</b>
						<span className="block font-mono text-[12px] leading-normal tabular-nums">{k.note}</span>
					</div>
				))}
			</div>

			<div className="rule-t px-5 pt-5 pb-5">
				<div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
					<span className="label leading-none">{ui.budget}</span>
					<span className="font-mono text-[12px] tabular-nums">
						{tpl(ui.budgetLine, { ms: fixed(budget), rate: rateLabel, percent: fixed(s.mspt_mean / budget * 100, 1) })}
					</span>
				</div>

				<div className="relative mt-9 h-8" role="img" aria-label={tpl(ui.budgetAlt, { mean: fixed(s.mspt_mean, 2), p99: fixed(s.mspt_p99, 2), slow: fixed(s.mspt_max, 1), budget: fixed(budget) })}>
					<i className="absolute inset-y-0 left-0 rule" style={{ width: at(budget) }} />
					<i className="absolute inset-y-0 right-0 tint-12" style={{ left: at(budget) }} />
					<i className="absolute inset-y-0 left-0 animate-line-in tint-50" style={{ width: at(s.mspt_p99) }} />
					<i className="absolute inset-y-0 left-0 animate-line-in bg-ink" style={{ width: at(s.mspt_mean), minWidth: 2 }} />
					<i className="absolute -top-2.5 -bottom-1.5 w-0.5 -translate-x-1/2 bg-ink" style={{ left: at(budget) }} />
					<span className="absolute -top-8 -translate-x-1/2 bg-ink px-1.5 py-[3px] font-mono text-[10px] leading-none whitespace-nowrap text-paper tabular-nums" style={{ left: at(budget) }}>
						{fixed(budget, 0)} {milli}
					</span>
					<i className={cn('absolute -top-1.5 -bottom-1.5 w-0.5 bg-ink', maxOff ? 'right-0' : '-translate-x-1/2')} style={maxOff ? undefined : { left: at(s.mspt_max) }} />
					{!maxNear && (
						<span
							className={cn('absolute -top-8 font-mono text-[10px] leading-none whitespace-nowrap tabular-nums', maxOff ? 'right-0' : '-translate-x-1/2')}
							style={maxOff ? undefined : { left: at(s.mspt_max) }}
						>
							{ui.slowest} {fixed(s.mspt_max, 1)}
							{maxOff && ' →'}
						</span>
					)}
				</div>
				<div aria-hidden className="relative mt-2.5 h-3 font-mono text-[10px] leading-none tabular-nums">
					{axis.map((v, i) => (
						<span key={v} className={cn('absolute top-0', i === 0 ? '' : (v / top) * 100 > 96 ? '-translate-x-full' : '-translate-x-1/2')} style={{ left: `${(v / top) * 100}%` }}>
							{Number.isInteger(v) ? v : fixed(v, 1)}
						</span>
					))}
				</div>

				<div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 font-mono text-[11px] leading-none tabular-nums">
					<span className="inline-flex items-center gap-1.5">
						<i className="inline-block size-2.5 bg-ink" /> {ui.mean} {fixed(s.mspt_mean, 2)} {milli}
					</span>
					<span className="inline-flex items-center gap-1.5">
						<i className="inline-block size-2.5 border border-ink tint-50" /> p99 {fixed(s.mspt_p99, 2)} {milli}
					</span>
					<span className="inline-flex items-center gap-1.5">
						<i className="inline-block h-2.5 w-0.5 bg-ink" /> {ui.slowest} {fixed(s.mspt_max, 1)} {milli}
					</span>
					<span className="inline-flex items-center gap-1.5">
						<i className="inline-block size-2.5 border border-ink tint-12" />
						{ui.over} {over > 0 ? <b className="bg-ink px-1 py-px font-normal text-paper">{fixed(over)}</b> : 0} {ui.of} {fixed(profile.ticks.length)} {profileTickTotal(locale, profile.ticks.length)}
					</span>
				</div>
			</div>
		</section>
	);
}

/* ---- findings --------------------------------------------------------------------------------- */

const SEVERITY: Record<DiagnosticFinding['severity'], string> = {
	high: 'bg-ink',
	medium: 'border border-ink tint-50',
	info: 'border border-ink',
};

export function Findings({ findings }: { findings: DiagnosticFinding[] }) {
	const { ui } = usePanel();
	const copy = useCopy();
	if (findings.length === 0) return null;
	return (
		<section aria-labelledby="findings" className="mt-14">
			<Head id="findings" title={ui.findings} className="mb-0" />
			<ol className="grid">
				{findings.map((f, i) => (
					<li key={i} className="grid grid-cols-[5.5rem_minmax(0,1fr)] items-baseline gap-x-5 gap-y-3 rule-b py-4 md:grid-cols-[6.5rem_minmax(0,1fr)_auto]">
						<span className="label flex items-center gap-2 leading-none">
							<i aria-hidden className={cn('inline-block size-2.5 flex-none translate-y-px', SEVERITY[f.severity])} />
							{ui[f.severity]}
						</span>
						<div className="min-w-0">
							<p className="font-display text-[17px] leading-snug font-bold tracking-[-0.01em]">{f.title}</p>
							<p className="mt-1 max-w-[78ch] text-[14px] leading-normal">{f.detail}</p>
						</div>
						{f.actionCmd && (
							<button
								type="button"
								onClick={() => copy(f.actionCmd!)}
								className="col-start-2 inline-flex items-baseline gap-2 justify-self-start rule px-3 py-2 text-left font-mono text-[12px] leading-none hover:[border-style:solid] md:col-start-3 md:justify-self-end"
							>
								<span className="label leading-none">{ui.copy}</span>
								{f.actionCmd}
							</button>
						)}
					</li>
				))}
			</ol>
		</section>
	);
}

/* ---- the A/B comparison ----------------------------------------------------------------------- */

function Diverge({ v, max }: { v: number; max: number }) {
	const { signed } = usePanel();
	const w = `${Math.min(50, (Math.abs(v) / (max || 1)) * 50)}%`;
	return (
		<span className="inline-flex items-center justify-end gap-2.5">
			<span className="relative inline-block h-2.5 w-20 flex-none">
				<i className="absolute -inset-y-0.5 left-1/2 w-px bg-ink" />
				{Math.abs(v) > 0.005 && <i className="absolute inset-y-0 bg-ink" style={v < 0 ? { right: '50%', width: w } : { left: '50%', width: w }} />}
			</span>
			<span className="min-w-[6.5ch] text-right">{signed(v)}</span>
		</span>
	);
}

function DeltaTable({ rows }: { rows: DiffRow[] }) {
	const { ui, phaseLabel, fixed, signed, percent } = usePanel();
	const max = Math.max(0.01, ...rows.map((r) => Math.abs(r.deltaMs)));
	return (
		<DataTable
			cols={[{ label: ui.name }, { label: ui.base, num: true }, { label: ui.compare, num: true }, { label: ui.change, num: true }, { label: '%', num: true }]}
			rows={rows.map((r) => ({
				key: r.key,
				cells: [phaseLabel(r.key, r.label), fixed(r.baseMs, 2), fixed(r.headMs, 2), <Diverge key="d" v={r.deltaMs} max={max} />, `${signed(r.pct, 1)}${percent}`],
			}))}
		/>
	);
}

export function Compare({ base, head, diff, onClose }: { base: CalciteProfile; head: CalciteProfile; diff: ProfileDiff; onClose: () => void }) {
	const { ui, fixed, signed, milli } = usePanel();
	const kpis = [
		{ label: ui.avgMspt, a: base.summary.mspt_mean, b: head.summary.mspt_mean, d: diff.msptMeanDelta, unit: milli, lower: true },
		{ label: 'p95 MSPT', a: base.summary.mspt_p95, b: head.summary.mspt_p95, d: diff.msptP95Delta, unit: milli, lower: true },
		{ label: ui.slowTick, a: base.summary.mspt_max, b: head.summary.mspt_max, d: diff.msptMaxDelta, unit: milli, lower: true },
		{ label: 'TPS', a: base.summary.tps_avg, b: head.summary.tps_avg, d: diff.tpsDelta, unit: 'TPS', lower: false },
	];
	return (
		<section aria-labelledby="compare" className="mt-14">
			<Head
				id="compare"
				title={ui.compare}
				note={
					<>
						{base.server.calcite_commit} <span aria-hidden>→</span>
						<span className="sr-only">{ui.against}</span> {head.server.calcite_commit}
					</>
				}
			>
				<Button size="sm" variant="secondary" onClick={onClose}>
					{ui.close}
				</Button>
			</Head>
			<div className="grid grid-cols-2 rule lg:grid-cols-4">
				{kpis.map((k, i) => {
					const flat = Math.abs(k.d) < 0.01;
					const better = !flat && (k.lower ? k.d < 0 : k.d > 0);
					return (
						<div key={k.label} className={cn('min-w-0 px-5 py-5', i > 0 && 'lg:rule-l', i % 2 === 1 && 'max-lg:rule-l', i >= 2 && 'max-lg:rule-t')}>
							<span className="flex items-center justify-between gap-3">
								<span className="label leading-none">{k.label}</span>
								{!flat && <Flag solid={better}>{better ? ui.better : ui.worse}</Flag>}
							</span>
							<b className="mt-3 mb-2.5 block font-display text-[clamp(30px,2.7vw,44px)] leading-none font-extrabold tracking-[-0.035em] whitespace-nowrap tabular-nums">
								{signed(k.d)}
								<span className="ml-1.5 font-mono text-[13px] font-normal tracking-normal">{k.unit}</span>
							</b>
							<span className="block font-mono text-[12px] leading-normal tabular-nums">
								{fixed(k.a, 2)} → {fixed(k.b, 2)}
							</span>
						</div>
					);
				})}
			</div>
			<div className="mt-10 grid items-start gap-x-12 gap-y-10 xl:grid-cols-2">
				<div className="min-w-0">
					<Head level={3} title={ui.phases} note={ui.msTick} />
					<DeltaTable rows={diff.phases} />
				</div>
				<div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-10">
					{diff.entities.length > 0 && (
						<div>
							<Head level={3} title={ui.entities} note={ui.largest} />
							<DeltaTable rows={diff.entities.slice(0, 12)} />
						</div>
					)}
					{diff.blockEntities.length > 0 && (
						<div>
							<Head level={3} title={ui.blocks} note={ui.largest} />
							<DeltaTable rows={diff.blockEntities.slice(0, 8)} />
						</div>
					)}
				</div>
			</div>
		</section>
	);
}

/* ---- entities, block entities and functions --------------------------------------------------- */

export function EntitiesPanel({ profile, ticks }: { profile: CalciteProfile; ticks: number }) {
	const { ui, fixed, percent, milli, microSymbol } = usePanel();
	const [kind, setKind] = useState<'entities' | 'be' | 'functions'>('entities');
	const [needle, setNeedle] = useState('');
	const [dimPick, setDimPick] = useState('all');
	const dims = useMemo(() => [...new Set([...profile.entities, ...profile.block_entities].map((r) => r.dim))], [profile]);
	const dim = dims.includes(dimPick) ? dimPick : 'all';
	const total = profile.summary.total_work_ns || sum(profile.phases.map((p) => p.total_ns)) || 1;
	const q = needle.trim().toLowerCase();

	const source = kind === 'entities' ? profile.entities : profile.block_entities;
	const rows = source.filter((r) => (dim === 'all' || r.dim === dim) && (!q || r.type.toLowerCase().includes(q) || r.dim.toLowerCase().includes(q)));
	const fns = profile.functions.filter((f) => !q || f.id.toLowerCase().includes(q));
	const shown = kind === 'functions' ? fns.length : rows.length;
	const of = kind === 'functions' ? profile.functions.length : source.length;
	const topShare = Math.max(0.001, ...(kind === 'functions' ? fns : rows).map((r) => (r.total_ns / total) * 100));
	const p95 = (kind === 'functions' ? profile.functions : source).some((r) => r.p95_ns !== undefined);
	const p95Col = p95 ? [{ label: <><span className="normal-case">{microSymbol}</span> <span className="normal-case">p95</span></>, num: true }] : [];
	const p95Cell = (ns: number | undefined) => p95 ? [ns === undefined ? '–' : fixed(ns / 1e3, 1)] : [];

	return (
		<div className="grid min-w-0 grid-cols-1 gap-5">
			<div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
				<Seg
					label={ui.kind}
					value={kind}
					onChange={setKind}
					options={[
						{ value: 'entities', label: `${ui.entities} ${profile.entities.length}` },
						{ value: 'be', label: `${ui.blocks} ${profile.block_entities.length}` },
						{ value: 'functions', label: `${ui.functions} ${profile.functions.length}` },
					]}
				/>
				<div className="flex w-full flex-wrap items-end gap-x-5 gap-y-3 sm:w-auto">
					{kind !== 'functions' && dims.length > 1 && (
						<label className="block">
							<span className="sr-only">{ui.dimension}</span>
							<select value={dim} onChange={(e) => setDimPick(e.target.value)} className="d-select rule py-2 pr-9 pl-3 font-mono text-[12px] leading-none text-ink">
								<option value="all">{ui.allDims}</option>
								{dims.map((d) => (
									<option key={d} value={d}>
										{shortId(d)}
									</option>
								))}
							</select>
						</label>
					)}
					<Search value={needle} onChange={setNeedle} label={ui.filter} placeholder={kind === 'functions' ? ui.filterFn : ui.filterEntity} />
				</div>
			</div>

			{(q || dim !== 'all') && shown > 0 && (
				<p className="font-mono text-[11px] leading-none tabular-nums">
					{shown} {ui.of} {of}
				</p>
			)}

			{kind === 'functions' ? (
				fns.length === 0 ? (
					<Empty>{profile.functions.length === 0 ? ui.noFunctions : ui.noMatchFn}</Empty>
				) : (
					<DataTable
						cols={[{ label: ui.fn }, { label: ui.shareTick, num: true }, { label: ui.msTick, num: true }, { label: <><span className="normal-case">{microSymbol}</span> {ui.perCall}</>, num: true }, ...p95Col, { label: ui.slow, num: true }, { label: ui.calls, num: true }]}
						rows={fns.map((f) => {
							const share = (f.total_ns / total) * 100;
							return {
								key: f.id,
								cells: [
									<span key="id" className="break-all">
										{f.id}
									</span>,
									<Meter key="m" value={share} max={topShare} label={`${fixed(share, 1)}${percent}`} />,
									<b key="ms" className="font-medium">
										{fixed(f.total_ns / 1e6 / ticks, 3)}
									</b>,
									fixed(f.calls > 0 ? f.total_ns / 1e3 / f.calls : 0, 1),
									...p95Cell(f.p95_ns),
									`${fixed(f.max_ns / 1e6, 2)} ${milli}`,
									fixed(f.calls),
								],
							};
						})}
					/>
				)
			) : rows.length === 0 ? (
				<Empty>{source.length === 0 ? kind === 'be' ? ui.noBlocks : ui.noEntities : ui.noMatch}</Empty>
			) : (
				<DataTable
					cols={[{ label: ui.type }, { label: ui.dimension }, { label: ui.shareTick, num: true }, { label: ui.msTick, num: true }, { label: ui.count, num: true }, { label: <><span className="normal-case">{microSymbol}</span> {ui.each}</>, num: true }, ...p95Col, { label: ui.slow, num: true }]}
					rows={rows.map((e) => {
						const share = (e.total_ns / total) * 100;
						return {
							key: `${e.dim}|${e.type}`,
							cells: [
								shortId(e.type),
								<span key="d" className="font-mono text-[12px]">
									{shortId(e.dim)}
								</span>,
								<Meter key="m" value={share} max={topShare} label={`${fixed(share, 1)}${percent}`} />,
								<b key="ms" className="font-medium">
									{fixed(e.total_ns / 1e6 / ticks, 3)}
								</b>,
								fixed(e.count),
								fixed(e.calls > 0 ? e.total_ns / 1e3 / e.calls : 0, 1),
								...p95Cell(e.p95_ns),
								e.max_ns > 0 ? `${fixed(e.max_ns / 1e6, 2)} ${milli}` : '–',
							],
						};
					})}
				/>
			)}
		</div>
	);
}

/* ---- spikes ----------------------------------------------------------------------------------- */

/** Which phase has which fill: the three biggest by name, the rest together. */
export function PhaseKey({ fills }: { fills: Fills }) {
	const { ui, phaseLabel } = usePanel();
	const by = (f: Fill) => TICK_PHASE_IDS.filter((id) => fills[id] === f);
	return (
		<p className="flex flex-wrap items-center gap-x-4 gap-y-2 font-mono text-[11px] leading-none">
			{([0, 1, 2] as Fill[]).map((f) =>
				by(f).map((id) => (
					<span key={id} className="inline-flex items-center gap-1.5">
						<Swatch fill={f} /> {phaseLabel(id)}
					</span>
				)),
			)}
			{by(3).length > 0 && (
				<span className="inline-flex items-center gap-1.5">
					<Swatch fill={3} /> {ui.rest}
				</span>
			)}
		</p>
	);
}

export function SpikesPanel({ profile, fills, onShow }: { profile: CalciteProfile; fills: Fills; onShow: (tick: number) => void }) {
	const { ui, locale, phaseLabel, fixed, milli } = usePanel();
	const { dict } = useLocale();
	const recorded = useMemo(() => new Set(profile.ticks.map((t) => t.t)), [profile.ticks]);
	if (profile.spikes.length === 0) return <Empty>{tpl(ui.noSpikes, { ms: fixed(profile.summary.spike_threshold_ms) })}</Empty>;
	const rate = Math.max(1, profile.server.tick_rate || 20);
	const budget = 1000 / rate;
	return (
		<div className="grid min-w-0 grid-cols-1 gap-5">
			<DataTable
				cols={[{ label: ui.tickHead }, { label: ui.took, num: true }, { label: ui.mostly }, { label: ui.split }, { label: ui.during }, { label: '', num: true }]}
				rows={profile.spikes.map((sp, i) => {
					const took = sp.ns / 1e6;
					const cause = tickCause(sp, profile.cpu?.processors);
					const steps = sp.steps?.slice(0, 3) ?? [];
					const waits = sp.waits?.filter((w) => w.ns * 10 >= sp.ns) ?? [];
					// What it did with chunks, not what was left.
					const chunks = profile.chunk_work?.flatMap((c, at) => (c.total !== undefined && sp.c?.[at] ? [`${chunkLabel(locale, c.id)}: ${fixed(sp.c[at])}`] : [])) ?? [];
					return {
						key: `${sp.t}-${i}`,
						cells: [
							<span key="t" className="grid gap-1 leading-none tabular-nums">
								<span>#{sp.t}</span>
								<span className="text-[11px]">{sp.t >= profile.first_tick ? `+${fixed((sp.t - profile.first_tick) / rate, 1)} ${unitsOf(locale).second.trim()}` : ui.before}</span>
							</span>,
							<span key="ms" className="inline-grid justify-items-end gap-1 leading-none">
								<b className="font-medium">{fixed(took, 1)} {milli}</b>
								<span className="text-[11px]">{tpl(ui.timesBudget, { n: fixed(took / budget, 1) })}</span>
							</span>,
							<span key="d" className="flex items-center gap-2 text-[14px] whitespace-nowrap">
								<Swatch fill={fills[sp.dominant as PhaseId] ?? 3} />
								{sp.plugin || xrayNamed(sp) || cause || steps.length > 0 || waits.length > 0 || chunks.length > 0 ? (
									<span className="grid gap-0.5">
										<span>{phaseLabel(sp.dominant)}</span>
										{cause && <b className="text-[12px] font-medium">{stepText(locale)[cause]}</b>}
										{steps.map((s) => (
											<span key={s.id} className="text-[12px] tabular-nums">
												{stepLabel(locale, s.id)}: {fmtMs(s.ns, locale)}
											</span>
										))}
										{waits.map((w) => (
											<span key={w.id} className="text-[12px] tabular-nums">
												{tpl(runText(locale).waitedFor, { what: waitLabel(locale, w.id) })}: {fmtMs(w.ns, locale)}
											</span>
										))}
										{chunks.length > 0 && <span className="text-[12px] tabular-nums">{chunks.join(' · ')}</span>}
										{sp.plugin && (
											<span className="font-mono text-[11px]">
												{dict.profilePlugins.plugin}: {sp.plugin}{sp.handler ? ` (${sp.handler})` : ''}
											</span>
										)}
										{xrayNamed(sp) && (
											<span className="font-mono text-[11px]">
												{dict.profileXray.spike}: {fmtMs(sp.xray_ns ?? 0, locale)}{sp.xray_part ? ` (${sp.xray_part})` : ''}
											</span>
										)}
									</span>
								) : phaseLabel(sp.dominant)}
							</span>,
							<PhaseBar key="b" p={sp.p} fills={fills} className="w-40 sm:w-56" />,
							<span key="f" className="flex gap-1.5">
								{(sp.flags & FLAG_AUTOSAVE) !== 0 && <Flag solid>{ui.autosave}</Flag>}
								{(sp.flags & FLAG_JOURNAL) !== 0 && <Flag>{ui.journal}</Flag>}
								{(sp.flags & (FLAG_AUTOSAVE | FLAG_JOURNAL)) === 0 && <span className="font-mono text-[12px]">{'–'}</span>}
							</span>,
							recorded.has(sp.t) ? (
								<Button key="go" size="sm" variant="secondary" onClick={() => onShow(sp.t)}>
									{ui.showTick}
								</Button>
							) : (
								<span key="go" className="text-[12px]">
									{ui.missingTick}
								</span>
							),
						],
					};
				})}
			/>
			<PhaseKey fills={fills} />
		</div>
	);
}

export function StepsPanel({ profile, ticks }: { profile: CalciteProfile; ticks: number }) {
	const { locale, intl, phaseLabel, fixed, milli } = usePanel();
	const { dict } = useLocale();
	const text = stepText(locale), cols = dict.profileXray;
	const count = new Intl.NumberFormat(intl);
	return (
		<DataTable
			cols={[{ label: text.step }, { label: text.phase }, { label: cols.time, num: true }, { label: cols.aTick, num: true }, { label: cols.ticks, num: true }, { label: cols.longestCol, num: true }]}
			rows={[...(profile.steps ?? [])].sort((a, b) => b.total_ns - a.total_ns).map((s) => ({
				key: s.id,
				cells: [stepLabel(locale, s.id), phaseLabel(s.phase), fmtMs(s.total_ns, locale), `${fixed(s.total_ns / 1e6 / ticks, 3)} ${milli}`, count.format(s.ticks), fmtMs(s.max_ns, locale)],
			}))}
		/>
	);
}

export function PluginsPanel({ profile }: { profile: CalciteProfile }) {
	const { dict, intl, locale } = useLocale();
	const { milli, microSymbol } = unitsOf(locale);
	const labels = dict.profilePlugins;
	const { plugin_ns: time, plugin_share: share } = profile.summary;
	const count = new Intl.NumberFormat(intl);
	const decimal = new Intl.NumberFormat(intl, { maximumFractionDigits: 3 });
	const percent = new Intl.NumberFormat(intl, { style: 'percent', maximumFractionDigits: 2 });
	const duration = (ns: number) => ns > 0 && ns < 10_000 ? `${decimal.format(ns / 1e3)} ${microSymbol}` : `${decimal.format(ns / 1e6)} ${milli}`;
	const cols = [
		{ label: labels.handler },
		{ label: labels.calls, num: true },
		{ label: labels.selfTime, num: true },
		{ label: labels.longestCall, num: true },
		{ label: labels.budgetHits, num: true },
		{ label: labels.faults, num: true },
	];

	return (
		<div className="grid min-w-0 gap-8">
			{(time !== undefined || share !== undefined) && (
				<dl className="flex flex-wrap gap-x-8 gap-y-3">
					{time !== undefined && <div><dt className="label">{labels.time}</dt><dd className="font-mono tabular-nums">{duration(time)}</dd></div>}
					{share !== undefined && <div><dt className="label">{labels.share}</dt><dd className="font-mono tabular-nums">{percent.format(share / 100)}</dd></div>}
				</dl>
			)}
			{profile.plugins?.map((plugin) => (
				<section key={plugin.id} className="min-w-0">
					<Head title={plugin.id} note={[plugin.version, plugin.runtime].filter(Boolean).join(', ')} />
					<DataTable cols={cols} rows={[plugin, ...plugin.handlers].map((row) => {
						const handler = 'handler' in row ? row.handler : null;
						return {
							key: handler === null ? 'total' : `handler:${handler}`,
							cells: [handler ?? <b key="total">{labels.total}</b>, count.format(row.calls), duration(row.self_ns), duration(row.max_ns), count.format(row.budget_hits), count.format(row.faults)],
						};
					})} />
				</section>
			))}
		</div>
	);
}

/* ---- anti-xray --------------------------------------------------------------------------------- */

// Whether anti-xray took a tenth of spike `sp` or more, as the server names it in a spike's line.
function xrayNamed(sp: { ns: number; xray_ns?: number }): boolean {
	return (sp.xray_ns ?? 0) > 0 && (sp.xray_ns ?? 0) * 10 >= sp.ns;
}

const XRAY_COUNT_KEYS = ['chunks_hidden', 'blocks_hidden', 'decoys', 'watch_steps', 'watch_lines', 'watch_budget_cuts', 'reach_walks', 'blocks_shown', 'blocks_hidden_again', 'section_reveals', 'changes_resent_late', 'restates', 'restates_capped'] as const;

/** Anti-xray's cost: what it took on the tick thread, which can lag the server, apart from its ray threads and chunk writers, which can't; each part; what it did; and its memory. */
export function XrayPanel({ profile }: { profile: CalciteProfile }) {
	const { locale, fixed, percent, milli } = usePanel();
	const { dict, intl } = useLocale();
	const t = dict.profileXray;
	const x = profile.hide_ores;
	if (!x) return <Empty>{t.off}</Empty>;
	const count = new Intl.NumberFormat(intl);
	const ms = (v: number) => `${fixed(v, 2)} ${milli}`;
	const perTick = (v: number) => t.perTick.replace('{ms}', ms(v));
	const whereLabels = { tick: t.tickThread, ray_threads: t.rayThreads, chunk_writers: t.chunkWriters };
	const partLabel = (id: string, label: string) => (t.parts as Record<string, string>)[id] ?? (label || id);
	const where = (['tick', 'ray_threads', 'chunk_writers'] as const).map((w) => ({
		w,
		parts: x.parts.filter((p) => p.where === w),
	}));
	const mem = x.memory;
	return (
		<div className="grid min-w-0 gap-8">
			<dl className="flex flex-wrap gap-x-8 gap-y-3">
				<div><dt className="label">{t.layers}</dt><dd className="font-mono">{x.on ? x.layers || x.mode : t.offValue}</dd></div>
				<div><dt className="label">{t.tickThread}</dt><dd className="font-mono tabular-nums">{perTick(x.tick_ms_per_tick)} ({fixed(x.tick_share, 2)}{percent})</dd></div>
				<div><dt className="label">{t.longest}</dt><dd className="font-mono tabular-nums">{fmtMs(x.tick_max_ns, locale)}</dd></div>
				<div><dt className="label">{t.rayThreads}</dt><dd className="font-mono tabular-nums">{perTick(x.ray_threads_ms_per_tick)}</dd></div>
				<div><dt className="label">{t.chunkWriters}</dt><dd className="font-mono tabular-nums">{perTick(x.chunk_writers_ms_per_tick)}</dd></div>
			</dl>
			<p className="text-[13px]">{t.note}</p>
			{where.map(({ w, parts }) => (
				<section key={w} className="min-w-0">
					<Head title={whereLabels[w]} level={3} />
					<DataTable
						cols={[{ label: t.part }, { label: t.time, num: true }, { label: t.aTick, num: true }, { label: t.ticks, num: true }, { label: t.longestCol, num: true }]}
						rows={parts.map((p) => ({
							key: p.id,
							cells: [<span key="l" className="grid gap-0.5"><span>{partLabel(p.id, p.label)}</span><span className="font-mono text-[11px]">{p.id}</span></span>, fmtMs(p.total_ns, locale), ms(p.ms_per_tick), count.format(p.ticks), fmtMs(p.max_ns, locale)],
						}))}
					/>
				</section>
			))}
			<section className="min-w-0">
				<Head title={t.whatItDid} level={3} />
				<DataTable
					cols={[{ label: t.count }, { label: '', num: true }]}
					rows={XRAY_COUNT_KEYS.filter((k) => k in x.counts).map((k) => ({ key: k, cells: [t.counts[k], count.format(x.counts[k])] }))}
				/>
			</section>
			<section className="min-w-0">
				<Head title={t.memory} level={3} note={t.now.replace('{size}', fmtRam(mem.bytes ?? 0, locale))} />
				<DataTable
					cols={[{ label: t.heldBy }, { label: t.nowCol, num: true }, { label: t.most, num: true }]}
					rows={[
						{ key: 'watch', cells: [t.memoryRows.watch, fmtRam(mem.watch_bytes ?? 0, locale), '–'] },
						{ key: 'reach', cells: [t.memoryRows.reach, fmtRam(mem.reach_bytes ?? 0, locale), '–'] },
						{ key: 'terrain', cells: [t.memoryRows.terrain, fmtRam(mem.terrain_bytes ?? 0, locale), fmtRam(mem.terrain_bytes_peak ?? 0, locale)] },
						{ key: 'reveal', cells: [t.memoryRows.reveal, fmtRam(mem.reveal_cache_bytes ?? 0, locale), fmtRam(mem.reveal_cache_bytes_peak ?? 0, locale)] },
						{ key: 'kept', cells: [t.memoryRows.kept, fmtRam(mem.kept_packet_bytes ?? 0, locale), fmtRam(mem.kept_packet_bytes_peak ?? 0, locale)] },
						{ key: 'seen', cells: [t.memoryRows.seen, count.format(mem.ray_seen_blocks ?? 0), count.format(mem.ray_seen_blocks_peak ?? 0)] },
					]}
				/>
			</section>
		</div>
	);
}

/* ---- workers and system ----------------------------------------------------------------------- */

export function SystemPanel({ profile }: { profile: CalciteProfile }) {
	const { ui, locale, intl, fixed, percent, milli } = usePanel();
	const { dict } = useLocale();
	const sv = profile.server, wg = profile.worldgen;
	const stages = [
		{ label: ui.rings, ns: wg.strongholds_ns },
		{ label: ui.starts, ns: wg.starts_ns },
		{ label: ui.biomes, ns: wg.biomes_ns },
		{ label: ui.terrain, ns: wg.terrain_ns },
		{ label: ui.features, ns: wg.features_ns },
		{ label: ui.encode, ns: wg.finish_ns },
	];
	const wgTotal = sum(stages.map((st) => st.ns));
	const wgTop = Math.max(1, ...stages.map((st) => st.ns));
	const env: [string, string][] = [
		[ui.server, `${sv.brand} ${sv.calcite_commit}${sv.calcite_tag ? ` (${sv.calcite_tag})` : ''}`],
		['Minecraft', sv.mc_version],
		[ui.platform, `${sv.os} / ${sv.arch}`],
		['CPU', `${sv.cpus} ${profileNoun(locale, sv.cpus, 'core', ui.cores)} · ${fixed(sv.cpu_pct, 1)}${percent} ${ui.used}`],
		[ui.memory, sv.memory_limit_bytes > 0 ? `${fmtRam(sv.rss_bytes, locale)} ${ui.of} ${fmtRam(sv.memory_limit_bytes, locale)}` : fmtRam(sv.rss_bytes, locale)],
		[ui.distances, `${ui.view} ${sv.view_distance} · ${ui.simulation} ${sv.sim_distance}`],
		[ui.workers, sv.chunk_workers > 0 ? `${sv.chunk_workers}` : ui.auto],
		[ui.uptime, fmtDuration(sv.uptime_ms, locale)],
	];
	const run = runText(locale);
	if (sv.build) {
		const { mode, commit, branch, changed, built_at: builtAt, calx_version: calx, calx_commit: calxCommit } = sv.build;
		const made = builtAt > 0 ? ` · ${new Date(builtAt).toLocaleString(intl, { dateStyle: 'medium', timeStyle: 'short' })}` : '';
		env.push([run.build, `${mode === 'release' ? run.release : run.debug}${made}`]);
		if (branch || changed) env.push([run.branch, changed ? tpl(run.localChanges, { branch: branch || commit.slice(0, 7) }) : branch]);
		if (calx) env.push(['Calx', `${calx}${calxCommit ? ` (${calxCommit.slice(0, 7)})` : ''}`]);
	}
	if (sv.cpu_model) env.push([run.processor, sv.cpu_model]);
	if (sv.container) env.push([run.container, run.yes]);
	const packs = [...(sv.packs ?? []), ...(sv.other_packs ? [tpl(run.otherPacks, { count: fixed(sv.other_packs) })] : [])];
	if (packs.length > 0) env.push([run.packs, packs.join(', ')]);
	const lists = [
		{ title: run.settings, name: run.setting, facts: Object.entries(sv.settings ?? {}) },
		{ title: run.rules, name: run.rule, facts: Object.entries(sv.game_rules ?? {}) },
	].filter((l) => l.facts.length > 0);
	const work = profile.chunk_work ?? [];
	const chunksDone = work.filter((c) => c.total !== undefined), chunksLeft = work.filter((c) => c.mean !== undefined);
	if (profile.chunks_away && work.length === 0) env.push([run.chunksAway, `${fixed(profile.chunks_away.mean, 1)} / ${fixed(profile.chunks_away.max)}`]);
	const over = samplesText(locale), samples = profile.samples ?? [];
	const first = samples[0], last = samples[samples.length - 1];
	const ram = (n: number) => fmtRam(n, locale), ms = (n: number) => fmtMs(n, locale), plain = (n: number) => fixed(n);
	const changes = ([
		['memory', ram, (s) => s.memory_bytes],
		...(['chunks', 'plugins', 'anti_xray', 'files'] as const).map((k) => [`held_${k}`, ram, (s: ProfileSample) => s.held_by[k]] as const),
		...(['chunks', 'ticking', 'entities', 'block_entities', 'players'] as const).map((k) => [k, plain, (s: ProfileSample) => s[k]] as const),
	] as [keyof SamplesText, (n: number) => string, (s: ProfileSample) => number | undefined][])
		.map(([key, show, of]) => ({ key, show, values: samples.map((s) => of(s) ?? 0) }))
		.filter((r) => r.values.length > 1 && (!r.key.startsWith('held_') || r.values.some((v) => v > 0)));
	const disk = ([['read_bytes', ram], ['written_bytes', ram], ['syncs', plain], ['sync_ns', ms], ['sync_max_ns', ms], ['page_faults', plain], ['disk_faults', plain], ['waits', plain], ['forced_off', plain]] as const)
		.flatMap(([key, show]) => (last?.[key] === undefined || last === first ? [] : [{ key, cells: [over[key], show(last[key])] }]));
	const sent = packetsText(locale), packets = profile.packets;
	const size = (n = 0) => (n < 1048576 ? `${fixed(n / 1024, 1)} ${sent.kilobyte}` : ram(n));
	const packetName = (id: string) => (id === 'unknown' ? sent.unknown : id);
	const packetTimes = ([['encode', packets?.encode_ns], ['compress', packets?.compress_ns], ['tickEncode', packets?.tick_encode_ns], ['flush', packets?.flush_ns]] as const)
		.flatMap(([key, ns]) => (ns === undefined ? [] : [{ key, cells: [sent[key], ms(ns)] }]));
	const others = packets?.others;
	const senders = [...(packets?.players ?? []).map((p) => ({ ...p, name: tpl(sent.player, { number: p.player ?? 0 }) })), ...(others?.sent || others?.read ? [{ ...others, name: sent.others }] : [])];
	// A pool's threads as the server is set up, and what they did.
	const uses = profile.pools ?? [], waits = profile.waits ?? [];
	const timed = uses.some((u) => u.run_ns !== undefined), queued = uses.some((u) => u.queue_mean !== undefined);
	const pools = [...new Set([...(sv.pools ?? []), ...uses].map((p) => p.id))].map((id) => ({ id, size: sv.pools?.find((p) => p.id === id), use: uses.find((u) => u.id === id) }));
	const share = (ns: number | undefined, use: ProfilePoolUse | undefined) => {
		const all = (use?.run_ns ?? 0) + (use?.wait_ns ?? 0) + (use?.idle_ns ?? 0);
		return all > 0 ? `${fixed(((ns ?? 0) / all) * 100, 1)}${percent}` : '–';
	};
	const cpu = profile.cpu, text = stepText(locale);
	if (cpu) {
		const { ticks: counted, tick_run_ns: ran, tick_wait_ns: waited, quota_cpus: quota, stolen_us: stolen } = cpu;
		if (counted) {
			const perTick = (ns = 0) => tpl(text.aTick, { time: fmtMs(ns / counted, locale) });
			env.push([text.ran, perTick(ran)], [text.waited, perTick(waited)]);
		}
		if (quota !== undefined) env.push([text.quota, quota > 0 ? tpl(text.cpus, { count: quota.toLocaleString(intl, { maximumFractionDigits: 2 }) }) : text.none]);
		if (quota) env.push([text.usedUp, tpl(text.periods, { count: fixed(cpu.throttled_periods ?? 0), total: fixed(cpu.periods ?? 0) })]);
		if (stolen) env.push([text.stolen, `${fixed(stolen / 1e3)} ${milli}`]);
	}
	return (
		<div className="grid min-w-0 grid-cols-1 gap-12">
			{profile.dimensions.length > 0 && (
				<section>
					<Head level={3} title={ui.dimensions} />
					<DataTable
						cols={[{ label: ui.dimension }, { label: ui.loadedChunks, num: true }, { label: ui.ticking, num: true }, { label: ui.entities, num: true }, { label: ui.blocks, num: true }, { label: ui.blockTicks, num: true }, { label: ui.queue, num: true }]}
						rows={profile.dimensions.map((d) => ({
							key: d.id,
							cells: [shortId(d.id), fixed(d.loaded_chunks), fixed(d.ticking_chunks), fixed(d.entities), fixed(d.block_entities), `${fixed(d.pending_block_ticks)} / ${fixed(d.pending_fluid_ticks)}`, fixed(d.chunks_away)],
						}))}
					/>
				</section>
			)}

			{changes.length > 0 && (
				<section>
					<Head level={3} title={over.title} />
					<DataTable
						cols={[{ label: '' }, { label: over.start, num: true }, { label: over.end, num: true }, { label: over.most, num: true }]}
						rows={changes.map(({ key, show, values }) => ({ key, cells: [over[key], show(values[0]), show(values[values.length - 1]), show(Math.max(...values))] }))}
					/>
				</section>
			)}

			{disk.length > 0 && (
				<section>
					<Head level={3} title={over.disk} />
					<DataTable cols={[{ label: '' }, { label: run.inAll, num: true }]} rows={disk} />
				</section>
			)}

			{work.length > 0 && (
				<div className="grid min-w-0 grid-cols-1 gap-12 lg:grid-cols-2">
					<section className="min-w-0">
						<Head level={3} title={run.chunksDone} />
						<DataTable
							cols={[{ label: '' }, { label: run.inAll, num: true }, { label: run.mostTick, num: true }]}
							rows={chunksDone.map((c) => ({ key: c.id, cells: [chunkLabel(locale, c.id), fixed(c.total ?? 0), fixed(c.max ?? 0)] }))}
						/>
					</section>
					<section className="min-w-0">
						<Head level={3} title={run.chunksLeft} />
						<DataTable
							cols={[{ label: '' }, { label: run.meanMost, num: true }]}
							rows={chunksLeft.map((c) => ({ key: c.id, cells: [chunkLabel(locale, c.id), `${fixed(c.mean ?? 0, 1)} / ${fixed(c.max ?? 0)}`] }))}
						/>
					</section>
				</div>
			)}

			{packets && (
				<>
					<section>
						<Head level={3} title={sent.sent} />
						<DataTable
							cols={[{ label: sent.kind }, { label: sent.count, num: true }, { label: sent.bytes, num: true }, { label: sent.wire, num: true }]}
							rows={packets.sent.map((p, i) => ({ key: `${i} ${p.id}`, cells: [packetName(p.id), fixed(p.count ?? 0), size(p.bytes), size(p.wire_bytes)] }))}
						/>
					</section>
					<section>
						<Head level={3} title={sent.players} />
						<DataTable
							cols={[{ label: '' }, { label: sent.sent, num: true }, { label: sent.wire, num: true }, { label: sent.read, num: true }, { label: sent.received, num: true }, { label: sent.most }]}
							rows={senders.map((p, i) => ({ key: `${i} ${p.name}`, cells: [p.name, fixed(p.sent ?? 0), size(p.wire_bytes), fixed(p.read ?? 0), size(p.read_bytes), p.most.slice(0, 2).map((m) => packetName(m.id)).join(', ')] }))}
						/>
					</section>
					<div className="grid min-w-0 grid-cols-1 gap-12 lg:grid-cols-2">
						<section className="min-w-0">
							<Head level={3} title={sent.read} />
							<DataTable
								cols={[{ label: sent.kind }, { label: sent.count, num: true }, { label: sent.size, num: true }]}
								rows={packets.read.map((p, i) => ({ key: `${i} ${p.id}`, cells: [packetName(p.id), fixed(p.count ?? 0), size(p.bytes)] }))}
							/>
						</section>
						<section className="min-w-0">
							<Head level={3} title={sent.time} />
							<DataTable cols={[{ label: '' }, { label: run.inAll, num: true }]} rows={packetTimes} />
						</section>
					</div>
				</>
			)}

			{(work.length === 0 || wgTotal > 0) && <section>
				<Head level={3} title={ui.worldgen} note={wgTotal > 0 ? `${(wgTotal / 1e6).toLocaleString(intl, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} ${ui.workerTime}` : undefined} />
				{wgTotal === 0 ? (
					<Empty>{ui.noneGenerated}</Empty>
				) : (
					<div className="grid">
						{stages.map((st) => (
							<div key={st.label} className="grid grid-cols-[minmax(0,9.5rem)_minmax(0,1fr)_auto] items-center gap-x-4 rule-b py-2.5 sm:grid-cols-[13rem_minmax(0,1fr)_6.5rem_4.5rem]">
								<span className="text-[14px] leading-snug">{st.label}</span>
								<span className="relative h-3 tint4-12">
									<i className="absolute inset-y-0 left-0 bg-ink" style={{ width: `${(st.ns / wgTop) * 100}%`, minWidth: st.ns > 0 ? 1 : 0 }} />
								</span>
								<span className="text-right font-mono text-[13px] tabular-nums">{fixed(st.ns / 1e6, 1)} {milli}</span>
								<span className="text-right font-mono text-[13px] tabular-nums max-sm:hidden">{fixed((st.ns / wgTotal) * 100, 1)}{percent}</span>
							</div>
						))}
					</div>
				)}
			</section>}

			<section>
				<Head level={3} title={ui.environment} className="mb-0" />
				<dl className="grid grid-cols-2 gap-x-6 sm:grid-cols-3 lg:grid-cols-4">
					{env.map(([k, v]) => (
						<div key={k} className="grid content-start gap-1.5 rule-b py-3.5">
							<dt className="label leading-none">{k}</dt>
							<dd className="font-mono text-[13px] leading-snug break-words">{v}</dd>
						</div>
					))}
				</dl>
			</section>

			{pools.length > 0 && (
				<section>
					<Head level={3} title={run.threads} />
					<DataTable
						cols={[{ label: run.pool }, { label: run.count, num: true }, ...(timed ? [{ label: run.busy, num: true }, { label: run.inLine, num: true }] : []), ...(queued ? [{ label: run.queue, num: true }] : [])]}
						rows={pools.map(({ id, size, use }) => {
							const threads = size?.threads ?? use?.threads;
							return {
								key: id,
								cells: [
									poolLabel(locale, id),
									threads === undefined ? '–' : size?.per_dimension ? tpl(run.perDimension, { count: fixed(threads) }) : fixed(threads),
									...(timed ? [share(use?.run_ns, use), share(use?.wait_ns, use)] : []),
									...(queued ? [use?.queue_mean === undefined ? '–' : `${fixed(use.queue_mean, 1)} / ${fixed(use.queue_max ?? 0)}`] : []),
								],
							};
						})}
					/>
				</section>
			)}

			{waits.length > 0 && (
				<section>
					<Head level={3} title={run.waits} />
					<DataTable
						cols={[{ label: '' }, { label: dict.profileXray.time, num: true }, { label: run.times, num: true }, { label: dict.profileXray.longestCol, num: true }]}
						rows={[...waits].sort((a, b) => b.total_ns - a.total_ns).map((w) => ({
							key: w.id,
							cells: [waitLabel(locale, w.id), fmtMs(w.total_ns, locale), fixed(w.times), fmtMs(w.max_ns, locale)],
						}))}
					/>
				</section>
			)}

			{lists.length > 0 && (
				<div className="grid min-w-0 grid-cols-1 gap-12 lg:grid-cols-2">
					{lists.map(({ title, name, facts }) => (
						<section key={title} className="min-w-0">
							<Head level={3} title={title} />
							<DataTable
								cols={[{ label: name }, { label: run.value, num: true }]}
								rows={facts.map(([key, value]) => ({ key, cells: [key, typeof value === 'number' ? value.toLocaleString(intl) : `${value}`] }))}
							/>
						</section>
					))}
				</div>
			)}
		</div>
	);
}
