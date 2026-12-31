'use client';

// The download page's setup: a preset to start from, the settings a new server needs on its first
// day, and the nightly with them in it. The archive is fetched through /download/archive (GitHub
// sends no CORS headers) and the files go in here, in the browser (lib/setup/archive.ts), so what's
// set never leaves the page. Player names are the one thing sent anywhere, to be looked up.

import { useCallback, useMemo, useRef, useState } from 'react';
import { useLocale } from '@/components/locale-provider';
import { Button } from '@/components/ui/button';
import { Callout, Disclosure } from '@/components/ui/feedback';
import { Field, Segmented } from '@/components/ui/form';
import { CodeBlock, useToast } from '@/components/ui/overlay';
import { Progress } from '@/components/ui/progress';
import { Tabs } from '@/components/ui/tabs';
import { mb, startCommand, TARGETS, type ReleaseLine, type TargetId } from '@/lib/downloads';
import { t as tpl } from '@/lib/i18n/client-en';
import { retar, rezip, zipOf } from '@/lib/setup/archive';
import { applyPreset, calciteProperties, DASHBOARDS, DEFAULTS, encode, files, idOn, presetOf, PRESETS, slug, type Setup as SetupT } from '@/lib/setup/settings';
import { MotdFields, useIcon } from './appearance';
import { AccessFields, fileTabs, GameFields, Group, PauseField, PortField, Presets, warningsFor, WorldFields } from './options';
import { IconPicker, ServerRow } from './parts';
import { save, useLinked } from './shared';

interface Job {
	label: string;
	value?: number;
	done?: string;
	error?: string;
}

export function Setup({
	defaults,
	sizes,
	available,
	availabilityUnknown,
	release,
	target,
}: {
	defaults: string;
	sizes: Partial<Record<TargetId, number>>;
	available?: TargetId[];
	availabilityUnknown: boolean;
	release: ReleaseLine;
	target: TargetId;
}) {
	const [step, setStep] = useState(0);
	const stepNav = useRef<HTMLElement>(null);
	const [s, setS] = useState<SetupT>(DEFAULTS);
	const set = useCallback((f: (s: SetupT) => SetupT) => setS(f), []);
	const put = <K extends keyof SetupT>(k: K, v: SetupT[K]) => setS((x) => ({ ...x, [k]: v }));
	const { icon, picker } = useIcon();
	const [from, setFrom] = useState<string>('vanilla');
	const [job, setJob] = useState<Job | null>(null);
	const fetched = useRef<Record<string, Uint8Array>>({});
	const toast = useToast();
	const { dict } = useLocale();
	const sd = dict.setup;
	const dl = dict.downloads;
	const flow = dict.tools;
	const steps = [sd.groups.server, flow.options, flow.review];
	function go(next: number) {
		if (next !== step) setJob(null);
		setStep(next);
		stepNav.current?.querySelectorAll('button')[next]?.focus({ preventScroll: true });
		stepNav.current?.scrollIntoView({ block: 'start' });
	}

	useLinked((linked) => {
		setS(linked);
		setFrom(presetOf(linked) ?? '');
		document.getElementById('setup')?.scrollIntoView();
	});

	const preset = presetOf(s);
	const folder = slug(s.name);
	// A stable release goes by its own version, and a nightly by the Minecraft version it's for.
	const made = release.tag.startsWith('v') ? `calcite-${release.tag.slice(1)}` : release.version;
	const add = useMemo(() => files(s, defaults, icon?.png ?? null), [s, defaults, icon]);
	const calcite = calciteProperties(s, defaults);
	const listedCount = s.players.filter((p) => idOn(s, p)).length;

	const warnings = warningsFor(s, sd);

	const build = async (which: TargetId) => {
		const t = TARGETS[which];
		const cacheKey = `${release.tag}/${which}`;
		const name = `${folder}-${made}-${which}.${t.ext}`;
		try {
			let src = fetched.current[cacheKey];
			if (!src) {
				setJob({ label: sd.job.fetching, value: 0 });
				const r = await fetch(`/download/archive/${release.tag}/${t.file}`);
				if (!r.ok || !r.body) throw new Error(tpl(sd.job.fetchError, { status: r.status }));
				const total = Number(r.headers.get('content-length')) || sizes[which] || 0;
				const reader = r.body.getReader();
				const parts: Uint8Array[] = [];
				let got = 0, shown = 0;
				for (;;) {
					const { done, value } = await reader.read();
					if (done) break;
					parts.push(value);
					got += value.length;
					if (total && got - shown > 262_144) {
						shown = got;
						setJob({ label: tpl(sd.job.fetchingProgress, { got: mb(got), total: mb(total) }), value: Math.min(0.99, got / total) });
					}
				}
				src = new Uint8Array(got);
				let at = 0;
				for (const p of parts) {
					src.set(p, at);
					at += p.length;
				}
				fetched.current[cacheKey] = src;
			}
			setJob({ label: tpl(add.length === 1 ? sd.job.addingOne : sd.job.addingMany, { n: add.length }) });
			const blob = t.ext === 'zip' ? rezip(src, folder, add) : await retar(src, folder, add);
			save(blob, name);
			setJob({ label: name, value: 1, done: sd.job.saved });
			toast(tpl(sd.job.savedToast, { name }));
		} catch (e) {
			setJob({ label: sd.job.failedTitle, error: tpl(sd.job.failedBody, { error: (e as Error).message }) });
		}
	};

	const share = async () => {
		const url = `${location.origin}${location.pathname}#setup=${encode(s)}`;
		try {
			await navigator.clipboard.writeText(url);
			toast(icon ? sd.preview.copyLinkNoIconToast : sd.preview.copyLinkToast);
		} catch {
			toast(dl.copyFailed);
		}
	};

	const current = TARGETS[target];
	const busy = job !== null && job.value !== 1 && !job.error;
	const unavailable = available !== undefined && !available.includes(target);

	const download = (
		<div className="grid justify-items-start gap-4">
			<Button busy={busy} disabled={busy || unavailable} onClick={() => build(target)}>
				{tpl(sd.preview.configured, { label: current.label })}
			</Button>
			{unavailable && <p className="font-mono text-xs text-soft">{availabilityUnknown ? dl.availabilityUnknown : current.cpu === 'legacy' ? dl.legacyUnavailable : dl.publishedNextNightly}</p>}
		</div>
	);

	const progress = job && (job.error ? <Callout title={job.label}>{job.error}</Callout> : <Progress label={job.label} value={job.value} done={job.done} />);
	const fromPresetName = sd.presets[from]?.name ?? PRESETS.find((p) => p.id === from)?.name ?? from;

	return (
		<div className="grid gap-7">
			<nav ref={stepNav} aria-label={flow.options} className="grid scroll-mt-24 grid-cols-3 rule">
				{steps.map((label, i) => (
					<button key={label} disabled={busy} aria-current={i === step ? 'step' : undefined} onClick={() => go(i)}
						className="flex flex-col items-center justify-center gap-1 px-1 py-3 text-sm font-bold hover:underline aria-current:bg-ink aria-current:text-paper sm:flex-row sm:gap-3 sm:text-base">
						<span className="font-mono text-xs">0{i + 1}</span>{label}
					</button>
				))}
			</nav>
			<div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-16">
				<div className="grid min-w-0 content-start gap-6">
					<div className={step === 0 ? 'grid gap-5' : 'hidden'}>
						<span className="label">{sd.startFrom}</span>
						<Presets preset={preset} onPick={(p) => { setS((x) => applyPreset(x, p)); setFrom(p.id); }} />
						<p aria-live="polite" className="min-h-10 text-sm">{preset ? sd.presets[preset].about : from && tpl(sd.changed, { name: fromPresetName })}</p>
						<Field label={sd.server.name} placeholder="calcite" value={s.name} maxLength={60} onChange={(e) => put('name', e.target.value)} hint={tpl(sd.server.nameHint, { folder })} />
						<Group title={flow.appearance}>
							<MotdFields motd={s.motd} onChange={(motd) => put('motd', motd)} />
							<IconPicker {...picker} />
						</Group>
					</div>

					<div className={step === 1 ? 'grid min-w-0 gap-2' : 'hidden'}>
						<AccessFields s={s} set={set} />
						<Group title={sd.groups.game}>
							<GameFields s={s} set={set} />
						</Group>
						<Group title={sd.groups.world}>
							<WorldFields s={s} set={set} />
						</Group>
						<Group title={sd.groups.running}>
							<PortField s={s} set={set} />
							<div className="grid gap-6 md:grid-cols-2">
								<PauseField s={s} set={set} />
								<Field label={sd.running.loginThrottle} type="number" min={0} max={60000} step={500} value={s.loginThrottle} onChange={(e) => put('loginThrottle', Math.min(60000, Math.max(0, Number(e.target.value) || 0)))} hint={sd.running.loginThrottleHint} />
							</div>
							<Segmented
								label={sd.running.dashboard}
								name="dashboard"
								options={DASHBOARDS.map((d) => ({ value: d, label: sd.running.dashboards[d] }))}
								value={s.dashboard}
								onChange={(v) => put('dashboard', v as SetupT['dashboard'])}
							/>
							<p className="-mt-3 max-w-[62ch] text-[15px] leading-normal">{sd.running.dashboardHelp}</p>
						</Group>
					</div>
					{step === 2 && <div className="grid min-w-0 gap-5">
						<div className="grid gap-2 font-mono text-sm [overflow-wrap:anywhere]">
							<b>{folder}-{release.version}-{target}.{current.ext}</b>
							<ul className="grid gap-1 border-l border-dotted pl-4">
								{add.map((f) => <li key={f.name}>{folder}/{f.name}</li>)}
							</ul>
						</div>
						{warnings.map((w) => (
							<Callout key={w} title={sd.preview.beforeYouStart}>
								{w}
								<button type="button" disabled={busy} className="link ml-2" onClick={() => go(1)}>{flow.options}</button>
							</Callout>
						))}
						{download}
						{progress}
						<div className="flex flex-wrap gap-x-6 gap-y-2 text-[15px]">
							<button type="button" className="link" onClick={share}>
								{sd.preview.copyLink}
							</button>
							<button type="button" className="link" onClick={() => save(zipOf(folder, add), `${folder}-setup.zip`)}>
								{sd.preview.justFiles}
							</button>
						</div>
						<h3 className="text-xl font-bold">{sd.preview.howToStart}</h3>
						<CodeBlock code={startCommand(current, `${folder}-${release.version}-${target}.${current.ext}`, folder)} lang={current.lang} comment={null} className="[&_pre]:whitespace-pre-wrap [&_pre]:[overflow-wrap:anywhere]" />
						<p className="text-sm">{flow.eula}</p>
					</div>}
					<div className="flex flex-wrap justify-between gap-3">
						{step > 0 && <Button variant="secondary" disabled={busy} onClick={() => go(step - 1)}>← {steps[step - 1]}</Button>}
						{step < 2 && <Button className="ml-auto" onClick={() => go(step + 1)}>{steps[step + 1]} →</Button>}
					</div>
				</div>
				<aside className="grid min-w-0 content-start gap-5 self-start lg:sticky lg:top-24 [&>*]:min-w-0">
					<div className="grid gap-2">
						<span className="label">{sd.preview.inServerList}</span>
						<ServerRow s={s} icon={icon?.url ?? null} />
					</div>
					<dl className="grid gap-2 text-sm">
						{[
							[dl.system, <a className="link" key="build" href="#build">{current.label} · {release.tag.startsWith('v') ? `Calcite ${release.tag.slice(1)}` : release.version} ↑</a>],
							[sd.game.mode, `${sd.game.modes[s.gamemode]} · ${s.hardcore ? sd.game.hardcore : sd.game.difficulties[s.difficulty]}`],
							[sd.groups.world, sd.world.worlds[s.worldType]],
							[sd.game.maxPlayers, s.maxPlayers],
							[sd.groups.access, s.whitelist ? listedCount : sd.game.off],
						].map(([label, value]) => (
							<div key={String(label)} className="flex justify-between gap-4 rule-b pb-2">
								<dt>{label}</dt><dd className="text-right font-bold">{value}</dd>
							</div>
						))}
					</dl>
					<Disclosure summary={sd.preview.theFiles}>
						<Tabs
							label={sd.preview.theFiles}
							tabs={[
								...fileTabs(s, sd),
								{
									title: 'calcite.properties',
									content: calcite ? <CodeBlock code={calcite.trimEnd()} lang="properties" className="max-h-[420px] overflow-y-auto" /> : <p className="text-[15px] leading-normal">{sd.preview.notWrittenCalcite}</p>,
								},
							]}
						/>
					</Disclosure>
				</aside>
			</div>
		</div>
	);
}
