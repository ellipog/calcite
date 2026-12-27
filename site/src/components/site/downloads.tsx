'use client';

// Interactive nightly build selector and full target table for the download page.
// Auto-detects the visitor's OS and CPU architecture after hydration so their build is selected
// first while keeping every target, the Legacy x86-64-v2 ones too, one click away.

import { useEffect, useRef, useState } from 'react';
import { useLocale } from '@/components/locale-provider';
import { Button, buttonClass } from '@/components/ui/button';
import { Disclosure, Table } from '@/components/ui/feedback';
import { Select } from '@/components/ui/form';
import { CodeBlock, useToast } from '@/components/ui/overlay';
import { cn } from '@/lib/cn';
import {
	detectTarget,
	mb,
	targetAvailability,
	releaseDownloadBase,
	installCommand,
	startCommand,
	TARGET_LIST,
	releasePageUrl,
	TARGETS,
	type BuildTarget,
	type downloadVersionOptions,
	type Nightly,
	type ReleaseLine,
	type TargetId,
} from '@/lib/downloads';
import { t as tpl, type ClientDict } from '@/lib/i18n/client-en';

function localizedRequirements(target: BuildTarget, n: Nightly | null, d: ClientDict['downloads']): string {
	if (target.os === 'windows') return target.arch === 'x64' ? d.reqWin64 : d.reqWinArm;
	if (target.id === 'macos-arm64') return d.reqMac;
	const glibc = n?.glibc_by_arch?.[target.arch] ?? n?.glibc;
	return glibc ? tpl(d.reqLinuxGlibc, { arch: target.archLabel, glibc }) : tpl(d.reqLinuxNoGlibc, { arch: target.archLabel });
}

// Which x86-64 build this is, Standard (AVX2) or Legacy (CAL-2107); nothing for Arm.
function cpuNote(target: BuildTarget, d: ClientDict['downloads']): string | null {
	if (target.cpu === 'standard') return d.cpuStandard;
	if (target.cpu === 'legacy') return d.cpuLegacy;
	return null;
}

// The nightly or the stable release, side by side with what each is.
export function BuildChoice({ version, stable, onChange }: { version: string; stable: boolean; onChange: (stable: boolean) => void }) {
	const { dict } = useLocale();
	const d = dict.downloads;
	const choices = [
		{ value: 'nightly', checked: !stable, title: d.nightly, note: d.nightlyNote },
		{ value: 'stable', checked: stable, title: tpl(d.stable, { version }), note: d.stableNote },
	];
	return (
		<div role="radiogroup" aria-label={d.build} className="mb-7 grid rule sm:grid-cols-2 lg:mb-10">
			{choices.map((c, i) => (
				<label key={c.value} className="relative grid cursor-pointer">
					<input type="radio" name="build" value={c.value} checked={c.checked} onChange={() => onChange(c.value === 'stable')} data-ring="next" className="peer absolute m-0 size-px opacity-0" />
					<span
						className={cn(
							'grid content-start gap-1.5 bg-size-[8px_8px] px-5 py-4 peer-checked:bg-(image:--solid) peer-checked:text-paper sm:px-7 sm:py-5 [:not(:checked)+&]:hover:underline [:not(:checked)+&]:hover:decoration-2 [:not(:checked)+&]:hover:underline-offset-4',
							i > 0 && 'rule-t sm:rule-l sm:border-t-0',
						)}
					>
						<span className="font-display text-2xl leading-none font-bold tracking-tight">{c.title}</span>
						<span className="text-sm leading-normal">{c.note}</span>
					</span>
				</label>
			))}
		</div>
	);
}

export function Downloads({
	selected,
	setupTitle,
	nightly,
	archives,
	releaseKnown,
	release,
	stable,
	versions,
	onReleaseChange,
	onTargetChange,
}: {
	selected: TargetId;
	setupTitle: string;
	nightly: Nightly | null;
	archives: ReadonlySet<string> | null;
	releaseKnown: boolean;
	release: ReleaseLine;
	stable: boolean;
	versions: ReturnType<typeof downloadVersionOptions>;
	onReleaseChange: (tag: string) => void;
	onTargetChange: (id: TargetId) => void;
}) {
	const [detected, setDetected] = useState<TargetId | null>(null);
	const manual = useRef(false);
	const toast = useToast();
	const { dict, href, intl } = useLocale();
	const d = dict.downloads;
	const selectedVersion = versions.find((version) => version.tag === release.tag);
	const date = new Intl.DateTimeFormat(intl, { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });
	const versionLabel = (version: (typeof versions)[number]) => {
		const updated = Date.parse(version.updatedAt);
		const status = version.support === 'unsupported' ? d.noLongerSupported : version.support === 'maintenance' ? d.maintenanceOnly : '';
		return [version.version, Number.isFinite(updated) ? tpl(d.lastUpdated, { date: date.format(updated) }) : d.updateDateUnknown, status].filter(Boolean).join(' · ');
	};

	useEffect(() => {
		let live = true;
		detectTarget().then((res) => {
			if (!live || !res.detected) return;
			setDetected(res.target);
			if (!manual.current) onTargetChange(res.target);
		});
		return () => {
			live = false;
		};
	}, [onTargetChange]);

	const choose = (id: TargetId) => {
		manual.current = true;
		onTargetChange(id);
	};

	const target = TARGETS[selected];
	const asset = nightly?.assets.find((a) => a.name === target.file) ?? null;
	const availability = targetAvailability(target, archives);
	const missing = availability !== 'available';
	const missingNote = availability === 'unknown' ? d.availabilityUnknown : target.cpu === 'legacy' ? d.legacyUnavailable : d.publishedNextNightly;
	const downloadBase = releaseDownloadBase(release.tag);

	const copyHash = async (hash: string, file: string) => {
		try {
			await navigator.clipboard.writeText(hash);
			toast(tpl(d.copiedSha, { file }));
		} catch {
			toast(d.copyFailed);
		}
	};

	// The installers take the newest nightly or stable release, so an older one goes without.
	const install = versions.length === 0 || release.tag === versions[0].tag ? installCommand(target, stable) : null;
	const activeIndex = TARGET_LIST.findIndex((t) => t.id === selected);

	return (
		<>
			<div className="grid grid-cols-1 gap-7 rule-t py-7 lg:grid-cols-[1.1fr_1fr] lg:gap-14 lg:py-10">
				<div className="grid min-w-0 content-center gap-5">
					<div className="grid gap-3 [&_select]:h-11">
						<Select label={d.minecraft} className="min-w-0 max-w-none!" value={release.tag} disabled={versions.length === 0} onChange={(e) => onReleaseChange(e.target.value)}>
							{versions.length === 0
								? <option value={release.tag}>{release.version} · {d.updateDateUnknown}</option>
								: versions.map((version) => <option key={version.tag} value={version.tag}>{versionLabel(version)}</option>)}
						</Select>
						{selectedVersion?.support === 'unsupported' && <p className="text-sm" role="status">{d.unsupportedVersionNote}</p>}
						{selectedVersion?.support === 'maintenance' && <p className="text-sm" role="status">{d.maintenanceVersionNote}</p>}
						<Select label={d.system} className="min-w-0 max-w-none!" value={selected} onChange={(e) => choose(e.target.value as TargetId)}>
							{TARGET_LIST.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
						</Select>
					</div>
					<p className="text-sm">{missing ? missingNote : localizedRequirements(target, nightly, d)}</p>
					{!missing && cpuNote(target, d) && <p className="text-sm">{cpuNote(target, d)}</p>}
					<div className="grid auto-rows-fr gap-3 text-center sm:grid-cols-2">
						{missing ? <Button disabled>{dict.nav.download}</Button> : (
							<a href={downloadBase + target.file} aria-label={tpl(d.downloadFor, { label: target.label })} className={buttonClass()}>
								{dict.nav.download}
								{asset && <span className="font-mono text-xs font-normal">{mb(asset.size)}</span>}
							</a>
						)}
						<a href="#setup" className={buttonClass({ variant: 'secondary' })}>{setupTitle} ↓</a>
					</div>
				</div>
				<div className="grid min-w-0 content-center gap-3 rule p-5 sm:p-7">
					{install && (
						<>
							<h2 className="font-display text-2xl font-bold tracking-tight">{d.oneCommand}</h2>
							<CodeBlock code={install} lang={target.lang} comment={null} className="[&_pre]:whitespace-pre-wrap [&_pre]:[overflow-wrap:anywhere]" />
							<p className="text-sm leading-normal">{d.oneCommandNote}</p>
						</>
					)}
					<h2 className="font-display text-2xl font-bold tracking-tight">{d.howToStart}</h2>
					<CodeBlock code={startCommand(target)} lang={target.lang} comment={null} className="[&_pre]:whitespace-pre-wrap [&_pre]:[overflow-wrap:anywhere]" />
					<p className="text-sm leading-normal">{dict.tools.eula} <a href={href('/docs/start')} className="link">{dict.nav.docs} →</a></p>
				</div>
			</div>
			<Disclosure big className="rule-t" summary={`${d.allBuilds} · SHA-256`}>
				{releaseKnown && <a className="link mb-4 inline-block text-sm" href={releasePageUrl(release.tag)}>{d.releaseNotes} ↗</a>}
				{asset && <p className="mb-4 break-all font-mono text-xs">{target.file} · {asset.sha256}</p>}
				<Table
					stack
					strong={activeIndex}
					columns={[{ label: d.colSystem }, { label: d.colArch }, { label: d.colArchive }, { label: d.colSize, num: true }, { label: d.colSha }]}
					rows={TARGET_LIST.map((t) => {
						const a = nightly?.assets.find((x) => x.name === t.file) ?? null;
						const status = targetAvailability(t, archives);
						return [
							<button key="sys" type="button" onClick={() => choose(t.id)} className="text-left text-ink hover:underline hover:decoration-2 hover:underline-offset-4">
								{t.osLabel}
								{detected === t.id && <span className="ml-2 font-mono text-xs font-normal text-soft">{d.thisMachine}</span>}
							</button>,
							<span key="arch" className="font-mono text-sm">
								{t.archLabel}
							</span>,
							status !== 'available' ? (
								<span key="file" className="font-mono text-sm text-soft">
									{t.file} <span className="text-xs">{status === 'unknown' ? d.availabilityUnknown : t.cpu === 'legacy' ? d.legacyUnavailableTag : d.nextNightlyTag}</span>
								</span>
							) : (
								<a key="file" href={downloadBase + t.file} className="link font-mono text-sm">
									{t.file}
								</a>
							),
							a ? mb(a.size) : '—',
							a ? (
								<span key="sha" className="inline-flex items-center gap-2 font-mono text-xs">
									<span className="text-soft">{a.sha256.slice(0, 12)}</span>
									<Button variant="secondary" size="sm" onClick={() => copyHash(a.sha256, t.file)}>
										{d.copy}
									</Button>
								</span>
							) : (
								<span key="sha" className="font-mono text-xs text-soft">
									—
								</span>
							),
						];
					})}
				/>
			</Disclosure>
		</>
	);
}
