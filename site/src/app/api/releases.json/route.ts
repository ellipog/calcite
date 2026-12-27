import { buildPluginApi, buildProtocol, buildWasmtimeVersion } from '@/lib/downloads';
import { fetchReleaseCatalog, fetchReleases } from '@/lib/releases';

// Lightweight edge-cached release index for Calcite's self-updater (`update` and `upgrade`,
// CAL-1543). Exposes only version lines, tags, commits, and metadata so servers on shared hosting
// IPs avoid GitHub's 60 req/hr unauthenticated API limit. Download URLs are intentionally omitted:
// Calcite validates tags itself and fetches archives and SHA256SUMS directly over HTTPS from
// https://github.com/ellipog/calcite/releases/download/<tag>/.
//
// `lines` has the nightlies and maintenance builds alone, as builds and installers from before
// v1.0.0 read only that and expect no other tags there. Releases are in `releases`, the newest
// first, which isn't there until there's one.

export async function GET() {
	const [catalog, releases] = await Promise.all([fetchReleaseCatalog(), fetchReleases()]);
	const lines = catalog.filter((line) => line.builds.length > 0);
	if (lines.length === 0 && catalog.length > 0) {
		return new Response('Release availability could not be verified', { status: 502 });
	}
	const payload = {
		latest_version: lines[0]?.version ?? null,
		lines: lines.map((line) => {
			const newest = line.builds[0] ?? null;
			const builds = line.builds.slice(0, 10).map((b) => ({
				tag: b.tag,
				plugin_api: buildPluginApi(b),
				protocol: buildProtocol(b),
				wasmtime_version: buildWasmtimeVersion(b),
				commit: b.nightly?.commit ?? '',
				built: b.nightly?.built ?? b.publishedAt,
				changes: b.nightly?.changes?.length ?? 0,
			}));
			const current = builds.find((b) => b.tag === line.tag);
			return {
				version: line.version,
				kind: line.kind,
				tag: line.tag,
				plugin_api: current?.plugin_api,
				protocol: current?.protocol,
				wasmtime_version: current?.wasmtime_version,
				commit: newest?.nightly?.commit ?? '',
				built: newest?.nightly?.built ?? newest?.publishedAt ?? '',
				changes: newest?.nightly?.changes?.length ?? 0,
				builds,
			};
		}),
		releases:
			releases.length === 0
				? undefined
				: releases.map((r) => ({
						version: r.version,
						tag: r.tag,
						minecraft: r.minecraft,
						plugin_api: buildPluginApi(r),
						protocol: buildProtocol(r),
						wasmtime_version: buildWasmtimeVersion(r),
						base: r.nightly.base ?? '',
						commit: r.nightly.commit,
						built: r.nightly.built,
						changes: r.nightly.changes?.length ?? 0,
					})),
	};
	return Response.json(payload, {
		headers: {
			'Cache-Control': 'public, max-age=60, s-maxage=300',
		},
	});
}
