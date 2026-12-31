'use client';

// The settings of server.properties, in the groups the download page's setup and the
// server.properties generator show them in. Every one is vanilla's; Calcite's own are in setup.tsx.

import { useLocale } from '@/components/locale-provider';
import { Button } from '@/components/ui/button';
import { Disclosure } from '@/components/ui/feedback';
import { Field, Select, Switch } from '@/components/ui/form';
import { CodeBlock } from '@/components/ui/overlay';
import { Slider } from '@/components/ui/slider';
import { t as tpl, type ClientDict } from '@/lib/i18n/client-en';
import { DIFFICULTIES, idOn, MODES, opsJson, PRESETS, serverProperties, whitelistJson, WORLDS, type Preset, type Setup, type WorldType } from '@/lib/setup/settings';
import { Players } from './players';

interface Fields {
	s: Setup;
	set: (f: (s: Setup) => Setup) => void;
}

const putter = (set: Fields['set']) => <K extends keyof Setup>(k: K, v: Setup[K]) => set((x) => ({ ...x, [k]: v }));

// A random seed, as a signed 64-bit number, as vanilla picks one.
function randomSeed() {
	const b = new BigInt64Array(1);
	crypto.getRandomValues(b);
	return b[0].toString();
}

/** What to know before a server with this setup is started. */
export function warningsFor(s: Setup, sd: ClientDict['setup']): string[] {
	const out: string[] = [];
	if (!s.onlineMode) out.push(sd.preview.warnOnlineOff);
	if (s.whitelist && !s.players.some((p) => idOn(s, p))) out.push(sd.preview.warnWhitelistEmpty);
	const missing = s.onlineMode ? s.players.filter((p) => p.missing) : [];
	if (missing.length) {
		out.push(tpl(missing.length === 1 ? sd.preview.warnMissingOne : sd.preview.warnMissingMany, { names: missing.map((p) => p.name).join(', ') }));
	}
	return out;
}

/** The files any server reads, as tabs. `any` is for a server that may not be Calcite. */
export function fileTabs(s: Setup, sd: ClientDict['setup'], any = false) {
	const none = (text: string) => <p className="text-[15px] leading-normal">{text}</p>;
	const listed = s.players.filter((p) => idOn(s, p));
	return [
		{ title: 'server.properties', content: <CodeBlock code={serverProperties(s, any).trimEnd()} lang="properties" /> },
		{ title: 'whitelist.json', content: listed.length ? <CodeBlock code={whitelistJson(s).trimEnd()} lang="json" /> : none(sd.preview.notWrittenWhitelist) },
		{ title: 'ops.json', content: listed.some((p) => p.op) ? <CodeBlock code={opsJson(s).trimEnd()} lang="json" /> : none(sd.preview.notWrittenOps) },
	];
}

export function Group({ title, children }: { title: string; children: React.ReactNode }) {
	return (
		<Disclosure big summary={title}>
			<div className="grid gap-6">{children}</div>
		</Disclosure>
	);
}

export function Presets({ preset, onPick }: { preset: string | null; onPick: (p: Preset) => void }) {
	const { dict } = useLocale();
	return (
		<div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
			{PRESETS.map((p) => (
				<button key={p.id} type="button" aria-pressed={preset === p.id} onClick={() => onPick(p)}
					className="rule px-2 py-3 font-bold hover:underline aria-pressed:bg-ink aria-pressed:text-paper">
					{dict.setup.presets[p.id].name}
				</button>
			))}
		</div>
	);
}

export function AccessFields({ s, set, heading: Heading = 'h3' }: Fields & { heading?: 'h2' | 'h3' }) {
	const sd = useLocale().dict.setup;
	const put = putter(set);
	return (
		<div className="grid gap-4 rule-b pb-5">
			<Heading className="text-xl font-bold">{sd.groups.access}</Heading>
			<Switch checked={s.whitelist} onChange={(e) => put('whitelist', e.target.checked)}>
				{sd.access.whitelist}
			</Switch>
			<Switch checked={s.onlineMode} onChange={(e) => put('onlineMode', e.target.checked)}>{sd.access.onlineMode}</Switch>
			<Players s={s} set={set} />
			<p className="max-w-[62ch] text-sm leading-normal">{s.onlineMode ? sd.access.helpOnline : sd.access.helpOffline}</p>
		</div>
	);
}

export function GameFields({ s, set }: Fields) {
	const { game } = useLocale().dict.setup;
	const put = putter(set);
	return (
		<>
			<div className="grid gap-6 sm:grid-cols-2">
				<Select label={game.mode} value={s.gamemode} onChange={(e) => put('gamemode', e.target.value as Setup['gamemode'])}>
					{MODES.map((m) => <option key={m} value={m}>{game.modes[m]}</option>)}
				</Select>
				{s.hardcore ? (
					<div className="grid gap-1.5">
						<span className="label">{game.difficulty}</span>
						<div className="flex items-center gap-3">
							<span className="bg-ink px-3.5 py-[9px] font-mono text-[13px] leading-none text-paper">{game.difficulties.hard}</span>
							<span className="font-mono text-xs text-soft">{game.hardcoreAlways}</span>
						</div>
					</div>
				) : (
					<Select label={game.difficulty} value={s.difficulty} onChange={(e) => put('difficulty', e.target.value as Setup['difficulty'])}>
						{DIFFICULTIES.map((d) => <option key={d} value={d}>{game.difficulties[d]}</option>)}
					</Select>
				)}
			</div>
			<div className="flex flex-wrap gap-x-8 gap-y-3">
				<Switch checked={s.hardcore} onChange={(e) => put('hardcore', e.target.checked)}>
					{game.hardcore}
				</Switch>
				<Switch checked={s.forceGamemode} onChange={(e) => put('forceGamemode', e.target.checked)}>
					{tpl(game.forceGamemode, { mode: game.modes[s.gamemode] })}
				</Switch>
				<Switch checked={s.allowFlight} onChange={(e) => put('allowFlight', e.target.checked)}>
					{game.allowFlight}
				</Switch>
			</div>
			<div className="grid gap-6 md:grid-cols-2">
				<Slider label={game.maxPlayers} min={1} max={200} value={s.maxPlayers} onValueChange={(v) => put('maxPlayers', v)} />
				<Slider
					label={game.spawnProtection}
					min={0}
					max={64}
					value={s.spawnProtection}
					format={(v) => (v === 0 ? game.off : tpl(v === 1 ? game.blockOne : game.blockMany, { n: v }))}
					onValueChange={(v) => put('spawnProtection', v)}
				/>
			</div>
		</>
	);
}

export function WorldFields({ s, set }: Fields) {
	const { world } = useLocale().dict.setup;
	const put = putter(set);
	return (
		<>
			<div className="grid gap-6 md:grid-cols-2">
				<Select label={world.type} value={s.worldType} onChange={(e) => put('worldType', e.target.value as WorldType)}>
					{WORLDS.map((w) => (
						<option key={w.id} value={w.id}>
							{world.worlds[w.id]}
						</option>
					))}
				</Select>
				<div className="flex items-end gap-3">
					<Field label={world.seed} placeholder={world.seedPlaceholder} value={s.seed} maxLength={60} onChange={(e) => put('seed', e.target.value)} className="min-w-0 flex-1" />
					<Button variant="secondary" size="sm" className="mb-2.5" onClick={() => put('seed', randomSeed())}>
						{world.pickOne}
					</Button>
				</div>
				<Field label={world.folder} value={s.levelName} maxLength={60} placeholder="world" onChange={(e) => put('levelName', e.target.value.replace(/[\\/:*?"<>|]/g, ''))} hint={world.folderHint} />
				<div className="flex items-end pb-3">
					<Switch checked={s.structures} onChange={(e) => put('structures', e.target.checked)}>
						{world.structures}
					</Switch>
				</div>
			</div>
			<div className="grid gap-6 md:grid-cols-2">
				<Slider label={world.viewDistance} min={2} max={32} value={s.viewDistance} unit={world.chunks} onValueChange={(v) => put('viewDistance', v)} />
				<Slider label={world.simulationDistance} min={2} max={32} value={s.simulationDistance} unit={world.chunks} onValueChange={(v) => put('simulationDistance', v)} />
			</div>
		</>
	);
}

export function PortField({ s, set }: Fields) {
	const { server } = useLocale().dict.setup;
	return <Field label={server.port} type="number" min={1} max={65535} value={s.port} onChange={(e) => putter(set)('port', Math.min(65535, Math.max(1, Number(e.target.value) || 25565)))} hint={server.portHint} />;
}

export function PauseField({ s, set }: Fields) {
	const { running } = useLocale().dict.setup;
	return <Slider label={running.pauseWhenEmpty} min={0} max={300} step={10} value={s.pauseWhenEmpty} format={(v) => (v === 0 ? running.never : tpl(running.seconds, { n: v }))} onValueChange={(v) => putter(set)('pauseWhenEmpty', v)} />;
}
