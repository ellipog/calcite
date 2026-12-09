'use client';

// The download page's setup: a preset to start from, the settings a new server needs on its first
// day, and the nightly with them in it. The archive is fetched through /download/archive (GitHub
// sends no CORS headers) and the files go in here, in the browser (lib/setup/archive.ts), so what's
// set never leaves the page. Player names are the one thing sent anywhere, to be looked up.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocale } from '@/components/locale-provider';
import { Button } from '@/components/ui/button';
import { Callout, Disclosure } from '@/components/ui/feedback';
import { Field, Segmented, Select, Switch } from '@/components/ui/form';
import { CodeBlock, useToast } from '@/components/ui/overlay';
import { Progress } from '@/components/ui/progress';
import { Slider } from '@/components/ui/slider';
import { Sub } from '@/components/ui/sub';
import { Tabs } from '@/components/ui/tabs';
import { cn } from '@/lib/cn';
import {
	ARCH_OPTIONS,
	DEFAULT_RELEASE_LINE,
	detectTarget,
	mb,
	OS_OPTIONS,
	RELEASE_LINES,
	startCommand,
	targetFor,
	TARGETS,
	type Arch,
	type Os,
	type ReleaseLine,
	type TargetId,
} from '@/lib/downloads';
import { t as tpl } from '@/lib/i18n/client-en';
import { retar, rezip, zipOf } from '@/lib/setup/archive';
import {
	applyPreset,
	calciteProperties,
	COLOURS,
	DASHBOARDS,
	decode,
	DEFAULTS,
	DIFFICULTIES,
	encode,
	files,
	FORMATS,
	idOn,
	MODES,
	opsJson,
	plainMotd,
	presetOf,
	PRESETS,
	serverProperties,
	slug,
	whitelistJson,
	WORLDS,
	type Setup as SetupT,
	type WorldType,
} from '@/lib/setup/settings';
import { IconPicker, ServerRow, toIcon, type Fit } from './parts';
import { Players } from './players';

const OS_LABELS = OS_OPTIONS.map((o) => o.label);

interface Job {
	label: string;
	value?: number;
	done?: string;
	error?: string;
}

function save(blob: Blob, name: string) {
	const a = document.createElement('a');
	a.href = URL.createObjectURL(blob);
	a.download = name;
	document.body.append(a);
	a.click();
	a.remove();
	setTimeout(() => URL.revokeObjectURL(a.href), 30_000);
}

// A random seed, as a signed 64-bit number, as vanilla picks one.
function randomSeed() {
	const b = new BigInt64Array(1);
	crypto.getRandomValues(b);
	return b[0].toString();
}

// A group of settings, its heading on a dotted rule.
function Group({ title, children, className }: { title: string; children: React.ReactNode; className?: string }) {
	return (
		<section className={cn('grid gap-6', className)}>
			<Sub first className="mb-0">
				{title}
			</Sub>
			{children}
		</section>
	);
}

export function Setup({
	defaults,
	sizes,
	available,
	release = DEFAULT_RELEASE_LINE,
	releaseLines = RELEASE_LINES,
	onReleaseChange,
}: {
	defaults: string;
	sizes: Partial<Record<TargetId, number>>;
	available?: TargetId[];
	release?: ReleaseLine;
	releaseLines?: readonly ReleaseLine[];
	onReleaseChange?: (tag: string) => void;
}) {
	const releaseOptions = useMemo(() => releaseLines.map((r) => ({ value: r.tag, label: r.version })), [releaseLines]);
	const [s, setS] = useState<SetupT>(DEFAULTS);
	const set = useCallback((f: (s: SetupT) => SetupT) => setS(f), []);
	const put = <K extends keyof SetupT>(k: K, v: SetupT[K]) => setS((x) => ({ ...x, [k]: v }));
	const [icon, setIcon] = useState<{ png: Uint8Array; url: string } | null>(null);
	const [from, setFrom] = useState<string>('vanilla');
	const [job, setJob] = useState<Job | null>(null);
	const [target, setTarget] = useState<TargetId>('windows-x64');
	const manualTarget = useRef(false);
	const fetched = useRef<Record<string, Uint8Array>>({});
	const motdAt = useRef(0);
	const toast = useToast();
	const { dict } = useLocale();
	const sd = dict.setup;
	const dl = dict.downloads;

	useEffect(() => {
		let live = true;
		const m = /^#setup=(.+)$/.exec(location.hash);
		const linked = m ? decode(m[1]) : null;
		if (linked) {
			queueMicrotask(() => {
				if (!live) return;
				setS(linked);
				setFrom(presetOf(linked) ?? '');
				document.getElementById('setup')?.scrollIntoView();
			});
		}
		detectTarget().then((d) => {
			if (!live || !d.detected || manualTarget.current) return;
			setTarget(d.target);
		});
		return () => {
			live = false;
		};
	}, []);

	const preset = presetOf(s);
	const folder = slug(s.name);
	const add = useMemo(() => files(s, defaults, icon?.png ?? null), [s, defaults, icon]);
	const calcite = calciteProperties(s, defaults);
	const listedCount = s.players.filter((p) => idOn(s, p)).length;

	const warnings: string[] = [];
	if (!s.onlineMode) warnings.push(sd.preview.warnOnlineOff);
	if (s.whitelist && listedCount === 0) warnings.push(sd.preview.warnWhitelistEmpty);
	const missing = s.onlineMode ? s.players.filter((p) => p.missing) : [];
	if (missing.length) {
		warnings.push(tpl(missing.length === 1 ? sd.preview.warnMissingOne : sd.preview.warnMissingMany, { names: missing.map((p) => p.name).join(', ') }));
	}

	const [image, setImage] = useState<Blob | null>(null);
	const [fit, setFit] = useState<Fit>('fill');
	useEffect(() => {
		if (!image) return;
		let live = true;
		toIcon(image, fit)
			.then(async (png) => {
				const bytes = new Uint8Array(await png.arrayBuffer());
				if (!live) return;
				setIcon((old) => {
					if (old) URL.revokeObjectURL(old.url);
					return { png: bytes, url: URL.createObjectURL(png) };
				});
			})
			.catch(() => {
				if (live) toast(sd.icon.browserCantRead);
			});
		return () => {
			live = false;
		};
	}, [image, fit, toast, sd.icon.browserCantRead]);
	const pickImage = (b: Blob | null) => {
		setImage(b);
		if (!b) {
			if (icon) URL.revokeObjectURL(icon.url);
			setIcon(null);
		}
	};

	const build = async (which: TargetId) => {
		const t = TARGETS[which];
		const cacheKey = `${release.tag}/${which}`;
		const name = `${folder}-${release.version}-${which}.${t.ext}`;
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

	const insert = (code: string) => {
		const i = motdAt.current;
		setS((x) => {
			const motd: [string, string] = [...x.motd];
			motd[i] = motd[i] + code;
			return { ...x, motd };
		});
	};

	const current = TARGETS[target];
	const busy = job !== null && job.value !== 1 && !job.error;
	const unavailable = available !== undefined && !available.includes(target);

	const pickOs = (label: string) => {
		manualTarget.current = true;
		const nextOs = (OS_OPTIONS.find((o) => o.label === label)?.id ?? 'windows') as Os;
		const nextArch: Arch = nextOs === 'macos' ? 'arm64' : current.arch;
		setTarget(targetFor(nextOs, nextArch));
	};

	const pickArch = (label: string) => {
		manualTarget.current = true;
		const nextArch = (ARCH_OPTIONS[current.os].find((a) => a.label === label)?.id ?? 'x64') as Arch;
		setTarget(targetFor(current.os, nextArch));
	};

	const downloads = (scope: 'main' | 'side') => (
		<div className="grid justify-items-start gap-4">
			<div className="flex flex-wrap items-end gap-x-5 gap-y-3">
				<Segmented label={dl.minecraft} name={`setup-mc-${scope}`} options={releaseOptions} value={release.tag} onChange={onReleaseChange} className="max-w-full!" />
				<Segmented label={dl.system} name={`setup-os-${scope}`} options={OS_LABELS} value={current.osLabel} onChange={pickOs} className="max-w-full!" />
				{current.os === 'macos' ? (
					<div className="grid gap-1.5">
						<span className="label">{dl.architecture}</span>
						<span className="justify-self-start bg-ink px-3.5 py-[9px] font-mono text-[13px] leading-none text-paper">{dl.appleSilicon}</span>
					</div>
				) : (
					<Segmented
						label={dl.architecture}
						name={`setup-arch-${scope}`}
						options={ARCH_OPTIONS[current.os].map((a) => a.label)}
						value={current.archLabel}
						onChange={pickArch}
						className="max-w-full!"
					/>
				)}
			</div>
			<Button busy={busy} disabled={busy || unavailable} onClick={() => build(target)}>
				{tpl(dl.downloadFor, { label: current.label })}
				{sizes[target] && <span className="ml-2 font-mono text-xs font-normal">{mb(sizes[target]!)}</span>}
			</Button>
			{unavailable && <p className="font-mono text-xs text-soft">{dl.publishedNextNightly}</p>}
		</div>
	);

	const fileList = add.map((f) => f.name).join(', ').replace(/, ([^,]*)$/, `${sd.preview.summaryAnd}$1`);
	const summary = (
		<>
			{sd.preview.summaryPrefix}
			<code className="font-mono text-[0.9em] text-ink">{folder}/</code>
			{tpl(sd.preview.summaryWith, { files: fileList })}
			{sd.preview.summarySuffix}
		</>
	);
	const progress = job && (job.error ? <Callout title={job.label}>{job.error}</Callout> : <Progress label={job.label} value={job.value} done={job.done} />);
	const fromPresetName = sd.presets[from]?.name ?? PRESETS.find((p) => p.id === from)?.name ?? from;

	return (
		<div className="grid gap-12">
			{/* ---- presets ---- */}
			<div className="grid gap-3">
				<div className="flex flex-wrap items-baseline justify-between gap-3">
					<span className="label">{sd.startFrom}</span>
					{!preset && from && <span className="font-mono text-xs text-soft">{tpl(sd.changed, { name: fromPresetName })}</span>}
				</div>
				<div role="radiogroup" aria-label={sd.startFrom} className="grid grid-cols-1 gap-3 xs:grid-cols-2 md:grid-cols-3 2xl:grid-cols-6">
					{PRESETS.map((p) => {
						const on = preset === p.id;
						const label = sd.presets[p.id] ?? { name: p.name, about: p.about };
						return (
							<button
								key={p.id}
								type="button"
								role="radio"
								aria-checked={on}
								onClick={() => {
									setS((x) => applyPreset(x, p));
									setFrom(p.id);
								}}
								className={cn('grid content-start gap-1.5 border p-4 text-left', on ? 'border-ink bg-ink text-paper' : 'border-dotted border-ink hover:border-solid')}
							>
								<b className="font-display text-lg leading-tight font-bold">{label.name}</b>
								<span className={cn('text-sm leading-snug', on ? 'text-paper' : 'text-deep')}>{label.about}</span>
							</button>
						);
					})}
				</div>
			</div>

			<div className="grid grid-cols-1 gap-x-16 gap-y-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)]">
				{/* ---- the settings ---- */}
				<div className="grid min-w-0 content-start gap-12">
					<Group title={sd.groups.server}>
						<div className="grid gap-6 md:grid-cols-2">
							<Field label={sd.server.name} placeholder="calcite" value={s.name} maxLength={60} onChange={(e) => put('name', e.target.value)} hint={tpl(sd.server.nameHint, { folder })} />
							<Field label={sd.server.port} type="number" min={1} max={65535} value={s.port} onChange={(e) => put('port', Math.min(65535, Math.max(1, Number(e.target.value) || 25565)))} hint={sd.server.portHint} />
						</div>
						<div className="grid gap-6 md:grid-cols-2">
							{[0, 1].map((i) => (
								<Field
									key={i}
									label={tpl(sd.server.motdLine, { n: i + 1 })}
									value={s.motd[i]}
									maxLength={120}
									placeholder={i === 1 ? sd.server.motdPlaceholder2 : undefined}
									onFocus={() => (motdAt.current = i)}
									onChange={(e) => {
										const motd: [string, string] = [...s.motd];
										motd[i] = e.target.value;
										put('motd', motd);
									}}
									hint={plainMotd(s.motd[i]).length > 45 ? tpl(sd.server.motdHint, { n: plainMotd(s.motd[i]).length }) : undefined}
								/>
							))}
						</div>
						<Disclosure summary={sd.server.coloursAndFormats}>
							<p className="mb-3 max-w-[60ch] text-sm leading-normal">{sd.server.coloursHelp}</p>
							<div className="flex flex-wrap gap-1.5">
								{[...Object.keys(COLOURS).map((k) => [k, sd.server.colours[k] ?? COLOURS[k].name] as const), ...Object.keys(FORMATS).map((k) => [k, sd.server.formats[k] ?? FORMATS[k]] as const)].map(([k, name]) => (
									<Button key={k} variant="secondary" size="sm" onClick={() => insert(`&${k}`)}>
										&amp;{k} {name}
									</Button>
								))}
							</div>
						</Disclosure>
						<IconPicker icon={icon?.url ?? null} fit={fit} onFit={setFit} onImage={pickImage} onError={toast} />
					</Group>

					<Group title={sd.groups.game}>
						<div className="flex flex-wrap gap-x-10 gap-y-6">
							<Segmented
								label={sd.game.mode}
								name="gamemode"
								options={MODES.map((m) => ({ value: m, label: sd.game.modes[m] }))}
								value={s.gamemode}
								onChange={(v) => put('gamemode', v as SetupT['gamemode'])}
								className="max-w-full!"
							/>
							{s.hardcore ? (
								<div className="grid gap-1.5">
									<span className="label">{sd.game.difficulty}</span>
									<div className="flex items-center gap-3">
										<span className="bg-ink px-3.5 py-[9px] font-mono text-[13px] leading-none text-paper">{sd.game.difficulties.hard}</span>
										<span className="font-mono text-xs text-soft">{sd.game.hardcoreAlways}</span>
									</div>
								</div>
							) : (
								<Segmented
									label={sd.game.difficulty}
									name="difficulty"
									options={DIFFICULTIES.map((d) => ({ value: d, label: sd.game.difficulties[d] }))}
									value={s.difficulty}
									onChange={(v) => put('difficulty', v as SetupT['difficulty'])}
									className="max-w-full!"
								/>
							)}
						</div>
						<div className="flex flex-wrap gap-x-8 gap-y-3">
							<Switch checked={s.hardcore} onChange={(e) => put('hardcore', e.target.checked)}>
								{sd.game.hardcore}
							</Switch>
							<Switch checked={s.forceGamemode} onChange={(e) => put('forceGamemode', e.target.checked)}>
								{tpl(sd.game.forceGamemode, { mode: sd.game.modes[s.gamemode] })}
							</Switch>
							<Switch checked={s.allowFlight} onChange={(e) => put('allowFlight', e.target.checked)}>
								{sd.game.allowFlight}
							</Switch>
						</div>
						<div className="grid gap-6 md:grid-cols-2">
							<Slider label={sd.game.maxPlayers} min={1} max={200} value={s.maxPlayers} onValueChange={(v) => put('maxPlayers', v)} />
							<Slider
								label={sd.game.spawnProtection}
								min={0}
								max={64}
								value={s.spawnProtection}
								format={(v) => (v === 0 ? sd.game.off : tpl(v === 1 ? sd.game.blockOne : sd.game.blockMany, { n: v }))}
								onValueChange={(v) => put('spawnProtection', v)}
							/>
						</div>
					</Group>

					<Group title={sd.groups.world}>
						<div className="grid gap-6 md:grid-cols-2">
							<Select label={sd.world.type} value={s.worldType} onChange={(e) => put('worldType', e.target.value as WorldType)}>
								{WORLDS.map((w) => (
									<option key={w.id} value={w.id}>
										{sd.world.worlds[w.id]}
									</option>
								))}
							</Select>
							<div className="flex items-end gap-3">
								<Field label={sd.world.seed} placeholder={sd.world.seedPlaceholder} value={s.seed} maxLength={60} onChange={(e) => put('seed', e.target.value)} className="min-w-0 flex-1" />
								<Button variant="secondary" size="sm" className="mb-2.5" onClick={() => put('seed', randomSeed())}>
									{sd.world.pickOne}
								</Button>
							</div>
							<Field label={sd.world.folder} value={s.levelName} maxLength={60} placeholder="world" onChange={(e) => put('levelName', e.target.value.replace(/[\\/:*?"<>|]/g, ''))} hint={sd.world.folderHint} />
							<div className="flex items-end pb-3">
								<Switch checked={s.structures} onChange={(e) => put('structures', e.target.checked)}>
									{sd.world.structures}
								</Switch>
							</div>
						</div>
						<div className="grid gap-6 md:grid-cols-2">
							<Slider label={sd.world.viewDistance} min={2} max={32} value={s.viewDistance} unit={sd.world.chunks} onValueChange={(v) => put('viewDistance', v)} />
							<Slider label={sd.world.simulationDistance} min={2} max={32} value={s.simulationDistance} unit={sd.world.chunks} onValueChange={(v) => put('simulationDistance', v)} />
						</div>
					</Group>

					<Group title={sd.groups.access}>
						<div className="flex flex-wrap gap-x-8 gap-y-3">
							<Switch checked={s.whitelist} onChange={(e) => put('whitelist', e.target.checked)}>
								{sd.access.whitelist}
							</Switch>
							<Switch checked={s.onlineMode} onChange={(e) => put('onlineMode', e.target.checked)}>
								{sd.access.onlineMode}
							</Switch>
						</div>
						<p className="max-w-[62ch] text-[15px] leading-normal">{s.onlineMode ? sd.access.helpOnline : sd.access.helpOffline}</p>
						<Players s={s} set={set} />
					</Group>

					<Group title={sd.groups.running}>
						<div className="grid gap-6 md:grid-cols-2">
							<Slider label={sd.running.pauseWhenEmpty} min={0} max={300} step={10} value={s.pauseWhenEmpty} format={(v) => (v === 0 ? sd.running.never : tpl(sd.running.seconds, { n: v }))} onValueChange={(v) => put('pauseWhenEmpty', v)} />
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

					<Group title={sd.groups.download}>
						{downloads('main')}
						<p className="text-sm leading-normal">{summary}</p>
						{progress}
					</Group>
				</div>

				{/* ---- the preview and the download ---- */}
				<aside className="grid min-w-0 content-start gap-8 lg:sticky lg:top-24 lg:self-start [&>*]:min-w-0">
					<div className="grid gap-2">
						<span className="label">{sd.preview.inServerList}</span>
						<ServerRow s={s} icon={icon?.url ?? null} />
					</div>

					<div className="grid gap-4 rule p-5">
						{downloads('side')}
						<p className="text-sm leading-normal">{summary}</p>
						{progress}
						{warnings.map((w) => (
							<Callout key={w} title={sd.preview.beforeYouStart}>
								{w}
							</Callout>
						))}
						<div className="flex flex-wrap gap-x-6 gap-y-2 text-[15px]">
							<button type="button" className="link" onClick={share}>
								{sd.preview.copyLink}
							</button>
							<button type="button" className="link" onClick={() => save(zipOf(folder, add), `${folder}-setup.zip`)}>
								{sd.preview.justFiles}
							</button>
						</div>
						<Disclosure summary={sd.preview.howToStart}>
							<div className="grid gap-3 pb-1">
								<CodeBlock code={startCommand(current, `${folder}-${release.version}-${target}.${current.ext}`, folder)} lang={current.lang} comment={null} />
							</div>
						</Disclosure>
					</div>

					<Tabs
						label={sd.preview.theFiles}
						tabs={[
							{ title: 'server.properties', content: <CodeBlock code={serverProperties(s).trimEnd()} lang="properties" /> },
							{ title: 'whitelist.json', content: listedCount ? <CodeBlock code={whitelistJson(s).trimEnd()} lang="json" /> : <p className="text-[15px] leading-normal">{sd.preview.notWrittenWhitelist}</p> },
							{ title: 'ops.json', content: s.players.some((p) => p.op && idOn(s, p)) ? <CodeBlock code={opsJson(s).trimEnd()} lang="json" /> : <p className="text-[15px] leading-normal">{sd.preview.notWrittenOps}</p> },
							{
								title: 'calcite.properties',
								content: calcite ? <CodeBlock code={calcite.trimEnd()} lang="properties" className="max-h-[420px] overflow-y-auto" /> : <p className="text-[15px] leading-normal">{sd.preview.notWrittenCalcite}</p>,
							},
						]}
					/>
				</aside>
			</div>
		</div>
	);
}
