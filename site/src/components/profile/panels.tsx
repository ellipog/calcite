'use client';

// The profile page's sections: the landing, the link's lifecycle, the summary and its tick budget,
// the findings, the A/B comparison, and the tabs below the timeline.

import { useMemo, useRef, useState, type ReactNode } from 'react';
import { useLocale } from '@/components/locale-provider';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/overlay';
import { cn } from '@/lib/cn';
import { FLAG_AUTOSAVE, FLAG_JOURNAL, fmtDuration, fmtMs, fmtRam, shortId, TICK_PHASE_IDS, type CalciteProfile, type DiagnosticFinding, type DiffRow, type PhaseId, type ProfileDiff, type ProfileMode } from '@/lib/profile-types';
import { DataTable, Empty, Flag, Head, Meter, niceStep, PhaseBar, phaseLabel, Search, Seg, signed, Swatch, type Fill, type Fills } from './parts';

const ACCEPT = '.json,.zip,application/json,application/zip';
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const n = (v: number) => v.toLocaleString('en-US');

function useCopy() {
	const toast = useToast();
	return (text: string) => void navigator.clipboard.writeText(text).then(() => toast(`Copied ${text}`));
}

/* ---- the landing ------------------------------------------------------------------------------ */

const COMMANDS: { cmds: string[]; desc: string }[] = [
	{ cmds: ['/profile start 30s'], desc: 'Records tick phases, entities, block entities and chunks.' },
	{ cmds: ['/profile stop'], desc: 'Saves the profile and opens a private link, deleted when its tab closes.' },
	{ cmds: ['/profile stop --share'], desc: 'Opens a link that lasts 24 hours instead.' },
	{ cmds: ['/profile spikes'], desc: 'Lists recent lag spikes from the flight recorder.' },
	{ cmds: ['/tps', '/mspt', '/health'], desc: 'Live TPS, MSPT percentiles, CPU, RAM and world counts.' },
	{ cmds: ['--replay log.inputs --profile out.json'], desc: 'Profiles a replay, for an exact A/B diff.' },
];

export function Landing({ onFile, onSample }: { onFile: (f: File) => void; onSample: () => void }) {
	const copy = useCopy();
	const [over, setOver] = useState(false);
	const input = useRef<HTMLInputElement>(null);
	return (
		<div className="wrap pt-14 pb-20 md:pt-20 md:pb-28">
			<div className="grid gap-x-16 gap-y-14 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
				<div className="grid content-start gap-8 md:gap-10">
					<h1 className="font-display text-[clamp(52px,7vw,120px)] leading-[0.88] font-extrabold tracking-display">Profiler</h1>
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
								<p className="font-display text-[clamp(28px,2.8vw,40px)] leading-none font-bold tracking-[-0.025em]">{over ? 'Let go to open it' : 'Drop a profile'}</p>
								<p className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[13px]">
									<code>.calcite-profile.json</code>
									<span aria-hidden>·</span>
									<code>/perf .zip</code>
								</p>
							</div>
							<div className="grid auto-rows-fr gap-3 sm:grid-cols-2">
								<Button onClick={() => input.current?.click()}>Choose file</Button>
								<Button variant="secondary" onClick={onSample}>
									Load sample profile
								</Button>
							</div>
							<p className="rule-t pt-4 font-mono text-[12px] leading-normal">Read in your browser. Nothing is uploaded until you share it.</p>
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
					<Head id="commands" title="Commands" />
					<dl className="grid">
						{COMMANDS.map((c) => (
							<div key={c.cmds[0]} className="grid gap-1.5 rule-b pt-3 pb-3.5 first:pt-0.5">
								<dt className="flex flex-wrap gap-x-3 gap-y-1">
									{c.cmds.map((cmd) => (
										<button
											key={cmd}
											type="button"
											onClick={() => copy(cmd)}
											aria-label={`Copy ${cmd}`}
											className="text-left font-mono text-[13px] leading-snug text-ink underline decoration-dotted decoration-1 underline-offset-[5px] hover:decoration-solid hover:decoration-2"
										>
											{cmd}
										</button>
									))}
								</dt>
								<dd className="text-[14px] leading-normal">{c.desc}</dd>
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
	const sv = profile.server;
	const when = profile.created_at > 1e12 ? new Date(profile.created_at).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' }) : null;
	const meta = [
		`Minecraft ${sv.mc_version}`,
		`${sv.brand} ${sv.calcite_commit}${sv.calcite_tag ? ` (${sv.calcite_tag})` : ''}`,
		`${(profile.duration_ms / 1000).toFixed(1)} s`,
		`${n(profile.tick_count)} ticks`,
		when,
	].filter(Boolean);
	return (
		<div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
			<div className="min-w-0">
				<h1 className="font-display text-[clamp(44px,5.4vw,84px)] leading-[0.88] font-extrabold tracking-display">Profile</h1>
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
	return (
		<div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3 border border-ink px-4 py-3 sm:px-5">
			<span className="flex min-w-0 flex-1 basis-[22rem] items-center gap-3.5">
				<i aria-hidden className={cn('size-3.5 flex-none', mode === 'ephemeral' ? 'tile-ring march-8' : mode === 'shared' ? 'bg-ink' : 'border border-ink')} />
				<span className="min-w-0 text-[15px] leading-snug">
					{mode === 'ephemeral' && (
						<>
							<b className="font-bold">Private link.</b> Deleted when you close this tab. A reload keeps it.
						</>
					)}
					{mode === 'shared' && (
						<>
							<b className="font-bold">Shared link.</b> {expiresIn ? `Expires in ${expiresIn}.` : 'Lasts 24 hours.'}
							{path && <code className="ml-2.5 font-mono text-[12px] break-all">{path}</code>}
						</>
					)}
					{mode === 'local' && (
						<>
							<b className="font-bold">{isSample ? 'Sample profile.' : 'Local file.'}</b> Not uploaded.
						</>
					)}
				</span>
			</span>
			<span className="flex flex-wrap gap-2">
				{mode !== 'shared' && (
					<Button size="sm" busy={busy === 'share'} onClick={onShare}>
						Share for 24h
					</Button>
				)}
				{mode === 'shared' && path && (
					<Button size="sm" onClick={onCopy}>
						Copy link
					</Button>
				)}
				{canDelete && (
					<Button size="sm" variant="secondary" busy={busy === 'delete'} onClick={onDelete}>
						Delete now
					</Button>
				)}
			</span>
		</div>
	);
}

/* ---- the summary ------------------------------------------------------------------------------ */

export function Overview({ profile }: { profile: CalciteProfile }) {
	const s = profile.summary, sv = profile.server;
	const rate = Math.max(1, sv.tick_rate || 20);
	const budget = 1000 / rate;
	const [ramNum, ramUnit] = fmtRam(sv.rss_bytes).split(' ');
	const over = profile.ticks.filter((t) => t.ns / 1e6 > budget).length;
	const kpis: { label: string; value: string; unit?: string; note: string }[] = [
		{ label: 'TPS', value: s.tps_avg.toFixed(1), unit: `/ ${rate}`, note: `5 s ${s.tps_5s.toFixed(1)} · 1 m ${s.tps_1m.toFixed(1)} · 5 m ${s.tps_5m.toFixed(1)}` },
		{ label: 'Mean MSPT', value: s.mspt_mean.toFixed(2), unit: 'ms', note: `p50 ${s.mspt_p50.toFixed(2)} · p95 ${s.mspt_p95.toFixed(2)}` },
		{ label: 'Slowest tick', value: s.mspt_max.toFixed(1), unit: 'ms', note: `p99 ${s.mspt_p99.toFixed(2)} · ${s.spike_count} ${s.spike_count === 1 ? 'spike' : 'spikes'}` },
		{ label: 'Memory', value: ramNum, unit: ramUnit, note: `${sv.cpu_pct.toFixed(1)}% CPU · ${sv.cpus} cores` },
		{
			label: 'Players',
			value: `${sv.players}`,
			unit: `/ ${sv.max_players}`,
			note: `${n(sum(profile.dimensions.map((d) => d.loaded_chunks)))} chunks · ${n(sum(profile.dimensions.map((d) => d.entities)))} entities`,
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
		<section aria-label="Summary" className="mt-10 rule">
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
					<span className="label leading-none">Tick budget</span>
					<span className="font-mono text-[12px] tabular-nums">
						{budget.toFixed(0)} ms at {rate} TPS · the mean uses {((s.mspt_mean / budget) * 100).toFixed(1)}%
					</span>
				</div>

				<div className="relative mt-9 h-8" role="img" aria-label={`Mean ${s.mspt_mean.toFixed(2)} ms, p99 ${s.mspt_p99.toFixed(2)} ms, slowest ${s.mspt_max.toFixed(1)} ms, against a ${budget.toFixed(0)} ms budget`}>
					<i className="absolute inset-y-0 left-0 rule" style={{ width: at(budget) }} />
					<i className="absolute inset-y-0 right-0 tint-12" style={{ left: at(budget) }} />
					<i className="absolute inset-y-0 left-0 animate-line-in tint-50" style={{ width: at(s.mspt_p99) }} />
					<i className="absolute inset-y-0 left-0 animate-line-in bg-ink" style={{ width: at(s.mspt_mean), minWidth: 2 }} />
					<i className="absolute -top-2.5 -bottom-1.5 w-0.5 -translate-x-1/2 bg-ink" style={{ left: at(budget) }} />
					<span className="absolute -top-8 -translate-x-1/2 bg-ink px-1.5 py-[3px] font-mono text-[10px] leading-none whitespace-nowrap text-paper tabular-nums" style={{ left: at(budget) }}>
						{budget.toFixed(0)} ms
					</span>
					<i className={cn('absolute -top-1.5 -bottom-1.5 w-0.5 bg-ink', maxOff ? 'right-0' : '-translate-x-1/2')} style={maxOff ? undefined : { left: at(s.mspt_max) }} />
					{!maxNear && (
						<span
							className={cn('absolute -top-8 font-mono text-[10px] leading-none whitespace-nowrap tabular-nums', maxOff ? 'right-0' : '-translate-x-1/2')}
							style={maxOff ? undefined : { left: at(s.mspt_max) }}
						>
							slowest {s.mspt_max.toFixed(1)}
							{maxOff && ' →'}
						</span>
					)}
				</div>
				<div aria-hidden className="relative mt-2.5 h-3 font-mono text-[10px] leading-none tabular-nums">
					{axis.map((v, i) => (
						<span key={v} className={cn('absolute top-0', i === 0 ? '' : (v / top) * 100 > 96 ? '-translate-x-full' : '-translate-x-1/2')} style={{ left: `${(v / top) * 100}%` }}>
							{Number.isInteger(v) ? v : v.toFixed(1)}
						</span>
					))}
				</div>

				<div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 font-mono text-[11px] leading-none tabular-nums">
					<span className="inline-flex items-center gap-1.5">
						<i className="inline-block size-2.5 bg-ink" /> mean {s.mspt_mean.toFixed(2)} ms
					</span>
					<span className="inline-flex items-center gap-1.5">
						<i className="inline-block size-2.5 border border-ink tint-50" /> p99 {s.mspt_p99.toFixed(2)} ms
					</span>
					<span className="inline-flex items-center gap-1.5">
						<i className="inline-block h-2.5 w-0.5 bg-ink" /> slowest {s.mspt_max.toFixed(1)} ms
					</span>
					<span className="inline-flex items-center gap-1.5">
						<i className="inline-block size-2.5 border border-ink tint-12" />
						over budget {over > 0 ? <b className="bg-ink px-1 py-px font-normal text-paper">{n(over)}</b> : 0} of {n(profile.ticks.length)} ticks
					</span>
				</div>
			</div>
		</section>
	);
}

/* ---- findings --------------------------------------------------------------------------------- */

const SEVERITY: Record<DiagnosticFinding['severity'], { label: string; mark: string }> = {
	high: { label: 'High', mark: 'bg-ink' },
	medium: { label: 'Medium', mark: 'border border-ink tint-50' },
	info: { label: 'Note', mark: 'border border-ink' },
};

export function Findings({ findings }: { findings: DiagnosticFinding[] }) {
	const copy = useCopy();
	if (findings.length === 0) return null;
	return (
		<section aria-labelledby="findings" className="mt-14">
			<Head id="findings" title="Findings" className="mb-0" />
			<ol className="grid">
				{findings.map((f, i) => (
					<li key={i} className="grid grid-cols-[5.5rem_minmax(0,1fr)] items-baseline gap-x-5 gap-y-3 rule-b py-4 md:grid-cols-[6.5rem_minmax(0,1fr)_auto]">
						<span className="label flex items-center gap-2 leading-none">
							<i aria-hidden className={cn('inline-block size-2.5 flex-none translate-y-px', SEVERITY[f.severity].mark)} />
							{SEVERITY[f.severity].label}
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
								<span className="label leading-none">Copy</span>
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
	const max = Math.max(0.01, ...rows.map((r) => Math.abs(r.deltaMs)));
	return (
		<DataTable
			cols={[{ label: 'Name' }, { label: 'Base', num: true }, { label: 'Compare', num: true }, { label: 'Change', num: true }, { label: '%', num: true }]}
			rows={rows.map((r) => ({
				key: r.key,
				cells: [r.label, r.baseMs.toFixed(2), r.headMs.toFixed(2), <Diverge key="d" v={r.deltaMs} max={max} />, `${signed(r.pct, 1)}%`],
			}))}
		/>
	);
}

export function Compare({ base, head, diff, onClose }: { base: CalciteProfile; head: CalciteProfile; diff: ProfileDiff; onClose: () => void }) {
	const kpis = [
		{ label: 'Mean MSPT', a: base.summary.mspt_mean, b: head.summary.mspt_mean, d: diff.msptMeanDelta, unit: 'ms', lower: true },
		{ label: 'p95 MSPT', a: base.summary.mspt_p95, b: head.summary.mspt_p95, d: diff.msptP95Delta, unit: 'ms', lower: true },
		{ label: 'Slowest tick', a: base.summary.mspt_max, b: head.summary.mspt_max, d: diff.msptMaxDelta, unit: 'ms', lower: true },
		{ label: 'TPS', a: base.summary.tps_avg, b: head.summary.tps_avg, d: diff.tpsDelta, unit: 'TPS', lower: false },
	];
	return (
		<section aria-labelledby="compare" className="mt-14">
			<Head
				id="compare"
				title="Compare"
				note={
					<>
						{base.server.calcite_commit} <span aria-hidden>→</span>
						<span className="sr-only">against</span> {head.server.calcite_commit}
					</>
				}
			>
				<Button size="sm" variant="secondary" onClick={onClose}>
					Close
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
								{!flat && <Flag solid={better}>{better ? 'better' : 'worse'}</Flag>}
							</span>
							<b className="mt-3 mb-2.5 block font-display text-[clamp(30px,2.7vw,44px)] leading-none font-extrabold tracking-[-0.035em] whitespace-nowrap tabular-nums">
								{signed(k.d)}
								<span className="ml-1.5 font-mono text-[13px] font-normal tracking-normal">{k.unit}</span>
							</b>
							<span className="block font-mono text-[12px] leading-normal tabular-nums">
								{k.a.toFixed(2)} → {k.b.toFixed(2)}
							</span>
						</div>
					);
				})}
			</div>
			<div className="mt-10 grid items-start gap-x-12 gap-y-10 xl:grid-cols-2">
				<div className="min-w-0">
					<Head level={3} title="Phases" note="ms / tick" />
					<DeltaTable rows={diff.phases} />
				</div>
				<div className="grid min-w-0 gap-10">
					{diff.entities.length > 0 && (
						<div>
							<Head level={3} title="Entities" note="ms / tick, largest changes" />
							<DeltaTable rows={diff.entities.slice(0, 12)} />
						</div>
					)}
					{diff.blockEntities.length > 0 && (
						<div>
							<Head level={3} title="Block entities" note="ms / tick, largest changes" />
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

	return (
		<div className="grid min-w-0 grid-cols-1 gap-5">
			<div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
				<Seg
					label="Kind"
					value={kind}
					onChange={setKind}
					options={[
						{ value: 'entities', label: `Entities ${profile.entities.length}` },
						{ value: 'be', label: `Block entities ${profile.block_entities.length}` },
						{ value: 'functions', label: `Functions ${profile.functions.length}` },
					]}
				/>
				<div className="flex w-full flex-wrap items-end gap-x-5 gap-y-3 sm:w-auto">
					{kind !== 'functions' && dims.length > 1 && (
						<label className="block">
							<span className="sr-only">Dimension</span>
							<select value={dim} onChange={(e) => setDimPick(e.target.value)} className="d-select rule py-2 pr-9 pl-3 font-mono text-[12px] leading-none text-ink">
								<option value="all">All dimensions</option>
								{dims.map((d) => (
									<option key={d} value={d}>
										{shortId(d)}
									</option>
								))}
							</select>
						</label>
					)}
					<Search value={needle} onChange={setNeedle} label="Filter" placeholder={kind === 'functions' ? 'filter: namespace:path' : 'filter: villager, hopper'} />
				</div>
			</div>

			{(q || dim !== 'all') && shown > 0 && (
				<p className="font-mono text-[11px] leading-none tabular-nums">
					{shown} of {of}
				</p>
			)}

			{kind === 'functions' ? (
				fns.length === 0 ? (
					<Empty>{profile.functions.length === 0 ? 'No datapack functions ran while recording.' : 'No function matches.'}</Empty>
				) : (
					<DataTable
						cols={[{ label: 'Function' }, { label: 'Share of tick', num: true }, { label: 'ms / tick', num: true }, { label: <><span className="normal-case">µs</span> / call</>, num: true }, { label: 'Slowest', num: true }, { label: 'Calls', num: true }]}
						rows={fns.map((f) => {
							const share = (f.total_ns / total) * 100;
							return {
								key: f.id,
								cells: [
									<span key="id" className="break-all">
										{f.id}
									</span>,
									<Meter key="m" value={share} max={topShare} label={`${share.toFixed(1)}%`} />,
									<b key="ms" className="font-medium">
										{(f.total_ns / 1e6 / ticks).toFixed(3)}
									</b>,
									(f.calls > 0 ? f.total_ns / 1e3 / f.calls : 0).toFixed(1),
									`${(f.max_ns / 1e6).toFixed(2)} ms`,
									n(f.calls),
								],
							};
						})}
					/>
				)
			) : rows.length === 0 ? (
				<Empty>{source.length === 0 ? `No ${kind === 'be' ? 'block entities' : 'entities'} ticked while recording.` : 'Nothing matches.'}</Empty>
			) : (
				<DataTable
					cols={[{ label: 'Type' }, { label: 'Dimension' }, { label: 'Share of tick', num: true }, { label: 'ms / tick', num: true }, { label: 'Count', num: true }, { label: <><span className="normal-case">µs</span> each</>, num: true }, { label: 'Slowest', num: true }]}
					rows={rows.map((e) => {
						const share = (e.total_ns / total) * 100;
						return {
							key: `${e.dim}|${e.type}`,
							cells: [
								shortId(e.type),
								<span key="d" className="font-mono text-[12px]">
									{shortId(e.dim)}
								</span>,
								<Meter key="m" value={share} max={topShare} label={`${share.toFixed(1)}%`} />,
								<b key="ms" className="font-medium">
									{(e.total_ns / 1e6 / ticks).toFixed(3)}
								</b>,
								n(e.count),
								(e.calls > 0 ? e.total_ns / 1e3 / e.calls : 0).toFixed(1),
								e.max_ns > 0 ? `${(e.max_ns / 1e6).toFixed(2)} ms` : '–',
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
					<Swatch fill={3} /> the rest
				</span>
			)}
		</p>
	);
}

export function SpikesPanel({ profile, fills, onShow }: { profile: CalciteProfile; fills: Fills; onShow: (tick: number) => void }) {
	const { dict } = useLocale();
	const recorded = useMemo(() => new Set(profile.ticks.map((t) => t.t)), [profile.ticks]);
	if (profile.spikes.length === 0) return <Empty>No ticks over {profile.summary.spike_threshold_ms.toFixed(0)} ms.</Empty>;
	const rate = Math.max(1, profile.server.tick_rate || 20);
	const budget = 1000 / rate;
	return (
		<div className="grid min-w-0 grid-cols-1 gap-5">
			<DataTable
				cols={[{ label: 'Tick' }, { label: 'Took', num: true }, { label: 'Mostly' }, { label: 'Split by phase' }, { label: 'During' }, { label: '', num: true }]}
				rows={profile.spikes.map((sp, i) => {
					const took = sp.ns / 1e6;
					return {
						key: `${sp.t}-${i}`,
						cells: [
							<span key="t" className="grid gap-1 leading-none tabular-nums">
								<span>#{sp.t}</span>
								<span className="text-[11px]">{sp.t >= profile.first_tick ? `+${((sp.t - profile.first_tick) / rate).toFixed(1)} s` : 'before start'}</span>
							</span>,
							<span key="ms" className="inline-grid justify-items-end gap-1 leading-none">
								<b className="font-medium">{took.toFixed(1)} ms</b>
								<span className="text-[11px]">{(took / budget).toFixed(1)}× budget</span>
							</span>,
							<span key="d" className="flex items-center gap-2 text-[14px] whitespace-nowrap">
								<Swatch fill={fills[sp.dominant as PhaseId] ?? 3} />
								{sp.plugin || xrayNamed(sp) ? (
									<span className="grid gap-0.5">
										<span>{phaseLabel(sp.dominant)}</span>
										{sp.plugin && (
											<span className="font-mono text-[11px]">
												{dict.profilePlugins.plugin}: {sp.plugin}{sp.handler ? ` (${sp.handler})` : ''}
											</span>
										)}
										{xrayNamed(sp) && (
											<span className="font-mono text-[11px]">
												{dict.profileXray.spike}: {fmtMs(sp.xray_ns ?? 0)}{sp.xray_part ? ` (${sp.xray_part})` : ''}
											</span>
										)}
									</span>
								) : phaseLabel(sp.dominant)}
							</span>,
							<PhaseBar key="b" p={sp.p} fills={fills} className="w-40 sm:w-56" />,
							<span key="f" className="flex gap-1.5">
								{(sp.flags & FLAG_AUTOSAVE) !== 0 && <Flag solid>autosave</Flag>}
								{(sp.flags & FLAG_JOURNAL) !== 0 && <Flag>journal</Flag>}
								{(sp.flags & (FLAG_AUTOSAVE | FLAG_JOURNAL)) === 0 && <span className="font-mono text-[12px]">{'–'}</span>}
							</span>,
							recorded.has(sp.t) ? (
								<Button key="go" size="sm" variant="secondary" onClick={() => onShow(sp.t)}>
									Show in timeline
								</Button>
							) : (
								<span key="go" className="text-[12px]">
									not in the timeline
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

export function PluginsPanel({ profile }: { profile: CalciteProfile }) {
	const { dict, intl } = useLocale();
	const labels = dict.profilePlugins;
	const { plugin_ns: time, plugin_share: share } = profile.summary;
	const count = new Intl.NumberFormat(intl);
	const decimal = new Intl.NumberFormat(intl, { maximumFractionDigits: 3 });
	const percent = new Intl.NumberFormat(intl, { style: 'percent', maximumFractionDigits: 2 });
	const duration = (ns: number) => ns > 0 && ns < 10_000 ? `${decimal.format(ns / 1e3)} µs` : `${decimal.format(ns / 1e6)} ms`;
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

const XRAY_COUNT_KEYS = ['chunks_hidden', 'blocks_hidden', 'fake_ores', 'watch_steps', 'watch_lines', 'watch_budget_cuts', 'reach_walks', 'blocks_shown', 'blocks_hidden_again', 'section_reveals', 'changes_resent_late', 'restates', 'restates_capped'] as const;

/** Anti-xray's cost: what it took on the tick thread, which can lag the server, apart from its ray threads and chunk writers, which can't; each part; what it did; and its memory. */
export function XrayPanel({ profile }: { profile: CalciteProfile }) {
	const { dict, intl } = useLocale();
	const t = dict.profileXray;
	const x = profile.anti_xray;
	if (!x) return <Empty>{t.off}</Empty>;
	const count = new Intl.NumberFormat(intl);
	const ms = (v: number) => `${v.toFixed(2)} ms`;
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
				<div><dt className="label">{t.tickThread}</dt><dd className="font-mono tabular-nums">{perTick(x.tick_ms_per_tick)} ({x.tick_share.toFixed(2)}%)</dd></div>
				<div><dt className="label">{t.longest}</dt><dd className="font-mono tabular-nums">{fmtMs(x.tick_max_ns)}</dd></div>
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
							cells: [<span key="l" className="grid gap-0.5"><span>{partLabel(p.id, p.label)}</span><span className="font-mono text-[11px]">{p.id}</span></span>, fmtMs(p.total_ns), ms(p.ms_per_tick), count.format(p.ticks), fmtMs(p.max_ns)],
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
				<Head title={t.memory} level={3} note={t.now.replace('{size}', fmtRam(mem.bytes ?? 0))} />
				<DataTable
					cols={[{ label: t.heldBy }, { label: t.nowCol, num: true }, { label: t.most, num: true }]}
					rows={[
						{ key: 'watch', cells: [t.memoryRows.watch, fmtRam(mem.watch_bytes ?? 0), '–'] },
						{ key: 'reach', cells: [t.memoryRows.reach, fmtRam(mem.reach_bytes ?? 0), '–'] },
						{ key: 'terrain', cells: [t.memoryRows.terrain, fmtRam(mem.terrain_bytes ?? 0), fmtRam(mem.terrain_bytes_peak ?? 0)] },
						{ key: 'reveal', cells: [t.memoryRows.reveal, fmtRam(mem.reveal_cache_bytes ?? 0), fmtRam(mem.reveal_cache_bytes_peak ?? 0)] },
						{ key: 'kept', cells: [t.memoryRows.kept, fmtRam(mem.kept_packet_bytes ?? 0), fmtRam(mem.kept_packet_bytes_peak ?? 0)] },
						{ key: 'seen', cells: [t.memoryRows.seen, count.format(mem.ray_seen_blocks ?? 0), count.format(mem.ray_seen_blocks_peak ?? 0)] },
					]}
				/>
			</section>
		</div>
	);
}

/* ---- workers and system ----------------------------------------------------------------------- */

export function SystemPanel({ profile }: { profile: CalciteProfile }) {
	const sv = profile.server, wg = profile.worldgen;
	const stages = [
		{ label: 'Stronghold rings', ns: wg.strongholds_ns },
		{ label: 'Structure starts', ns: wg.starts_ns },
		{ label: 'Biomes', ns: wg.biomes_ns },
		{ label: 'Terrain noise', ns: wg.terrain_ns },
		{ label: 'Features and decoration', ns: wg.features_ns },
		{ label: 'Finish and encode', ns: wg.finish_ns },
	];
	const wgTotal = sum(stages.map((st) => st.ns));
	const wgTop = Math.max(1, ...stages.map((st) => st.ns));
	const env: [string, string][] = [
		['Server', `${sv.brand} ${sv.calcite_commit}${sv.calcite_tag ? ` (${sv.calcite_tag})` : ''}`],
		['Minecraft', sv.mc_version],
		['Platform', `${sv.os} / ${sv.arch}`],
		['CPU', `${sv.cpus} cores · ${sv.cpu_pct.toFixed(1)}% used`],
		['Memory', sv.memory_limit_bytes > 0 ? `${fmtRam(sv.rss_bytes)} of ${fmtRam(sv.memory_limit_bytes)}` : fmtRam(sv.rss_bytes)],
		['Distances', `view ${sv.view_distance} · simulation ${sv.sim_distance}`],
		['Chunk workers', sv.chunk_workers > 0 ? `${sv.chunk_workers}` : 'auto'],
		['Uptime', fmtDuration(sv.uptime_ms)],
	];
	return (
		<div className="grid min-w-0 grid-cols-1 gap-12">
			{profile.dimensions.length > 0 && (
				<section>
					<Head level={3} title="Dimensions" />
					<DataTable
						cols={[{ label: 'Dimension' }, { label: 'Loaded chunks', num: true }, { label: 'Ticking', num: true }, { label: 'Entities', num: true }, { label: 'Block entities', num: true }, { label: 'Block / fluid ticks', num: true }, { label: 'Chunk queue', num: true }]}
						rows={profile.dimensions.map((d) => ({
							key: d.id,
							cells: [shortId(d.id), n(d.loaded_chunks), n(d.ticking_chunks), n(d.entities), n(d.block_entities), `${n(d.pending_block_ticks)} / ${n(d.pending_fluid_ticks)}`, n(d.chunks_away)],
						}))}
					/>
				</section>
			)}

			<section>
				<Head level={3} title="Worldgen workers" note={wgTotal > 0 ? `${(wgTotal / 1e6).toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} ms of worker time` : undefined} />
				{wgTotal === 0 ? (
					<Empty>No chunks were generated while recording.</Empty>
				) : (
					<div className="grid">
						{stages.map((st) => (
							<div key={st.label} className="grid grid-cols-[minmax(0,9.5rem)_minmax(0,1fr)_auto] items-center gap-x-4 rule-b py-2.5 sm:grid-cols-[13rem_minmax(0,1fr)_6.5rem_4.5rem]">
								<span className="text-[14px] leading-snug">{st.label}</span>
								<span className="relative h-3 tint4-12">
									<i className="absolute inset-y-0 left-0 bg-ink" style={{ width: `${(st.ns / wgTop) * 100}%`, minWidth: st.ns > 0 ? 1 : 0 }} />
								</span>
								<span className="text-right font-mono text-[13px] tabular-nums">{(st.ns / 1e6).toFixed(1)} ms</span>
								<span className="text-right font-mono text-[13px] tabular-nums max-sm:hidden">{((st.ns / wgTotal) * 100).toFixed(1)}%</span>
							</div>
						))}
					</div>
				)}
			</section>

			<section>
				<Head level={3} title="Environment" className="mb-0" />
				<dl className="grid grid-cols-2 gap-x-6 sm:grid-cols-3 lg:grid-cols-4">
					{env.map(([k, v]) => (
						<div key={k} className="grid content-start gap-1.5 rule-b py-3.5">
							<dt className="label leading-none">{k}</dt>
							<dd className="font-mono text-[13px] leading-snug break-words">{v}</dd>
						</div>
					))}
				</dl>
			</section>
		</div>
	);
}
