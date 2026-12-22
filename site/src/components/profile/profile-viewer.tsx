'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ChunkHeatmap } from '@/components/profile/chunk-heatmap';
import { FlamegraphView } from '@/components/profile/flamegraph';
import { Compare, EntitiesPanel, Findings, Landing, Lifecycle, Overview, PluginsPanel, ProfileHeader, SpikesPanel, StepsPanel, SystemPanel, XrayPanel } from '@/components/profile/panels';
import { Head, phaseFills } from '@/components/profile/parts';
import { TickTimeline } from '@/components/profile/tick-timeline';
import { useLocale } from '@/components/locale-provider';
import { profileError, profileText } from '@/lib/i18n/profile';
import { spacesUnits, type Locale } from '@/lib/i18n/config';
import { profilePhases } from '@/lib/i18n/profile-charts';
import { stepText } from '@/lib/i18n/profile-steps';
import { t as tpl } from '@/lib/i18n/client-en';
import { Button } from '@/components/ui/button';
import { Callout, Skeleton } from '@/components/ui/feedback';
import { useToast } from '@/components/ui/overlay';
import { Tabs } from '@/components/ui/tabs';
import { analyzeProfile, diffProfiles, makeSampleProfile, parseUploadedFile, type CalciteProfile, type HostedProfileEnvelope, type ProfileMode } from '@/lib/profile-types';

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

function formatCountdown(expiresAt: number, now: number, locale: Locale): string {
	const left = Math.max(0, expiresAt - now);
	const mins = Math.floor(left / 60_000);
	const hrs = Math.floor(mins / 60);
	if (spacesUnits(locale)) {
		if (hrs >= 1) return `${hrs} ${locale === 'nb' ? 't' : 'h'} ${mins % 60} min`;
		if (mins >= 1) return `${mins} min`;
		return `${Math.ceil(left / 1000)} s`;
	}
	if (hrs >= 1) return `${hrs}h ${mins % 60}m`;
	if (mins >= 1) return `${mins}m`;
	return `${Math.ceil(left / 1000)}s`;
}

export function ProfileViewer({ hostedId }: { hostedId?: string }) {
	const router = useRouter();
	const { dict, href, locale } = useLocale();
	const ui = profileText(locale);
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
	const [focusTick, setFocusTick] = useState<number | null>(null);
	const [nowMs, setNowMs] = useState<number>(() => Date.now());
	const [isSample, setIsSample] = useState(false);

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
					setError({ message: profileError(locale, data.error, tpl(ui.loadError, { status: res.status })), reason: data.reason });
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
					setError({ message: ui.apiError });
					setLoading(false);
				}
			});

		return () => {
			cancelled = true;
		};
	}, [hostedId, locale, ui]);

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

		const onPageShow = (e: PageTransitionEvent) => {
			if (e.persisted) pingKeepAlive();
		};

		const interval = setInterval(pingKeepAlive, 120_000);
		window.addEventListener('pagehide', sendCloseBeacon);
		window.addEventListener('pageshow', onPageShow);
		window.addEventListener('beforeunload', sendCloseBeacon);
		return () => {
			clearInterval(interval);
			window.removeEventListener('pagehide', sendCloseBeacon);
			window.removeEventListener('pageshow', onPageShow);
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
				const parsed = await parseUploadedFile(file, locale);
				if (asCompare) {
					setCompareProfile(parsed);
					toast(tpl(ui.comparing, { file: file.name, ticks: parsed.tick_count }));
					requestAnimationFrame(() => document.getElementById('compare')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
				} else {
					setProfile(parsed);
					setCompareProfile(null);
					setProfileId(null);
					setMode('local');
					setExpiresAt(null);
					setEditToken(null);
					setError(null);
					setIsSample(false);
					toast(tpl(ui.loaded, { file: file.name }));
				}
			} catch (err) {
				toast(err instanceof Error ? err.message : ui.readError);
			}
		},
		[toast, locale, ui],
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
					toast(profileError(locale, data.error, ui.promoteError));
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
				toast(ui.copied);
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
				toast(profileError(locale, data.error, ui.uploadError));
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
			toast(ui.copied);
			router.replace(href(`/profile/${data.id}`));
		} finally {
			setBusy(null);
		}
	};

	const handleCopyLink = () => {
		if (!profileId) return;
		const url = `${window.location.origin}${href(`/profile/${profileId}`)}`;
		void navigator.clipboard.writeText(url).then(() => toast(ui.linkCopied));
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
				toast(ui.deleteError);
				return;
			}
			clearToken(profileId);
			setProfileId(null);
			setMode('local');
			setExpiresAt(null);
			setEditToken(null);
			toast(ui.deleted);
		} finally {
			setBusy(null);
		}
	};

	const findings = useMemo(() => (profile ? analyzeProfile(profile, locale, profilePhases(locale)) : []), [profile, locale]);
	const diff = useMemo(() => (profile && compareProfile ? diffProfiles(profile, compareProfile) : null), [profile, compareProfile]);

	const fills = useMemo(() => (profile ? phaseFills(profile) : null), [profile]);

	const loadSample = () => {
		setError(null);
		setProfile(makeSampleProfile());
		setMode('local');
		setIsSample(true);
	};

	if (loading) {
		return (
			<div className="wrap py-16 md:py-24">
				<div className="grid max-w-xl gap-5">
					<span className="label">{dict.profileLanding.loading}</span>
					<Skeleton lines={[100, 80, 60, 90]} />
				</div>
			</div>
		);
	}

	if (error && !profile) {
		return (
			<div className="wrap py-16 md:py-24">
				<div className="grid max-w-2xl gap-6">
					<Callout title={error.reason === 'closed' ? dict.profileLanding.closed : dict.profileLanding.unavailable} strong>
						<p className="mt-1">{error.message}</p>
					</Callout>
					<div className="flex flex-wrap gap-3">
						<Button variant="primary" onClick={() => router.push(href('/profile'))}>
							{dict.profileLanding.local}
						</Button>
						<Button variant="secondary" onClick={loadSample}>
							{dict.profileLanding.sample}
						</Button>
					</div>
				</div>
			</div>
		);
	}

	if (!profile || !fills) return <Landing onFile={(f) => void loadFile(f, false)} onSample={loadSample} />;

	const ticksDiv = Math.max(1, profile.kept_ticks || profile.tick_count || 1);

	const showTick = (t: number) => {
		setFocusTick(t);
		requestAnimationFrame(() => document.getElementById('timeline')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
	};

	const tabs = [
		{ title: ui.flame, content: <FlamegraphView tree={profile.tree} ticks={ticksDiv} /> },
		{ title: `${ui.entities} (${profile.entities.length + profile.block_entities.length})`, content: <EntitiesPanel profile={profile} ticks={ticksDiv} /> },
		{ title: `${ui.map} (${profile.chunks.length})`, content: <ChunkHeatmap chunks={profile.chunks} ticks={ticksDiv} /> },
		{ title: `${ui.spikeTab} (${profile.spikes.length})`, content: <SpikesPanel profile={profile} fills={fills} onShow={showTick} /> },
		...(profile.steps?.length ? [{ title: `${stepText(locale).title} (${profile.steps.length})`, content: <StepsPanel profile={profile} ticks={ticksDiv} /> }] : []),
		...(profile.plugins?.length ? [{ title: dict.nav.plugins, content: <PluginsPanel profile={profile} /> }] : []),
		...(profile.hide_ores ? [{ title: dict.profileXray.tab, content: <XrayPanel profile={profile} /> }] : []),
		{ title: ui.system, content: <SystemPanel profile={profile} /> },
	].map((t) => ({ ...t, content: <div className="pt-5">{t.content}</div> }));

	return (
		<div className="wrap pt-10 pb-24 md:pt-14">
			<ProfileHeader
				profile={profile}
				actions={
					<>
						<Button size="sm" variant="secondary" onClick={() => compareInputRef.current?.click()}>
							{ui.compareFile}
						</Button>
						<Button size="sm" variant="secondary" onClick={handleDownload}>
							{ui.download}
						</Button>
						<Button
							size="sm"
							variant="secondary"
							onClick={() => {
								setProfile(null);
								setCompareProfile(null);
								setProfileId(null);
								setIsSample(false);
								setFocusTick(null);
								if (hostedId) router.push(href('/profile'));
							}}
						>
							{ui.another}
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
					</>
				}
			/>

			<Lifecycle
				mode={mode}
				isSample={isSample}
				path={profileId ? href(`/profile/${profileId}`) : null}
				expiresIn={expiresAt ? formatCountdown(expiresAt, nowMs, locale) : null}
				busy={busy}
				canDelete={Boolean(profileId && editToken)}
				onShare={handleShare24h}
				onCopy={handleCopyLink}
				onDelete={handleDeleteNow}
			/>

			<Overview profile={profile} />

			<Findings findings={findings} />

			{diff && compareProfile && <Compare base={profile} head={compareProfile} diff={diff} onClose={() => setCompareProfile(null)} />}

			<section aria-labelledby="timeline" className="mt-14">
				<Head id="timeline" title={ui.timeline} note={ui.zoom} />
				<TickTimeline ticks={profile.ticks} tickRate={profile.server.tick_rate} fills={fills} focusTick={focusTick} onClearFocus={() => setFocusTick(null)} />
			</section>

			<section aria-label={ui.views} className="mt-16">
				<Tabs label={ui.views} tabs={tabs} />
			</section>
		</div>
	);
}
