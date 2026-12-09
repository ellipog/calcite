'use client';

// Interactive nightly build selector and full 5-target table for the download page.
// Auto-detects the visitor's OS and CPU architecture after hydration so their build is selected
// first while keeping all five targets one click away.

import { useEffect, useRef, useState } from 'react';
import { useLocale } from '@/components/locale-provider';
import { Button, buttonClass } from '@/components/ui/button';
import { Table } from '@/components/ui/feedback';
import { Segmented } from '@/components/ui/form';
import { CodeBlock, useToast } from '@/components/ui/overlay';
import { Panel } from '@/components/ui/text';
import {
	ARCH_OPTIONS,
	DEFAULT_RELEASE_LINE,
	detectTarget,
	mb,
	OS_OPTIONS,
	RELEASE_LINES,
	releaseDownloadBase,
	startCommand,
	TARGET_LIST,
	targetFor,
	TARGETS,
	type Arch,
	type BuildTarget,
	type Nightly,
	type Os,
	type ReleaseLine,
	type TargetId,
} from '@/lib/downloads';
import { t as tpl, type ClientDict } from '@/lib/i18n/client-en';

const OS_LABELS = OS_OPTIONS.map((o) => o.label);

function localizedRequirements(target: BuildTarget, n: Nightly | null, d: ClientDict['downloads']): string {
	if (target.id === 'windows-x64') return d.reqWin64;
	if (target.id === 'windows-arm64') return d.reqWinArm;
	if (target.id === 'macos-arm64') return d.reqMac;
	const glibc = n?.glibc_by_arch?.[target.arch] ?? n?.glibc;
	return glibc ? tpl(d.reqLinuxGlibc, { arch: target.archLabel, glibc }) : tpl(d.reqLinuxNoGlibc, { arch: target.archLabel });
}

export function Downloads({
	nightly,
	release = DEFAULT_RELEASE_LINE,
	releaseLines = RELEASE_LINES,
	onReleaseChange,
	onTargetChange,
}: {
	nightly: Nightly | null;
	release?: ReleaseLine;
	releaseLines?: readonly ReleaseLine[];
	onReleaseChange?: (tag: string) => void;
	onTargetChange?: (id: TargetId) => void;
}) {
	const [selected, setSelected] = useState<TargetId>('windows-x64');
	const [detected, setDetected] = useState<TargetId | null>(null);
	const manual = useRef(false);
	const toast = useToast();
	const { dict } = useLocale();
	const d = dict.downloads;
	const releaseOptions = releaseLines.map((r) => ({ value: r.tag, label: r.version }));

	useEffect(() => {
		let live = true;
		detectTarget().then((res) => {
			if (!live || !res.detected) return;
			setDetected(res.target);
			if (!manual.current) {
				setSelected(res.target);
				onTargetChange?.(res.target);
			}
		});
		return () => {
			live = false;
		};
	}, [onTargetChange]);

	const choose = (id: TargetId) => {
		manual.current = true;
		setSelected(id);
		onTargetChange?.(id);
	};

	const target = TARGETS[selected];
	const asset = nightly?.assets.find((a) => a.name === target.file) ?? null;
	const missing = nightly !== null && asset === null;
	const downloadBase = releaseDownloadBase(release.tag);

	const pickOs = (label: string) => {
		const nextOs = (OS_OPTIONS.find((o) => o.label === label)?.id ?? 'windows') as Os;
		const nextArch: Arch = nextOs === 'macos' ? 'arm64' : target.arch;
		choose(targetFor(nextOs, nextArch));
	};

	const pickArch = (label: string) => {
		const nextArch = (ARCH_OPTIONS[target.os].find((a) => a.label === label)?.id ?? 'x64') as Arch;
		choose(targetFor(target.os, nextArch));
	};

	const copyHash = async (hash: string, file: string) => {
		try {
			await navigator.clipboard.writeText(hash);
			toast(tpl(d.copiedSha, { file }));
		} catch {
			toast(d.copyFailed);
		}
	};

	const activeIndex = TARGET_LIST.findIndex((t) => t.id === selected);

	return (
		<div className="grid gap-10">
			<Panel label={detected === selected ? `${target.label} · ${d.thisMachine}` : target.label}>
				<div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:items-start">
					<div className="grid content-start gap-5">
						<div className="flex flex-wrap items-end gap-x-6 gap-y-4">
							<Segmented label={d.minecraft} name="dl-mc" options={releaseOptions} value={release.tag} onChange={onReleaseChange} className="max-w-full!" />
							<Segmented label={d.system} name="dl-os" options={OS_LABELS} value={target.osLabel} onChange={pickOs} className="max-w-full!" />
							{target.os === 'macos' ? (
								<div className="grid gap-1.5">
									<span className="label">{d.architecture}</span>
									<span className="justify-self-start bg-ink px-3.5 py-[9px] font-mono text-[13px] leading-none text-paper">{d.appleSilicon}</span>
								</div>
							) : (
								<Segmented
									label={d.architecture}
									name="dl-arch"
									options={ARCH_OPTIONS[target.os].map((a) => a.label)}
									value={target.archLabel}
									onChange={pickArch}
									className="max-w-full!"
								/>
							)}
						</div>

						<p className="leading-normal">{localizedRequirements(target, nightly, d)}</p>

						<div className="grid justify-items-start gap-2.5">
							{missing ? (
								<>
									<Button disabled>{tpl(d.downloadFor, { label: target.label })}</Button>
									<p className="font-mono text-xs text-soft">{d.publishedNextNightly}</p>
								</>
							) : (
								<a href={downloadBase + target.file} className={buttonClass()}>
									{tpl(d.downloadFor, { label: target.label })}
									{asset && <span className="font-mono text-xs font-normal">{mb(asset.size)}</span>}
								</a>
							)}
						</div>

						{target.os === 'macos' && (
							<p className="max-w-[54ch] text-sm leading-normal text-soft">
								{d.macosQuarantineBefore}
								<code className="font-mono text-[0.9em] text-ink">xattr -dr com.apple.quarantine calcite</code>
								{d.macosQuarantineAfter}
							</p>
						)}
					</div>

					<div className="grid min-w-0 content-start gap-4">
						<span className="label">{d.howToStart}</span>
						<CodeBlock code={startCommand(target)} lang={target.lang} comment={null} />
						{asset && (
							<div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 font-mono text-xs leading-normal">
								<span className="label">sha-256</span>
								<span className="min-w-0 break-all text-deep">{asset.sha256}</span>
							</div>
						)}
					</div>
				</div>
			</Panel>

			<div className="grid gap-3">
				<span className="label">{d.allBuilds}</span>
				<Table
					stack
					strong={activeIndex}
					columns={[{ label: d.colSystem }, { label: d.colArch }, { label: d.colArchive }, { label: d.colSize, num: true }, { label: d.colSha }]}
					rows={TARGET_LIST.map((t) => {
						const a = nightly?.assets.find((x) => x.name === t.file) ?? null;
						const unavailable = nightly !== null && a === null;
						return [
							<button key="sys" type="button" onClick={() => choose(t.id)} className="text-left text-ink hover:underline hover:decoration-2 hover:underline-offset-4">
								{t.osLabel}
								{detected === t.id && <span className="ml-2 font-mono text-xs font-normal text-soft">{d.thisMachine}</span>}
							</button>,
							<span key="arch" className="font-mono text-sm">
								{t.archLabel}
							</span>,
							unavailable ? (
								<span key="file" className="font-mono text-sm text-soft">
									{t.file} <span className="text-xs">{d.nextNightlyTag}</span>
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
			</div>
		</div>
	);
}
