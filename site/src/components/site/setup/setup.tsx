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
import { Tabs } from '@/components/ui/tabs';
import { mb, startCommand, TARGETS, type ReleaseLine, type TargetId } from '@/lib/downloads';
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

function Group({ title, children }: { title: string; children: React.ReactNode }) {
	return (
		<Disclosure big summary={title}>
			<div className="grid gap-6">{children}</div>
		</Disclosure>
	);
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
	const [icon, setIcon] = useState<{ png: Uint8Array; url: string } | null>(null);
	const [from, setFrom] = useState<string>('vanilla');
	const [job, setJob] = useState<Job | null>(null);
	const fetched = useRef<Record<string, Uint8Array>>({});
	const motdAt = useRef(0);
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
		return () => {
			live = false;
		};
	}, []);

	const preset = presetOf(s);
	const folder = slug(s.name);
	// A stable release goes by its own version, and a nightly by the Minecraft version it's for.
	const made = release.tag.startsWith('v') ? `calcite-${release.tag.slice(1)}` : release.version;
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
						<div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
							{PRESETS.map((p) => (
								<button key={p.id} type="button" aria-pressed={preset === p.id}
									onClick={() => { setS((x) => applyPreset(x, p)); setFrom(p.id); }}
									className="rule px-2 py-3 font-bold hover:underline aria-pressed:bg-ink aria-pressed:text-paper">
									{sd.presets[p.id].name}
								</button>
							))}
						</div>
						<p aria-live="polite" className="min-h-10 text-sm">{preset ? sd.presets[preset].about : from && tpl(sd.changed, { name: fromPresetName })}</p>
						<Field label={sd.server.name} placeholder="calcite" value={s.name} maxLength={60} onChange={(e) => put('name', e.target.value)} hint={tpl(sd.server.nameHint, { folder })} />
						<Group title={flow.appearance}>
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
					</div>

					<div className={step === 1 ? 'grid min-w-0 gap-2' : 'hidden'}>
						<div className="grid gap-4 rule-b pb-5">
							<h3 className="text-xl font-bold">{sd.groups.access}</h3>
							<Switch checked={s.whitelist} onChange={(e) => put('whitelist', e.target.checked)}>
								{sd.access.whitelist}
							</Switch>
							<Switch checked={s.onlineMode} onChange={(e) => put('onlineMode', e.target.checked)}>{sd.access.onlineMode}</Switch>
							<Players s={s} set={set} />
							<p className="max-w-[62ch] text-sm leading-normal">{s.onlineMode ? sd.access.helpOnline : sd.access.helpOffline}</p>
						</div>
						<Group title={sd.groups.game}>
							<div className="grid gap-6 sm:grid-cols-2">
								<Select label={sd.game.mode} value={s.gamemode} onChange={(e) => put('gamemode', e.target.value as SetupT['gamemode'])}>
									{MODES.map((m) => <option key={m} value={m}>{sd.game.modes[m]}</option>)}
								</Select>
								{s.hardcore ? (
									<div className="grid gap-1.5">
										<span className="label">{sd.game.difficulty}</span>
										<div className="flex items-center gap-3">
											<span className="bg-ink px-3.5 py-[9px] font-mono text-[13px] leading-none text-paper">{sd.game.difficulties.hard}</span>
											<span className="font-mono text-xs text-soft">{sd.game.hardcoreAlways}</span>
										</div>
									</div>
								) : (
									<Select label={sd.game.difficulty} value={s.difficulty} onChange={(e) => put('difficulty', e.target.value as SetupT['difficulty'])}>
										{DIFFICULTIES.map((d) => <option key={d} value={d}>{sd.game.difficulties[d]}</option>)}
									</Select>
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

						<Group title={sd.groups.running}>
							<Field label={sd.server.port} type="number" min={1} max={65535} value={s.port} onChange={(e) => put('port', Math.min(65535, Math.max(1, Number(e.target.value) || 25565)))} hint={sd.server.portHint} />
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
								{ title: 'server.properties', content: <CodeBlock code={serverProperties(s).trimEnd()} lang="properties" /> },
								{ title: 'whitelist.json', content: listedCount ? <CodeBlock code={whitelistJson(s).trimEnd()} lang="json" /> : <p className="text-[15px] leading-normal">{sd.preview.notWrittenWhitelist}</p> },
								{ title: 'ops.json', content: s.players.some((p) => p.op && idOn(s, p)) ? <CodeBlock code={opsJson(s).trimEnd()} lang="json" /> : <p className="text-[15px] leading-normal">{sd.preview.notWrittenOps}</p> },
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
