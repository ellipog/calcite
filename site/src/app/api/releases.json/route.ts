import { buildPluginApi, buildProtocol, buildWasmtimeVersion } from '@/lib/downloads';
import { fetchReleaseCatalog } from '@/lib/releases';

// Lightweight edge-cached release index for Calcite's self-updater (`update` and `upgrade`,
// CAL-1543). Exposes only version lines, tags, commits, and metadata so servers on shared hosting
// IPs avoid GitHub's 60 req/hr unauthenticated API limit. Download URLs are intentionally omitted:
// Calcite validates tags itself and fetches archives and SHA256SUMS directly over HTTPS from
// https://github.com/ellipog/calcite/releases/download/<tag>/.

export async function GET() {
	const catalog = await fetchReleaseCatalog();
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
	};
	return Response.json(payload, {
		headers: {
			'Cache-Control': 'public, max-age=60, s-maxage=300',
		},
	});
}
