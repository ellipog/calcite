'use client';

// Interactive nightly build selector and full 5-target table for the download page.
// Auto-detects the visitor's OS and CPU architecture after hydration so their build is selected
// first while keeping all five targets one click away.

import { useEffect, useRef, useState } from 'react';
import { Button, buttonClass } from '@/components/ui/button';
import { Table } from '@/components/ui/feedback';
import { Segmented } from '@/components/ui/form';
import { CodeBlock, useToast } from '@/components/ui/overlay';
import { Panel } from '@/components/ui/text';
import {
	ARCH_OPTIONS,
	detectTarget,
	mb,
	OS_OPTIONS,
	requirements,
	startCommand,
	TARGET_LIST,
	targetFor,
	TARGETS,
	type Arch,
	type Nightly,
	type Os,
	type TargetId,
} from '@/lib/downloads';
import { SITE } from '@/lib/site';

const OS_LABELS = OS_OPTIONS.map((o) => o.label);

export function Downloads({ nightly }: { nightly: Nightly | null }) {
	const [selected, setSelected] = useState<TargetId>('windows-x64');
	const [detected, setDetected] = useState<TargetId | null>(null);
	const manual = useRef(false);
	const toast = useToast();

	useEffect(() => {
		let live = true;
		detectTarget().then((d) => {
			if (!live || !d.detected) return;
			setDetected(d.target);
			if (!manual.current) setSelected(d.target);
		});
		return () => {
			live = false;
		};
	}, []);

	const choose = (id: TargetId) => {
		manual.current = true;
		setSelected(id);
	};

	const target = TARGETS[selected];
	const asset = nightly?.assets.find((a) => a.name === target.file) ?? null;
	// If nightly.json wasn't fetched, links stay live because release asset URLs never change.
	// If nightly.json was fetched and an asset isn't listed yet, avoid a broken link before the
	// first 5-platform nightly publishes.
	const missing = nightly !== null && asset === null;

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
			toast(`Copied SHA-256 for ${file}`);
		} catch {
			toast('Couldn’t copy: the browser said no');
		}
	};

	const activeIndex = TARGET_LIST.findIndex((t) => t.id === selected);

	return (
		<div className="grid gap-10">
			<Panel label={detected === selected ? `${target.label} · this machine` : target.label}>
				<div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:items-start">
					<div className="grid content-start gap-5">
						<div className="flex flex-wrap items-end gap-x-6 gap-y-4">
							<Segmented
								label="System"
								name="dl-os"
								options={OS_LABELS}
								value={target.osLabel}
								onChange={pickOs}
								className="max-w-full!"
							/>
							{target.os === 'macos' ? (
								<div className="grid gap-1.5">
									<span className="label">Architecture</span>
									<span className="justify-self-start bg-ink px-3.5 py-[9px] font-mono text-[13px] leading-none text-paper">
										Apple Silicon
									</span>
								</div>
							) : (
								<Segmented
									label="Architecture"
									name="dl-arch"
									options={ARCH_OPTIONS[target.os].map((a) => a.label)}
									value={target.archLabel}
									onChange={pickArch}
									className="max-w-full!"
								/>
							)}
						</div>

						<p className="leading-normal">{requirements(target, nightly)}</p>

						<div className="grid justify-items-start gap-2.5">
							{missing ? (
								<>
									<Button disabled>Download for {target.label}</Button>
									<p className="font-mono text-xs text-soft">Published with the next nightly build.</p>
								</>
							) : (
								<a href={SITE.nightly + target.file} className={buttonClass()}>
									Download for {target.label}
									{asset && <span className="font-mono text-xs font-normal">{mb(asset.size)}</span>}
								</a>
							)}
						</div>

						{target.os === 'macos' && (
							<p className="max-w-[54ch] text-sm leading-normal text-soft">
								Signed ad hoc: clear quarantine with <code className="font-mono text-[0.9em] text-ink">xattr -dr com.apple.quarantine calcite</code> if downloaded in a browser.
							</p>
						)}
					</div>

					<div className="grid min-w-0 content-start gap-4">
						<span className="label">How to start it</span>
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
				<span className="label">All builds</span>
				<Table
					stack
					strong={activeIndex}
					columns={[
						{ label: 'System' },
						{ label: 'Arch' },
						{ label: 'Archive' },
						{ label: 'Size', num: true },
						{ label: 'SHA-256' },
					]}
					rows={TARGET_LIST.map((t) => {
						const a = nightly?.assets.find((x) => x.name === t.file) ?? null;
						const unavailable = nightly !== null && a === null;
						return [
							<button
								key="sys"
								type="button"
								onClick={() => choose(t.id)}
								className="text-left text-ink hover:underline hover:decoration-2 hover:underline-offset-4"
							>
								{t.osLabel}
								{detected === t.id && <span className="ml-2 font-mono text-xs font-normal text-soft">this machine</span>}
							</button>,
							<span key="arch" className="font-mono text-sm">
								{t.archLabel}
							</span>,
							unavailable ? (
								<span key="file" className="font-mono text-sm text-soft">
									{t.file} <span className="text-xs">(next nightly)</span>
								</span>
							) : (
								<a key="file" href={SITE.nightly + t.file} className="link font-mono text-sm">
									{t.file}
								</a>
							),
							a ? mb(a.size) : '—',
							a ? (
								<span key="sha" className="inline-flex items-center gap-2 font-mono text-xs">
									<span className="text-soft">{a.sha256.slice(0, 12)}</span>
									<Button variant="secondary" size="sm" onClick={() => copyHash(a.sha256, t.file)}>
										copy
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
