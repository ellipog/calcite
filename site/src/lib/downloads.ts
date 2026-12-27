// The nightly builds' release lines, five Standard targets and two Legacy x86-64-v2 ones, archive
// metadata, start commands and browser platform detection. Shared between the
// download page, its archive proxy routes, and the interactive setup builder. Detection only ever
// picks a Standard target: a browser can't tell whether the processor has AVX2.

import { SITE } from '@/lib/site';

export type Os = 'windows' | 'linux' | 'macos';
export type Arch = 'x64' | 'arm64';
export type TargetId = 'windows-x64' | 'windows-arm64' | 'linux-x64' | 'linux-arm64' | 'macos-arm64' | 'windows-x64-v2' | 'linux-x64-v2';

export interface ReleaseLine {
	version: string;
	tag: string;
	latest?: boolean;
	kind?: 'nightly' | 'maintenance';
}

export const RELEASE_LINES: readonly ReleaseLine[] = [
	{ version: '26.4.1', tag: 'nightly', latest: true, kind: 'nightly' },
	{ version: '26.3', tag: 'nightly-26.3', kind: 'maintenance' },
] as const;

export const DEFAULT_RELEASE_LINE: ReleaseLine = RELEASE_LINES.find((r) => r.latest) ?? RELEASE_LINES[0];

const RELEASE_TAG_RE = /^(?:nightly(?:-(?:\d{4}-\d{2}-\d{2}(?:\.\d+)?|\d+\.\d+(?:\.\d+)?))?|\d+\.\d+(?:\.\d+)?(?:-[A-Za-z0-9._-]+)?)$/;
const DATED_NIGHTLY_RE = /^nightly-\d{4}-\d{2}-\d{2}(?:\.\d+)?$/;

export function isValidReleaseTag(tag: string): boolean {
	return RELEASE_TAG_RE.test(tag);
}

export function isNightlyTag(tag: string): boolean {
	return tag === 'nightly' || DATED_NIGHTLY_RE.test(tag);
}

// The version of a release of Calcite, `1.0.0` for the tag `v1.0.0`, or null for any other tag.
export function releaseVersion(tag: string): string | null {
	return /^v((?:0|[1-9]\d{0,3})\.(?:0|[1-9]\d{0,3})\.(?:0|[1-9]\d{0,3}))$/.exec(tag)?.[1] ?? null;
}

export function parseVersionFromRelease(tag: string, title: string, nightly: Nightly | null): string | null {
	if (nightly?.minecraft) return nightly.minecraft;
	const legacy = /^nightly-(\d+\.\d+(?:\.\d+)?)$/.exec(tag);
	if (legacy) return legacy[1];
	const maint = /^(\d+\.\d+(?:\.\d+)?)(?:-|$)/.exec(tag);
	if (maint) return maint[1];
	const fromTitle = /Minecraft\s+(\d+\.\d+(?:\.\d+)?)/i.exec(title) ?? /Calcite\s+(\d+\.\d+(?:\.\d+)?)\b/i.exec(title);
	if (fromTitle) return fromTitle[1];
	return null;
}

export function compareVersionsDesc(a: string, b: string): number {
	const pa = a.split('.').map((n) => Number.parseInt(n, 10) || 0);
	const pb = b.split('.').map((n) => Number.parseInt(n, 10) || 0);
	const len = Math.max(pa.length, pb.length);
	for (let i = 0; i < len; i++) {
		const diff = (pb[i] ?? 0) - (pa[i] ?? 0);
		if (diff !== 0) return diff;
	}
	return b.localeCompare(a);
}

/** The first Minecraft version with a page of its own. */
const FIRST_VERSION_PAGE = '26.4.1';

export const hasVersionPage = (version: string): boolean =>
	/^[1-9]\d{0,2}\.(?:0|[1-9]\d{0,2})(?:\.[1-9]\d{0,2})?$/.test(version) && compareVersionsDesc(version, FIRST_VERSION_PAGE) <= 0;

export function releaseDownloadBase(tag: string): string {
	return `${SITE.github}/releases/download/${tag}/`;
}

export function releasePageUrl(tag: string): string {
	return `${SITE.github}/releases/tag/${tag}`;
}

export interface NightlyAsset {
	name: string;
	size: number;
	sha256: string;
}

export type ChangeCategory = 'performance' | 'feature' | 'fix' | 'other';

export interface NightlyChange {
	sha: string;
	title: string;
	category: ChangeCategory;
	pr?: number;
	task?: string;
}

export interface NightlyPrevious {
	tag: string | null;
	commit: string | null;
	calx: string | null;
}

export interface Nightly {
	tag?: string;
	plugin_api?: string;
	protocol?: number;
	wasmtime_version?: string;
	kind?: 'nightly' | 'maintenance' | 'release' | 'custom';
	minecraft?: string;
	branch?: string;
	commit: string;
	committed: string;
	// When the newest commit on main that's in the build was made.
	base?: string;
	calx: string;
	calx_release?: string | null;
	built: string;
	glibc: string;
	glibc_by_arch?: Partial<Record<Arch, string>>;
	previous?: NightlyPrevious | null;
	changes?: NightlyChange[];
	assets: NightlyAsset[];
}

export interface ReleaseBuild {
	tag: string;
	title: string;
	minecraft: string;
	kind: 'nightly' | 'maintenance' | 'release';
	publishedAt: string;
	committedDate: string;
	htmlUrl: string;
	nightly: Nightly | null;
	// The release's GitHub asset names, when the GitHub API listed them.
	assets?: string[];
}

// The archive names a release publishes: its GitHub assets, else its nightly.json's, else null.
export function releaseArchives(build: ReleaseBuild | null): ReadonlySet<string> | null {
	const names = build?.assets ?? build?.nightly?.assets.map((a) => a.name);
	return names ? new Set(names) : null;
}

export function targetAvailability(target: BuildTarget, archives: ReadonlySet<string> | null): 'available' | 'absent' | 'unknown' {
	if (!archives) return 'unknown';
	return archives.has(target.file) ? 'available' : 'absent';
}

export function buildPluginApi(build: ReleaseBuild): string | undefined {
	const meta = build.nightly;
	if (meta?.tag !== build.tag || typeof meta.plugin_api !== 'string') return;
	const match = /^([1-9]\d{0,4})\.(0|[1-9]\d{0,4})\.0$/.exec(meta.plugin_api);
	if (match && Number(match[1]) <= 65535 && Number(match[2]) <= 65535) return meta.plugin_api;
}

// The protocol number a build's clients use, as the updater reads it: a positive 32-bit integer.
export function buildProtocol(build: ReleaseBuild): number | undefined {
	const meta = build.nightly;
	if (meta?.tag !== build.tag || typeof meta.protocol !== 'number') return;
	if (Number.isInteger(meta.protocol) && meta.protocol >= 1 && meta.protocol <= 2147483647) return meta.protocol;
}

export function buildWasmtimeVersion(build: ReleaseBuild): string | undefined {
	const meta = build.nightly;
	if (meta?.tag !== build.tag || typeof meta.wasmtime_version !== 'string') return;
	const match = /^([1-9]\d{0,4})\.(0|[1-9]\d{0,4})\.(0|[1-9]\d{0,4})$/.exec(meta.wasmtime_version);
	if (match && match[0] === meta.wasmtime_version && match.slice(1).every((n) => Number(n) <= 65535)) return meta.wasmtime_version;
}

// A stable release of Calcite, such as 1.0.0.
export interface Release extends ReleaseBuild {
	version: string;
	nightly: Nightly;
}

export interface VersionLine {
	version: string;
	tag: string;
	kind: 'nightly' | 'maintenance';
	latest?: boolean;
	builds: ReleaseBuild[];
}

const DOWNLOAD_VERSION_SUPPORT: Readonly<Record<string, 'maintenance' | 'unsupported' | undefined>> = {
	'26.4': 'maintenance',
	'26.3': 'unsupported',
};

/** How a version is updated, where `newest` is the newest one there are builds for. */
export const versionSupport = (version: string, newest: string) => (version === newest ? 'current' : DOWNLOAD_VERSION_SUPPORT[version] ?? 'unsupported');

export function downloadVersionOptions(lines: VersionLine[]) {
	const sorted = [...lines].sort((a, b) => compareVersionsDesc(a.version, b.version));
	return sorted.map((line) => {
		const build = line.builds[0];
		const support = versionSupport(line.version, sorted[0].version);
		return { tag: line.tag, version: line.version, updatedAt: build?.nightly?.built || build?.publishedAt || '', support } as const;
	});
}

export interface BuildTarget {
	id: TargetId;
	os: Os;
	osLabel: string;
	arch: Arch;
	archLabel: string;
	label: string;
	// x86-64 only: Standard builds count on AVX2 (x86-64-v3), Legacy ones on x86-64-v2 (CAL-2107).
	cpu?: 'standard' | 'legacy';
	file: string;
	ext: 'zip' | 'tar.gz';
	mime: 'application/zip' | 'application/gzip';
	lang: 'powershell' | 'sh';
}

export const OS_OPTIONS: { id: Os; label: string }[] = [
	{ id: 'windows', label: 'Windows' },
	{ id: 'linux', label: 'Linux' },
	{ id: 'macos', label: 'macOS' },
];

export const ARCH_OPTIONS: Record<Os, { id: Arch; label: string }[]> = {
	windows: [
		{ id: 'x64', label: 'x86-64' },
		{ id: 'arm64', label: 'ARM64' },
	],
	linux: [
		{ id: 'x64', label: 'x86-64' },
		{ id: 'arm64', label: 'ARM64' },
	],
	macos: [{ id: 'arm64', label: 'Apple Silicon' }],
};

export const TARGET_LIST: readonly BuildTarget[] = [
	{
		id: 'windows-x64',
		os: 'windows',
		osLabel: 'Windows',
		arch: 'x64',
		archLabel: 'x86-64',
		label: 'Windows (x86-64)',
		cpu: 'standard',
		file: 'calcite-windows-x64.zip',
		ext: 'zip',
		mime: 'application/zip',
		lang: 'powershell',
	},
	{
		id: 'windows-arm64',
		os: 'windows',
		osLabel: 'Windows',
		arch: 'arm64',
		archLabel: 'ARM64',
		label: 'Windows (ARM64)',
		file: 'calcite-windows-arm64.zip',
		ext: 'zip',
		mime: 'application/zip',
		lang: 'powershell',
	},
	{
		id: 'linux-x64',
		os: 'linux',
		osLabel: 'Linux',
		arch: 'x64',
		archLabel: 'x86-64',
		label: 'Linux (x86-64)',
		cpu: 'standard',
		file: 'calcite-linux-x64.tar.gz',
		ext: 'tar.gz',
		mime: 'application/gzip',
		lang: 'sh',
	},
	{
		id: 'linux-arm64',
		os: 'linux',
		osLabel: 'Linux',
		arch: 'arm64',
		archLabel: 'ARM64',
		label: 'Linux (ARM64)',
		file: 'calcite-linux-arm64.tar.gz',
		ext: 'tar.gz',
		mime: 'application/gzip',
		lang: 'sh',
	},
	{
		id: 'macos-arm64',
		os: 'macos',
		osLabel: 'macOS',
		arch: 'arm64',
		archLabel: 'Apple Silicon',
		label: 'macOS (Apple Silicon)',
		file: 'calcite-macos-arm64.tar.gz',
		ext: 'tar.gz',
		mime: 'application/gzip',
		lang: 'sh',
	},
	{
		id: 'windows-x64-v2',
		os: 'windows',
		osLabel: 'Windows',
		arch: 'x64',
		archLabel: 'x86-64-v2',
		label: 'Windows (x86-64, Legacy)',
		cpu: 'legacy',
		file: 'calcite-windows-x64-v2.zip',
		ext: 'zip',
		mime: 'application/zip',
		lang: 'powershell',
	},
	{
		id: 'linux-x64-v2',
		os: 'linux',
		osLabel: 'Linux',
		arch: 'x64',
		archLabel: 'x86-64-v2',
		label: 'Linux (x86-64, Legacy)',
		cpu: 'legacy',
		file: 'calcite-linux-x64-v2.tar.gz',
		ext: 'tar.gz',
		mime: 'application/gzip',
		lang: 'sh',
	},
] as const;

export const TARGETS: Record<TargetId, BuildTarget> = Object.fromEntries(TARGET_LIST.map((t) => [t.id, t])) as Record<TargetId, BuildTarget>;

export const ARCHIVE_MIMES: Record<string, string> = Object.fromEntries(TARGET_LIST.map((t) => [t.file, t.mime]));

export function targetFor(os: Os, arch: Arch): TargetId {
	if (os === 'macos') return 'macos-arm64';
	return `${os}-${arch}` as TargetId;
}

export const mb = (bytes: number) => `${(bytes / 1048576).toFixed(1)} MB`;

export function startCommand(target: BuildTarget, archive = target.file, folder = 'calcite'): string {
	if (target.os === 'windows') {
		return `Expand-Archive ${archive} -DestinationPath .\ncd ${folder}\nif (Test-Path .\\start.cmd) { .\\start.cmd } else { .\\calcite.exe }`;
	}
	if (target.os === 'macos') {
		return `tar -xzf ${archive}\nxattr -dr com.apple.quarantine ${folder}\ncd ${folder}\n./calcite`;
	}
	return `tar -xzf ${archive}\ncd ${folder}\n./calcite`;
}

/** The one-line installer for a system (site/install), or null where there isn't one. It takes the
 *  newest nightly, or with `stable` the newest stable release. */
export function installCommand(target: BuildTarget, stable = false): string | null {
	if (target.os === 'windows') return stable ? '& ([scriptblock]::Create((irm https://calcitemc.com/install.ps1))) -Release' : 'irm https://calcitemc.com/install.ps1 | iex';
	if (target.os === 'linux') return `curl -fsSL https://calcitemc.com/install.sh | sh${stable ? ' -s -- --release' : ''}`;
	return null;
}

interface NavigatorUAData {
	platform?: string;
	mobile?: boolean;
	getHighEntropyValues?: (hints: string[]) => Promise<{ architecture?: string; platform?: string }>;
}

export interface Detection {
	target: TargetId;
	detected: boolean;
}

// Synchronous guess from userAgent/platform, refined asynchronously with User-Agent Client Hints
// where the browser supports them (needed on Windows ARM64 and Linux ARM64 in Chromium, where the
// frozen userAgent string still reports x64/x86_64).
export function guessTargetSync(): Detection {
	if (typeof navigator === 'undefined') return { target: 'windows-x64', detected: false };
	const ua = navigator.userAgent || '';
	const plat = ((navigator as Navigator & { userAgentData?: NavigatorUAData }).userAgentData?.platform || navigator.platform || '').toLowerCase();
	if (/iphone|ipad|ipod|android/i.test(ua)) return { target: 'windows-x64', detected: false };
	const arm = /arm64|aarch64|armv8|woa/i.test(ua) || /arm64|aarch64|armv8/i.test(plat);
	if (/mac/i.test(plat) || /macintosh|mac os x/i.test(ua)) {
		return { target: 'macos-arm64', detected: true };
	}
	if (/linux|x11/i.test(plat) || /linux|x11/i.test(ua)) {
		return { target: arm ? 'linux-arm64' : 'linux-x64', detected: true };
	}
	if (/win/i.test(plat) || /windows/i.test(ua)) {
		return { target: arm ? 'windows-arm64' : 'windows-x64', detected: true };
	}
	return { target: 'windows-x64', detected: false };
}

export async function detectTarget(): Promise<Detection> {
	const fallback = guessTargetSync();
	if (typeof navigator === 'undefined') return fallback;
	const uad = (navigator as Navigator & { userAgentData?: NavigatorUAData }).userAgentData;
	if (!uad?.getHighEntropyValues) return fallback;
	if (uad.mobile) return { target: 'windows-x64', detected: false };
	try {
		const hints = await uad.getHighEntropyValues(['architecture', 'platform']);
		const p = (hints.platform || uad.platform || '').toLowerCase();
		const arch = (hints.architecture || '').toLowerCase();
		const isArm = arch === 'arm' || arch === 'arm64' || arch === 'aarch64';
		if (p === 'macos' || p.includes('mac')) return { target: 'macos-arm64', detected: true };
		if (p === 'windows' || p.includes('win')) return { target: isArm ? 'windows-arm64' : 'windows-x64', detected: true };
		if (p === 'linux') return { target: isArm ? 'linux-arm64' : 'linux-x64', detected: true };
	} catch {
		return fallback;
	}
	return fallback;
}
