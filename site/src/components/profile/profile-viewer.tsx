'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ChunkHeatmap } from '@/components/profile/chunk-heatmap';
import { FlamegraphView } from '@/components/profile/flamegraph';
import { TickTimeline } from '@/components/profile/tick-timeline';
import { useLocale } from '@/components/locale-provider';
import { Button } from '@/components/ui/button';
import { Callout, Skeleton, Tag } from '@/components/ui/feedback';
import { useToast } from '@/components/ui/overlay';
import { Tabs } from '@/components/ui/tabs';
import { cn } from '@/lib/cn';
import {
	analyzeProfile,
	diffProfiles,
	FLAG_AUTOSAVE,
	FLAG_JOURNAL,
	fmtDuration,
	fmtRam,
	makeSampleProfile,
	parseUploadedFile,
	PHASE_META,
	shortId,
	TICK_PHASE_IDS,
	type CalciteProfile,
	type HostedProfileEnvelope,
	type PhaseId,
	type ProfileMode,
} from '@/lib/profile-types';

const TOKEN_PREFIX = 'calcite_profile_token_';

function loadToken(id: string): string | null {
	try {
		return sessionStorage.getItem(TOKEN_PREFIX + id);
	} catch {
		return null;
	}
}

function saveToken(id: string, token: string): void {
	try {
		sessionStorage.setItem(TOKEN_PREFIX + id, token);
	} catch {
		// ignore storage errors
	}
}

function clearToken(id: string): void {
	try {
		sessionStorage.removeItem(TOKEN_PREFIX + id);
	} catch {
		// ignore
	}
}

function formatCountdown(expiresAt: number, now: number): string {
	const left = Math.max(0, expiresAt - now);
	const mins = Math.floor(left / 60_000);
	const hrs = Math.floor(mins / 60);
	if (hrs >= 1) return `${hrs}h ${mins % 60}m`;
	if (mins >= 1) return `${mins}m`;
	return `${Math.ceil(left / 1000)}s`;
}

export function ProfileViewer({ hostedId }: { hostedId?: string }) {
	const router = useRouter();
	const { href } = useLocale();
	const toast = useToast();

	const [profile, setProfile] = useState<CalciteProfile | null>(null);
	const [compareProfile, setCompareProfile] = useState<CalciteProfile | null>(null);
	const [mode, setMode] = useState<ProfileMode>(hostedId ? 'ephemeral' : 'local');
	const [profileId, setProfileId] = useState<string | null>(hostedId ?? null);
	const [expiresAt, setExpiresAt] = useState<number | null>(null);
	const [editToken, setEditToken] = useState<string | null>(null);
	const [loading, setLoading] = useState<boolean>(Boolean(hostedId));
	const [error, setError] = useState<{ message: string; reason?: string } | null>(null);
	const [busy, setBusy] = useState<'share' | 'delete' | null>(null);
	const [dragOver, setDragOver] = useState(false);
	const [focusTick, setFocusTick] = useState<number | null>(null);
	const [nowMs, setNowMs] = useState<number>(() => Date.now());
	const [entityKindTab, setEntityKindTab] = useState<'entities' | 'be' | 'functions'>('entities');
	const [entityFilter, setEntityFilter] = useState('');
	const [dimFilter, setDimFilter] = useState<string>('all');
	const [isSample, setIsSample] = useState(false);

	const fileInputRef = useRef<HTMLInputElement | null>(null);
	const compareInputRef = useRef<HTMLInputElement | null>(null);
	const modeRef = useRef<ProfileMode>(mode);
	const tokenRef = useRef<string | null>(editToken);
	const idRef = useRef<string | null>(profileId);

	useEffect(() => {
		modeRef.current = mode;
	}, [mode]);
	useEffect(() => {
		tokenRef.current = editToken;
	}, [editToken]);
	useEffect(() => {
		idRef.current = profileId;
	}, [profileId]);

	// Fetch hosted profile when viewing `/profile/<id>`.
	useEffect(() => {
		if (!hostedId) return;
		let cancelled = false;
		const stored = loadToken(hostedId);
		const headers: Record<string, string> = {};
		if (stored) headers['x-calcite-token'] = stored;

		fetch(`/api/profiles/${encodeURIComponent(hostedId)}`, { headers, cache: 'no-store' })
			.then(async (res) => {
				const data = (await res.json()) as HostedProfileEnvelope & { error?: string; reason?: string };
				if (cancelled) return;
				if (!res.ok) {
					setError({ message: data.error || `Failed to load profile (HTTP ${res.status}).`, reason: data.reason });
					setLoading(false);
					return;
				}
				setProfile(data.profile);
				setProfileId(data.id);
				setMode(data.mode);
				setExpiresAt(data.expires_at);
				const tok = data.edit_token ?? stored;
				if (tok) {
					saveToken(data.id, tok);
					setEditToken(tok);
				}
				setLoading(false);
			})
			.catch(() => {
				if (!cancelled) {
					setError({ message: 'Could not reach the profile API.' });
					setLoading(false);
				}
			});

		return () => {
			cancelled = true;
		};
	}, [hostedId]);

	// Ephemeral lifecycle: periodic keepalive while open + delete-on-close beacon on tab close.
	useEffect(() => {
		if (!profileId || mode !== 'ephemeral') return;

		const pingKeepAlive = () => {
			if (modeRef.current !== 'ephemeral' || !idRef.current) return;
			void fetch(`/api/profiles/${encodeURIComponent(idRef.current)}`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ action: 'keepalive', token: tokenRef.current }),
			})
				.then((r) => (r.ok ? r.json() : null))
				.then((d: { expires_at?: number } | null) => {
					if (d?.expires_at) setExpiresAt(d.expires_at);
				})
				.catch(() => {});
		};

		const sendCloseBeacon = () => {
			if (modeRef.current !== 'ephemeral' || !idRef.current) return;
			const payload = JSON.stringify({ action: 'close', token: tokenRef.current });
			const url = `/api/profiles/${encodeURIComponent(idRef.current)}`;
			if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
				navigator.sendBeacon(url, new Blob([payload], { type: 'application/json' }));
			}
		};

		const interval = setInterval(pingKeepAlive, 120_000);
		window.addEventListener('pagehide', sendCloseBeacon);
		window.addEventListener('beforeunload', sendCloseBeacon);
		return () => {
			clearInterval(interval);
			window.removeEventListener('pagehide', sendCloseBeacon);
			window.removeEventListener('beforeunload', sendCloseBeacon);
		};
	}, [profileId, mode]);

	// Countdown ticker for shared/ephemeral expiry badge.
	useEffect(() => {
		if (!expiresAt) return;
		const t = setInterval(() => setNowMs(Date.now()), 15_000);
		return () => clearInterval(t);
	}, [expiresAt]);

	const loadFile = useCallback(
		async (file: File, asCompare = false) => {
			try {
				const parsed = await parseUploadedFile(file);
				if (asCompare) {
					setCompareProfile(parsed);
					toast(`Loaded comparison profile (${parsed.tick_count} ticks)`);
				} else {
					setProfile(parsed);
					setCompareProfile(null);
					setProfileId(null);
					setMode('local');
					setExpiresAt(null);
					setEditToken(null);
					setError(null);
					setIsSample(false);
					toast(`Loaded ${file.name}`);
				}
			} catch (err) {
				toast(err instanceof Error ? err.message : 'Could not read profile file.');
			}
		},
		[toast],
	);

	const handleShare24h = async () => {
		if (!profile) return;
		setBusy('share');
		try {
			if (profileId && mode === 'ephemeral') {
				const res = await fetch(`/api/profiles/${encodeURIComponent(profileId)}`, {
					method: 'PATCH',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({ action: 'share', token: editToken }),
				});
				const data = (await res.json()) as { mode?: 'shared'; expires_at?: number; edit_token?: string; error?: string };
				if (!res.ok) {
					toast(data.error || 'Could not promote profile.');
					return;
				}
				setMode('shared');
				if (data.expires_at) setExpiresAt(data.expires_at);
				if (data.edit_token) {
					saveToken(profileId, data.edit_token);
					setEditToken(data.edit_token);
				}
				const url = `${window.location.origin}${href(`/profile/${profileId}`)}`;
				await navigator.clipboard.writeText(url).catch(() => {});
				toast('Shareable link copied (valid for 24h)');
				return;
			}

			// Local file or sample -> upload directly as 24h shared link.
			const res = await fetch('/api/profiles?mode=shared', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json', 'X-Calcite-Mode': 'shared' },
				body: JSON.stringify(profile),
			});
			const data = (await res.json()) as { id?: string; url?: string; expires_at?: number; edit_token?: string; error?: string };
			if (!res.ok || !data.id) {
				toast(data.error || 'Upload failed.');
				return;
			}
			if (data.edit_token) {
				saveToken(data.id, data.edit_token);
				setEditToken(data.edit_token);
			}
			setProfileId(data.id);
			setMode('shared');
			if (data.expires_at) setExpiresAt(data.expires_at);
			const shareUrl = `${window.location.origin}${href(`/profile/${data.id}`)}`;
			await navigator.clipboard.writeText(shareUrl).catch(() => {});
			toast('Shareable link copied (valid for 24h)');
			router.replace(href(`/profile/${data.id}`));
		} finally {
			setBusy(null);
		}
	};

	const handleCopyLink = () => {
		if (!profileId) return;
		const url = `${window.location.origin}${href(`/profile/${profileId}`)}`;
		void navigator.clipboard.writeText(url).then(() => toast('Link copied'));
	};

	const handleDownload = () => {
		if (!profile) return;
		const blob = new Blob([JSON.stringify(profile, null, 2)], { type: 'application/json' });
		const url = URL.createObjectURL(blob);
		const a = document.createElement('a');
		a.href = url;
		a.download = `calcite-profile-${profileId ?? 'local'}.json`;
		a.click();
		URL.revokeObjectURL(url);
	};

	const handleDeleteNow = async () => {
		if (!profileId || !editToken) return;
		setBusy('delete');
		try {
			const res = await fetch(`/api/profiles/${encodeURIComponent(profileId)}`, {
				method: 'DELETE',
				headers: { 'X-Calcite-Token': editToken },
			});
			if (!res.ok) {
				toast('Could not delete profile.');
				return;
			}
			clearToken(profileId);
			setProfileId(null);
			setMode('local');
			setExpiresAt(null);
			setEditToken(null);
			toast('Deleted from server (local copy stays open in this tab)');
		} finally {
			setBusy(null);
		}
	};

	const findings = useMemo(() => (profile ? analyzeProfile(profile) : []), [profile]);
	const diff = useMemo(() => (profile && compareProfile ? diffProfiles(profile, compareProfile) : null), [profile, compareProfile]);

	const entityDims = useMemo(() => {
		if (!profile) return [];
		const s = new Set<string>();
		for (const e of profile.entities) s.add(e.dim);
		for (const b of profile.block_entities) s.add(b.dim);
		return [...s];
	}, [profile]);

	// Loading state for `/profile/<id>`
	if (loading) {
		return (
			<div className="wrap py-16">
				<div className="max-w-xl rule p-8">
					<div className="label mb-4">Loading profile</div>
					<Skeleton lines={[100, 80, 60, 90]} />
				</div>
			</div>
		);
	}

	// Expired / missing state for `/profile/<id>`
	if (error && !profile) {
		return (
			<div className="wrap py-16">
				<div className="max-w-2xl grid gap-6">
					<Callout title={error.reason === 'closed' ? 'Private profile deleted' : 'Profile unavailable'} strong>
						<p className="mt-1">{error.message}</p>
					</Callout>
					<div className="flex flex-wrap gap-3">
						<Button variant="primary" onClick={() => router.push(href('/profile'))}>
							Open a local profile
						</Button>
						<Button
							variant="secondary"
							onClick={() => {
								setError(null);
								setProfile(makeSampleProfile('base'));
								setMode('local');
								setIsSample(true);
							}}
						>
							Load sample profile
						</Button>
					</div>
				</div>
			</div>
		);
	}

	// Empty / landing state on `/profile`
	if (!profile) {
		return (
			<div className="wrap py-14 md:py-20">
				<div className="grid gap-10 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:items-start">
					<div className="grid gap-6">
						<h1 className="font-display text-[clamp(42px,6vw,96px)] leading-[0.9] font-extrabold tracking-display">
							Profiler
						</h1>

						<div
							onDragOver={(e) => {
								e.preventDefault();
								setDragOver(true);
							}}
							onDragLeave={() => setDragOver(false)}
							onDrop={(e) => {
								e.preventDefault();
								setDragOver(false);
								const file = e.dataTransfer.files?.[0];
								if (file) void loadFile(file, false);
							}}
							className={cn(
								'grid place-items-center rule p-6 transition-none',
								dragOver ? 'tint-25 [border-style:solid]' : 'tint-6',
							)}
						>
							<div className="grid w-full place-items-center gap-4 rule bg-paper px-6 py-8 text-center">
								<div className="font-display text-2xl font-bold text-ink">Drop a profile file</div>
								<p className="max-w-[44ch] font-mono text-xs text-soft">
									Accepts <code className="text-ink">.calcite-profile.json</code> and <code className="text-ink">/perf</code>{' '}
									<code className="text-ink">.zip</code> archives. Parsed locally in your browser.
								</p>
								<div className="flex flex-wrap justify-center gap-3">
									<Button variant="primary" onClick={() => fileInputRef.current?.click()}>
										Choose file
									</Button>
									<Button
										variant="secondary"
										onClick={() => {
											setProfile(makeSampleProfile('base'));
											setMode('local');
											setIsSample(true);
										}}
									>
										Load sample profile
									</Button>
								</div>
							</div>
							<input
								ref={fileInputRef}
								type="file"
								accept=".json,.zip,application/json,application/zip"
								className="hidden"
								onChange={(e) => {
									const f = e.target.files?.[0];
									if (f) void loadFile(f, false);
									e.target.value = '';
								}}
							/>
						</div>
					</div>

					<div className="grid gap-5 rule p-6">
						<h2 className="font-display text-xl font-bold">In-game commands</h2>
						<div className="grid gap-3 font-mono text-xs">
							{[
								['/profile start 30s', 'Record tick phases, entities, block entities, and chunk hotspots'],
								['/profile stop', 'Save locally and open a private link (deletes when tab closes)'],
								['/profile stop --share', 'Create a shareable link valid for 24 hours'],
								['/profile spikes', 'Inspect recent automatic lag spikes from the flight recorder'],
								['/tps · /mspt · /health', 'Live TPS, MSPT percentiles, CPU, RAM, and world counts'],
								['--replay log.inputs --profile out.json', 'Profile a deterministic replay for exact A/B diffs'],
							].map(([cmd, desc]) => (
								<div key={cmd} className="grid gap-0.5 rule-b pb-2.5 last:border-b-0 last:pb-0">
									<code className="font-medium text-ink">{cmd}</code>
									<span className="text-soft">{desc}</span>
								</div>
							))}
						</div>
					</div>
				</div>
			</div>
		);
	}

	const ticksDiv = Math.max(1, profile.kept_ticks || profile.tick_count || 1);
	const budgetMs = 1000 / Math.max(1, profile.server.tick_rate || 20);
	const totalWorkNs = profile.summary.total_work_ns || profile.phases.reduce((a, b) => a + b.total_ns, 0) || 1;
	const totalLoadedChunks = profile.dimensions.reduce((a, d) => a + d.loaded_chunks, 0);
	const totalEntities = profile.dimensions.reduce((a, d) => a + d.entities, 0);
	const totalBEs = profile.dimensions.reduce((a, d) => a + d.block_entities, 0);

	// Filtered rows for Entities / Block Entities / Functions tab
	const entNeedle = entityFilter.trim().toLowerCase();
	const filteredEntityRows = (entityKindTab === 'entities' ? profile.entities : profile.block_entities).filter((r) => {
		if (dimFilter !== 'all' && r.dim !== dimFilter) return false;
		if (entNeedle && !r.type.toLowerCase().includes(entNeedle) && !r.dim.toLowerCase().includes(entNeedle)) return false;
		return true;
	});
	const filteredFnRows = profile.functions.filter((f) => !entNeedle || f.id.toLowerCase().includes(entNeedle));

	// Worldgen stages
	const wgStages = [
		{ id: 'strongholds', label: 'Stronghold rings', ns: profile.worldgen.strongholds_ns },
		{ id: 'starts', label: 'Structure starts', ns: profile.worldgen.starts_ns },
		{ id: 'biomes', label: 'Biomes', ns: profile.worldgen.biomes_ns },
		{ id: 'terrain', label: 'Terrain noise', ns: profile.worldgen.terrain_ns },
		{ id: 'features', label: 'Features & decoration', ns: profile.worldgen.features_ns },
		{ id: 'finish', label: 'Finish & encode', ns: profile.worldgen.finish_ns },
	];
	const wgTotal = wgStages.reduce((a, b) => a + b.ns, 0);

	const tabs: { title: string; content: React.ReactNode }[] = [
		{
			title: 'Flamegraph & Tree',
			content: <FlamegraphView tree={profile.tree} ticks={ticksDiv} />,
		},
		{
			title: `Entities & Blocks (${profile.entities.length + profile.block_entities.length})`,
			content: (
				<div className="grid gap-4">
					<div className="flex flex-wrap items-center justify-between gap-3">
						<div className="inline-flex rule">
							{(
								[
									['entities', `Entities (${profile.entities.length})`],
									['be', `Block Entities (${profile.block_entities.length})`],
									['functions', `Functions (${profile.functions.length})`],
								] as const
							).map(([k, label]) => (
								<button
									key={k}
									type="button"
									onClick={() => setEntityKindTab(k)}
									className={cn('px-3 py-1.5 font-mono text-xs', entityKindTab === k ? 'bg-ink text-paper' : 'text-ink hover:tint-12')}
								>
									{label}
								</button>
							))}
						</div>
						<div className="flex flex-wrap items-center gap-2">
							{entityKindTab !== 'functions' && entityDims.length > 1 && (
								<select
									value={dimFilter}
									onChange={(e) => setDimFilter(e.target.value)}
									className="rule bg-paper px-2.5 py-1.5 font-mono text-xs text-ink"
								>
									<option value="all">All dimensions</option>
									{entityDims.map((d) => (
										<option key={d} value={d}>
											{shortId(d)}
										</option>
									))}
								</select>
							)}
							<input
								type="search"
								value={entityFilter}
								onChange={(e) => setEntityFilter(e.target.value)}
								placeholder="Filter..."
								className="rule bg-paper px-2.5 py-1.5 font-mono text-xs text-deep placeholder:text-faint focus:border-solid focus:outline-none"
							/>
						</div>
					</div>

					{entityKindTab === 'functions' ? (
						filteredFnRows.length === 0 ? (
							<div className="rule p-5 font-mono text-xs text-soft">No datapack functions executed during this profile.</div>
						) : (
							<div className="overflow-x-auto rule">
								<table className="w-full border-collapse">
									<thead>
										<tr className="border-b border-ink bg-paper">
											<th className="label py-2.5 pl-3 text-left font-normal">Function</th>
											<th className="label py-2.5 pr-3 text-right font-normal">% Tick</th>
											<th className="label py-2.5 pr-3 text-right font-normal">ms / tick</th>
											<th className="label py-2.5 pr-3 text-right font-normal">us / call</th>
											<th className="label py-2.5 pr-3 text-right font-normal">Max</th>
											<th className="label py-2.5 pr-3 text-right font-normal">Calls</th>
										</tr>
									</thead>
									<tbody>
										{filteredFnRows.map((f) => {
											const msTick = f.total_ns / 1e6 / ticksDiv;
											const pct = (f.total_ns / totalWorkNs) * 100;
											const usCall = f.calls > 0 ? f.total_ns / 1e3 / f.calls : 0;
											return (
												<tr key={f.id} className="rule-b [&_td]:hover:border-b-solid">
													<td className="py-2 pl-3 font-mono text-xs text-ink">{f.id}</td>
													<td className="py-2 pr-3 text-right font-mono text-xs text-deep tabular-nums">{pct.toFixed(1)}%</td>
													<td className="py-2 pr-3 text-right font-mono text-xs font-medium text-ink tabular-nums">{msTick.toFixed(3)} ms</td>
													<td className="py-2 pr-3 text-right font-mono text-xs text-soft tabular-nums">{usCall.toFixed(1)} us</td>
													<td className="py-2 pr-3 text-right font-mono text-xs text-soft tabular-nums">{(f.max_ns / 1e6).toFixed(2)} ms</td>
													<td className="py-2 pr-3 text-right font-mono text-xs text-soft tabular-nums">{f.calls.toLocaleString()}</td>
												</tr>
											);
										})}
									</tbody>
								</table>
							</div>
						)
					) : filteredEntityRows.length === 0 ? (
						<div className="rule p-5 font-mono text-xs text-soft">No matching entries.</div>
					) : (
						<div className="overflow-x-auto rule">
							<table className="w-full border-collapse">
								<thead>
									<tr className="border-b border-ink bg-paper">
										<th className="label py-2.5 pl-3 text-left font-normal">Type</th>
										<th className="label py-2.5 pr-3 text-left font-normal">Dimension</th>
										<th className="label py-2.5 pr-3 text-right font-normal">% Tick</th>
										<th className="label py-2.5 pr-3 text-right font-normal">ms / tick</th>
										<th className="label py-2.5 pr-3 text-right font-normal">Count</th>
										<th className="label py-2.5 pr-3 text-right font-normal">us / each</th>
										<th className="label py-2.5 pr-3 text-right font-normal">Peak</th>
									</tr>
								</thead>
								<tbody>
									{filteredEntityRows.map((e) => {
										const msTick = e.total_ns / 1e6 / ticksDiv;
										const pct = (e.total_ns / totalWorkNs) * 100;
										const usEach = e.calls > 0 ? e.total_ns / 1e3 / e.calls : 0;
										return (
											<tr key={`${e.dim}|${e.type}`} className="rule-b">
												<td className="py-2 pl-3 font-mono text-xs font-medium text-ink">{shortId(e.type)}</td>
												<td className="py-2 pr-3 font-mono text-xs text-soft">{shortId(e.dim)}</td>
												<td className="py-2 pr-3 text-right font-mono text-xs tabular-nums">
													<div className="inline-flex items-center gap-2">
														<span className="inline-block h-2 w-14 rule">
															<i className="block h-full bg-ink" style={{ width: `${Math.min(100, pct)}%` }} />
														</span>
														<span className="w-11 text-deep">{pct.toFixed(1)}%</span>
													</div>
												</td>
												<td className="py-2 pr-3 text-right font-mono text-xs font-medium text-ink tabular-nums">{msTick.toFixed(3)} ms</td>
												<td className="py-2 pr-3 text-right font-mono text-xs text-deep tabular-nums">{e.count.toLocaleString()}</td>
												<td className="py-2 pr-3 text-right font-mono text-xs text-soft tabular-nums">{usEach.toFixed(1)} us</td>
												<td className="py-2 pr-3 text-right font-mono text-xs text-soft tabular-nums">
													{e.max_ns > 0 ? `${(e.max_ns / 1e6).toFixed(2)} ms` : '-'}
												</td>
											</tr>
										);
									})}
								</tbody>
							</table>
						</div>
					)}
				</div>
			),
		},
		{
			title: `Chunk Heatmap (${profile.chunks.length})`,
			content: <ChunkHeatmap chunks={profile.chunks} ticks={ticksDiv} />,
		},
		{
			title: `Spikes (${profile.spikes.length})`,
			content:
				profile.spikes.length === 0 ? (
					<div className="rule p-5 font-mono text-xs text-soft">
						No lag spikes recorded above {profile.summary.spike_threshold_ms.toFixed(0)} ms.
					</div>
				) : (
					<div className="overflow-x-auto rule">
						<table className="w-full border-collapse">
							<thead>
								<tr className="border-b border-ink bg-paper">
									<th className="label py-2.5 pl-3 text-left font-normal">Tick</th>
									<th className="label py-2.5 pr-3 text-right font-normal">Duration</th>
									<th className="label py-2.5 pr-3 text-left font-normal">Dominant</th>
									<th className="label py-2.5 pr-3 text-left font-normal">Breakdown</th>
									<th className="label py-2.5 pr-3 text-left font-normal">Events</th>
									<th className="label py-2.5 pr-3 text-right font-normal">Timeline</th>
								</tr>
							</thead>
							<tbody>
								{profile.spikes.map((sp, i) => {
									const ms = sp.ns / 1e6;
									const totalP = sp.p.reduce((a, b) => a + b, 0) || 1;
									const inTimeline = profile.ticks.some((tk) => tk.t === sp.t);
									return (
										<tr key={`${sp.t}-${i}`} className="rule-b">
											<td className="py-2.5 pl-3 font-mono text-xs text-ink tabular-nums">#{sp.t}</td>
											<td className="py-2.5 pr-3 text-right font-mono text-xs font-semibold text-[#9c2c2c] tabular-nums">
												{ms.toFixed(1)} ms
											</td>
											<td className="py-2.5 pr-3 font-mono text-xs text-deep">{sp.dominant}</td>
											<td className="py-2.5 pr-3">
												<div className="flex h-3 w-48 overflow-hidden rule">
													{TICK_PHASE_IDS.map((pid, pi) => {
														const w = ((sp.p[pi] ?? 0) / totalP) * 100;
														if (w < 1) return null;
														return (
															<i
																key={pid}
																style={{ width: `${w}%`, background: PHASE_META[pid as PhaseId].color }}
																title={`${PHASE_META[pid as PhaseId].label}: ${((sp.p[pi] ?? 0) / 1e6).toFixed(2)} ms`}
															/>
														);
													})}
												</div>
											</td>
											<td className="py-2.5 pr-3 font-mono text-[11px] text-soft">
												<div className="flex gap-1.5">
													{(sp.flags & FLAG_AUTOSAVE) !== 0 && <span className="rule px-1.5 py-0.5 text-[#9c2c2c]">autosave</span>}
													{(sp.flags & FLAG_JOURNAL) !== 0 && <span className="rule px-1.5 py-0.5">journal</span>}
												</div>
											</td>
											<td className="py-2.5 pr-3 text-right">
												{inTimeline ? (
													<button
														type="button"
														onClick={() => {
															setFocusTick(sp.t);
															window.scrollTo({ top: 0, behavior: 'smooth' });
														}}
														className="link font-mono text-xs"
													>
														Jump
													</button>
												) : (
													<span className="font-mono text-[11px] text-soft">ring</span>
												)}
											</td>
										</tr>
									);
								})}
							</tbody>
						</table>
					</div>
				),
		},
		{
			title: 'Workers & System',
			content: (
				<div className="grid gap-8">
					{/* Dimensions table */}
					{profile.dimensions.length > 0 && (
						<div className="grid gap-3">
							<h3 className="label">Dimensions</h3>
							<div className="overflow-x-auto rule">
								<table className="w-full border-collapse">
									<thead>
										<tr className="border-b border-ink bg-paper">
											<th className="label py-2.5 pl-3 text-left font-normal">Dimension</th>
											<th className="label py-2.5 pr-3 text-right font-normal">Loaded Chunks</th>
											<th className="label py-2.5 pr-3 text-right font-normal">Ticking Chunks</th>
											<th className="label py-2.5 pr-3 text-right font-normal">Entities</th>
											<th className="label py-2.5 pr-3 text-right font-normal">Block Entities</th>
											<th className="label py-2.5 pr-3 text-right font-normal">Block / Fluid Ticks</th>
											<th className="label py-2.5 pr-3 text-right font-normal">Chunk Queue</th>
										</tr>
									</thead>
									<tbody>
										{profile.dimensions.map((d) => (
											<tr key={d.id} className="rule-b">
												<td className="py-2 pl-3 font-mono text-xs font-medium text-ink">{shortId(d.id)}</td>
												<td className="py-2 pr-3 text-right font-mono text-xs text-deep tabular-nums">{d.loaded_chunks.toLocaleString()}</td>
												<td className="py-2 pr-3 text-right font-mono text-xs text-deep tabular-nums">{d.ticking_chunks.toLocaleString()}</td>
												<td className="py-2 pr-3 text-right font-mono text-xs text-deep tabular-nums">{d.entities.toLocaleString()}</td>
												<td className="py-2 pr-3 text-right font-mono text-xs text-deep tabular-nums">{d.block_entities.toLocaleString()}</td>
												<td className="py-2 pr-3 text-right font-mono text-xs text-soft tabular-nums">
													{d.pending_block_ticks} / {d.pending_fluid_ticks}
												</td>
												<td className="py-2 pr-3 text-right font-mono text-xs text-soft tabular-nums">{d.chunks_away}</td>
											</tr>
										))}
									</tbody>
								</table>
							</div>
						</div>
					)}

					{/* Worldgen stage deltas */}
					<div className="grid gap-3">
						<h3 className="label">Worldgen Worker Time (Session Delta)</h3>
						{wgTotal === 0 ? (
							<div className="rule p-4 font-mono text-xs text-soft">No chunk generation ran during this session.</div>
						) : (
							<div className="grid gap-2.5 rule p-5">
								{wgStages.map((st) => {
									const pct = (st.ns / wgTotal) * 100;
									return (
										<div key={st.id} className="grid grid-cols-[160px_minmax(0,1fr)_90px_54px] items-center gap-3 font-mono text-xs">
											<span className="text-deep">{st.label}</span>
											<div className="h-3.5 rule tint-6">
												<div className="h-full bg-ink" style={{ width: `${pct}%` }} />
											</div>
											<span className="text-right text-ink tabular-nums">{(st.ns / 1e6).toFixed(1)} ms</span>
											<span className="text-right text-soft tabular-nums">{pct.toFixed(1)}%</span>
										</div>
									);
								})}
							</div>
						)}
					</div>

					{/* System metadata */}
					<div className="grid gap-3">
						<h3 className="label">Environment</h3>
						<div className="grid grid-cols-2 gap-4 rule p-5 font-mono text-xs sm:grid-cols-3 lg:grid-cols-4">
							{[
								['Server', `${profile.server.brand} ${profile.server.calcite_commit}${profile.server.calcite_tag ? ` (${profile.server.calcite_tag})` : ''}`],
								['Minecraft', profile.server.mc_version],
								['Platform', `${profile.server.os} / ${profile.server.arch}`],
								['CPU Cores', `${profile.server.cpus} (${profile.server.cpu_pct.toFixed(1)}% process)`],
								[
									'Memory',
									profile.server.memory_limit_bytes > 0
										? `${fmtRam(profile.server.rss_bytes)} / ${fmtRam(profile.server.memory_limit_bytes)}`
										: fmtRam(profile.server.rss_bytes),
								],
								['Distances', `view ${profile.server.view_distance} / sim ${profile.server.sim_distance}`],
								['Chunk Workers', profile.server.chunk_workers > 0 ? `${profile.server.chunk_workers}` : 'auto'],
								['Uptime', fmtDuration(profile.server.uptime_ms)],
							].map(([k, v]) => (
								<div key={k} className="grid gap-1">
									<span className="label">{k}</span>
									<span className="text-deep">{v}</span>
								</div>
							))}
						</div>
					</div>
				</div>
			),
		},
	];

	if (diff && compareProfile) {
		const fmtDelta = (v: number, unit: string, invert = false) => {
			const better = invert ? v > 0.01 : v < -0.01;
			const worse = invert ? v < -0.01 : v > 0.01;
			const sign = v > 0 ? '+' : '';
			return (
				<span className={cn('font-mono tabular-nums', better && 'text-[#006e7a] font-semibold', worse && 'text-[#9c2c2c] font-semibold')}>
					{sign}
					{v.toFixed(2)} {unit}
				</span>
			);
		};
		tabs.push({
			title: 'Compare (A/B Diff)',
			content: (
				<div className="grid gap-6">
					<div className="flex flex-wrap items-center justify-between gap-3 rule p-4 font-mono text-xs">
						<div>
							<span className="text-soft">Base: </span>
							<b className="text-ink">{profile.server.calcite_commit}</b>
							<span className="mx-2 text-soft">vs</span>
							<span className="text-soft">Compare: </span>
							<b className="text-ink">{compareProfile.server.calcite_commit}</b>
						</div>
						<Button size="sm" variant="secondary" onClick={() => setCompareProfile(null)}>
							Close comparison
						</Button>
					</div>

					<div className="grid grid-cols-2 gap-0 rule sm:grid-cols-4">
						{[
							['Mean MSPT', fmtDelta(diff.msptMeanDelta, 'ms')],
							['p95 MSPT', fmtDelta(diff.msptP95Delta, 'ms')],
							['Max MSPT', fmtDelta(diff.msptMaxDelta, 'ms')],
							['TPS', fmtDelta(diff.tpsDelta, 'TPS', true)],
						].map(([label, val], idx) => (
							<div key={idx} className={cn('p-4', idx > 0 && 'rule-l')}>
								<div className="label">{label}</div>
								<div className="mt-2 font-display text-2xl font-bold">{val}</div>
							</div>
						))}
					</div>

					<div className="grid gap-3">
						<h3 className="label">Phase Deltas (ms / tick)</h3>
						<div className="overflow-x-auto rule">
							<table className="w-full border-collapse">
								<thead>
									<tr className="border-b border-ink bg-paper">
										<th className="label py-2.5 pl-3 text-left font-normal">Phase</th>
										<th className="label py-2.5 pr-3 text-right font-normal">Base</th>
										<th className="label py-2.5 pr-3 text-right font-normal">Compare</th>
										<th className="label py-2.5 pr-3 text-right font-normal">Delta</th>
										<th className="label py-2.5 pr-3 text-right font-normal">%</th>
									</tr>
								</thead>
								<tbody>
									{diff.phases.map((r) => (
										<tr key={r.key} className="rule-b">
											<td className="py-2 pl-3 font-mono text-xs text-ink">{r.label}</td>
											<td className="py-2 pr-3 text-right font-mono text-xs text-soft tabular-nums">{r.baseMs.toFixed(2)} ms</td>
											<td className="py-2 pr-3 text-right font-mono text-xs text-deep tabular-nums">{r.headMs.toFixed(2)} ms</td>
											<td className="py-2 pr-3 text-right text-xs">{fmtDelta(r.deltaMs, 'ms')}</td>
											<td className="py-2 pr-3 text-right font-mono text-xs text-soft tabular-nums">
												{r.pct > 0 ? '+' : ''}
												{r.pct.toFixed(1)}%
											</td>
										</tr>
									))}
								</tbody>
							</table>
						</div>
					</div>

					{diff.entities.length > 0 && (
						<div className="grid gap-3">
							<h3 className="label">Top Entity Deltas (ms / tick)</h3>
							<div className="overflow-x-auto rule">
								<table className="w-full border-collapse">
									<thead>
										<tr className="border-b border-ink bg-paper">
											<th className="label py-2.5 pl-3 text-left font-normal">Entity</th>
											<th className="label py-2.5 pr-3 text-right font-normal">Base</th>
											<th className="label py-2.5 pr-3 text-right font-normal">Compare</th>
											<th className="label py-2.5 pr-3 text-right font-normal">Delta</th>
										</tr>
									</thead>
									<tbody>
										{diff.entities.slice(0, 12).map((r) => (
											<tr key={r.key} className="rule-b">
												<td className="py-2 pl-3 font-mono text-xs text-ink">{r.label}</td>
												<td className="py-2 pr-3 text-right font-mono text-xs text-soft tabular-nums">{r.baseMs.toFixed(2)} ms</td>
												<td className="py-2 pr-3 text-right font-mono text-xs text-deep tabular-nums">{r.headMs.toFixed(2)} ms</td>
												<td className="py-2 pr-3 text-right text-xs">{fmtDelta(r.deltaMs, 'ms')}</td>
											</tr>
										))}
									</tbody>
								</table>
							</div>
						</div>
					)}
				</div>
			),
		});
	}

	const meanPct = Math.min(100, (profile.summary.mspt_mean / budgetMs) * 100);
	const p99Pct = Math.min(100, (profile.summary.mspt_p99 / budgetMs) * 100);
	const maxPct = Math.min(100, (profile.summary.mspt_max / budgetMs) * 100);

	return (
		<div className="wrap py-8 md:py-12">
			{/* Top header & lifecycle bar */}
			<div className="flex flex-wrap items-center justify-between gap-4 rule-b pb-5">
				<div className="flex flex-wrap items-center gap-3">
					<h1 className="font-display text-3xl leading-none font-extrabold tracking-tight md:text-4xl">Profile</h1>
					{mode === 'ephemeral' && <Tag status="running">Private · deletes on tab close</Tag>}
					{mode === 'shared' && (
						<Tag status="done">
							Shared · {expiresAt ? `expires in ${formatCountdown(expiresAt, nowMs)}` : '24h'}
						</Tag>
					)}
					{mode === 'local' && <Tag status="planned">{isSample ? 'Sample profile' : 'Local file'}</Tag>}
					<span className="font-mono text-xs text-soft">
						MC {profile.server.mc_version} · {profile.server.brand} {profile.server.calcite_commit} · {(profile.duration_ms / 1000).toFixed(1)}s ({profile.tick_count} ticks)
					</span>
				</div>

				<div className="flex flex-wrap items-center gap-2">
					{mode !== 'shared' && (
						<Button size="sm" variant="primary" busy={busy === 'share'} onClick={handleShare24h}>
							Share for 24h
						</Button>
					)}
					{mode === 'shared' && profileId && (
						<Button size="sm" variant="primary" onClick={handleCopyLink}>
							Copy link
						</Button>
					)}
					{isSample && !compareProfile && (
						<Button
							size="sm"
							variant="secondary"
							onClick={() => {
								setCompareProfile(makeSampleProfile('optimized'));
								toast('Loaded optimized sample into Compare tab');
							}}
						>
							Compare sample diff
						</Button>
					)}
					<Button size="sm" variant="secondary" onClick={() => compareInputRef.current?.click()}>
						Compare file
					</Button>
					<Button size="sm" variant="secondary" onClick={handleDownload}>
						Download JSON
					</Button>
					{profileId && editToken && (
						<Button size="sm" variant="secondary" busy={busy === 'delete'} onClick={handleDeleteNow}>
							Delete now
						</Button>
					)}
					<Button
						size="sm"
						variant="secondary"
						onClick={() => {
							setProfile(null);
							setCompareProfile(null);
							setProfileId(null);
							setIsSample(false);
							if (hostedId) router.push(href('/profile'));
						}}
					>
						Open another
					</Button>
					<input
						ref={compareInputRef}
						type="file"
						accept=".json,.zip,application/json,application/zip"
						className="hidden"
						onChange={(e) => {
							const f = e.target.files?.[0];
							if (f) void loadFile(f, true);
							e.target.value = '';
						}}
					/>
				</div>
			</div>

			{/* Key KPI strip */}
			<div className="mt-6 grid grid-cols-2 rule sm:grid-cols-3 lg:grid-cols-5">
				{[
					{
						label: 'TPS',
						value: profile.summary.tps_avg.toFixed(1),
						note: `5s ${profile.summary.tps_5s.toFixed(1)} · 1m ${profile.summary.tps_1m.toFixed(1)} · 5m ${profile.summary.tps_5m.toFixed(1)}`,
					},
					{
						label: 'Mean MSPT',
						value: `${profile.summary.mspt_mean.toFixed(2)} ms`,
						note: `p50 ${profile.summary.mspt_p50.toFixed(2)} · p95 ${profile.summary.mspt_p95.toFixed(2)}`,
					},
					{
						label: 'Peak / p99',
						value: `${profile.summary.mspt_max.toFixed(1)} ms`,
						note: `p99 ${profile.summary.mspt_p99.toFixed(2)} ms · ${profile.summary.spike_count} spikes`,
					},
					{
						label: 'CPU & RAM',
						value: fmtRam(profile.server.rss_bytes),
						note: `${profile.server.cpu_pct.toFixed(1)}% CPU (${profile.server.cpus} cores)`,
					},
					{
						label: 'World',
						value: `${profile.server.players}/${profile.server.max_players}`,
						note: `${totalLoadedChunks.toLocaleString()} chunks · ${totalEntities.toLocaleString()} ent · ${totalBEs.toLocaleString()} BE`,
					},
				].map((s, idx) => (
					<div key={s.label} className={cn('px-4 py-4', idx > 0 && 'lg:rule-l', idx >= 2 && 'max-lg:rule-t', idx % 2 === 1 && 'max-sm:rule-l')}>
						<span className="label">{s.label}</span>
						<b className="mt-2 mb-1 block font-display text-[clamp(24px,2.4vw,36px)] leading-none font-extrabold tracking-tight tabular-nums">
							{s.value}
						</b>
						<span className="block font-mono text-[11px] leading-snug text-soft tabular-nums">{s.note}</span>
					</div>
				))}
			</div>

			{/* Tick budget band */}
			<div className="mt-5 grid gap-1.5">
				<div className="relative h-7 rule tint-6">
					<i className="absolute inset-y-0 left-0 tint-50" style={{ width: `${p99Pct}%` }} />
					<i className="absolute inset-y-0 left-0 bg-ink" style={{ width: `${meanPct}%` }} />
					<i className="absolute inset-y-0 w-0.5 bg-[#9c2c2c]" style={{ left: `${maxPct}%` }} />
				</div>
				<div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-soft tabular-nums">
					<div className="flex flex-wrap items-center gap-4">
						<span className="inline-flex items-center gap-1.5">
							<i className="inline-block h-2.5 w-4 bg-ink" /> Mean {profile.summary.mspt_mean.toFixed(2)} ms
						</span>
						<span className="inline-flex items-center gap-1.5">
							<i className="inline-block h-2.5 w-4 tint-50" /> p99 {profile.summary.mspt_p99.toFixed(2)} ms
						</span>
						<span className="inline-flex items-center gap-1.5">
							<i className="inline-block h-2.5 w-0.5 bg-[#9c2c2c]" /> Max {profile.summary.mspt_max.toFixed(2)} ms
						</span>
					</div>
					<span>{budgetMs.toFixed(0)} ms tick budget</span>
				</div>
			</div>

			{/* Auto-diagnostics */}
			{findings.length > 0 && (
				<div className="mt-6 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
					{findings.map((f, i) => (
						<div key={i} className={cn('grid content-between gap-2 rule bg-paper p-4', f.severity === 'high' && 'border-l-[3px] border-l-[#9c2c2c] [border-left-style:solid]')}>
							<div className="grid gap-1">
								<div className="flex items-center justify-between gap-2">
									<span className={cn('font-display text-sm font-bold', f.severity === 'high' ? 'text-[#9c2c2c]' : 'text-ink')}>
										{f.title}
									</span>
								</div>
								<p className="font-mono text-xs leading-normal text-deep">{f.detail}</p>
							</div>
							{f.actionCmd && (
								<div>
									<button
										type="button"
										onClick={() => void navigator.clipboard.writeText(f.actionCmd!).then(() => toast(`Copied ${f.actionCmd}`))}
										className="link font-mono text-[11px]"
									>
										Copy {f.actionCmd}
									</button>
								</div>
							)}
						</div>
					))}
				</div>
			)}

			{/* Tick timeline */}
			<section className="mt-8 grid gap-3">
				<h2 className="label">Tick Timeline</h2>
				<TickTimeline
					ticks={profile.ticks}
					tickRate={profile.server.tick_rate}
					focusTick={focusTick}
					onClearFocus={() => setFocusTick(null)}
				/>
			</section>

			{/* Deep dive tabs */}
			<section className="mt-10">
				<Tabs label="Profile views" tabs={tabs} />
			</section>
		</div>
	);
}
