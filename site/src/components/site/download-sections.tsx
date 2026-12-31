'use client';

// Shared Minecraft release-line state for the download panel, its build metadata line, recent
// builds/changelogs, and the interactive setup builder so switching versions keeps all of them in
// sync.

import { useState } from 'react';
import { useLocale } from '@/components/locale-provider';
import { BuildChoice, Downloads } from '@/components/site/downloads';
import { Setup } from '@/components/site/setup/setup';
import { Button } from '@/components/ui/button';
import { Disclosure } from '@/components/ui/feedback';
import {
	DEFAULT_RELEASE_LINE,
	downloadVersionOptions,
	mb,
	targetAvailability,
	releaseArchives,
	releaseDownloadBase,
	TARGET_LIST,
	TARGETS,
	type NightlyChange,
	type Release,
	type ReleaseBuild,
	type ReleaseLine,
	type TargetId,
	type VersionLine,
} from '@/lib/downloads';
import { t } from '@/lib/i18n/client-en';
import { SITE } from '@/lib/site';

function ChangeList({ items }: { items: NightlyChange[] }) {
	return (
		<ul className="grid gap-1.5 text-[15px] leading-snug">
			{items.map((c) => (
				<li key={c.sha} className="relative pl-4">
					<span aria-hidden className="absolute top-[0.55em] left-0 size-[5px] bg-ink" />
					<span>{c.title}</span>{' '}
					<span className="font-mono text-xs text-soft">
						{c.pr !== undefined && (
							<>
								<a href={`${SITE.github}/pull/${c.pr}`} className="link">
									#{c.pr}
								</a>
								{', '}
							</>
						)}
						<a href={`${SITE.github}/commit/${c.sha}`} className="link">
							{c.sha.slice(0, 7)}
						</a>
					</span>
				</li>
			))}
		</ul>
	);
}

function BuildBody({ build, targetId }: { build: ReleaseBuild; targetId: TargetId }) {
	const { dict } = useLocale();
	const d = dict.downloads;
	const [expanded, setExpanded] = useState(false);
	const n = build.nightly;
	const target = TARGETS[targetId];
	const asset = n?.assets.find((a) => a.name === target.file) ?? null;
	const availability = targetAvailability(target, releaseArchives(build));
	const changes = n?.changes ?? [];
	const perf = changes.filter((c) => c.category === 'performance');
	const feat = changes.filter((c) => c.category === 'feature');
	const fix = changes.filter((c) => c.category === 'fix');
	const other = changes.filter((c) => c.category === 'other');
	const hasServerChanges = perf.length > 0 || feat.length > 0 || fix.length > 0;
	const prevCommit = n?.previous?.commit;
	const foldable = changes.length > 3;
	const folded = foldable && !expanded;

	return (
		<div className="grid gap-5">
			<div className="flex flex-wrap items-baseline gap-x-5 gap-y-2 font-mono text-xs">
				<a href={build.htmlUrl} className="link">
					{build.tag}
				</a>
				{n && (
					<a href={`${SITE.github}/commit/${n.commit}`} className="link">
						{n.commit.slice(0, 7)}
					</a>
				)}
				{n && prevCommit && prevCommit !== n.commit && (
					<a href={`${SITE.github}/compare/${prevCommit.slice(0, 7)}...${n.commit.slice(0, 7)}`} className="link">
						{d.compareDiff}
					</a>
				)}
				{n && (
					<a href={`https://github.com/ellipog/calx/commit/${n.calx}`} className="link text-soft">
						calx {n.calx.slice(0, 7)}
					</a>
				)}
				{availability === 'available' ? (
					<a href={releaseDownloadBase(build.tag) + target.file} className="link">
						{target.file}
						{asset ? ` (${mb(asset.size)})` : ''}
					</a>
				) : (
					<span className="text-soft">
						{target.file} {availability === 'unknown' ? d.availabilityUnknown : target.cpu === 'legacy' ? d.legacyUnavailableTag : d.nextNightlyTag}
					</span>
				)}
				<a href={build.htmlUrl} className="link text-soft">
					{d.releaseNotes}
				</a>
			</div>

			{changes.length > 0 && (
				<div className="grid gap-3">
					<div
						className={
							folded
								? 'grid max-h-[106px] gap-4 overflow-hidden [mask-image:linear-gradient(to_bottom,#000_0%,#000_58%,transparent_100%)] [-webkit-mask-image:linear-gradient(to_bottom,#000_0%,#000_58%,transparent_100%)]'
								: 'grid gap-4'
						}
					>
						{perf.length > 0 && (
							<div className="grid gap-2">
								<span className="label">{d.catPerf}</span>
								<ChangeList items={perf} />
							</div>
						)}
						{feat.length > 0 && (
							<div className="grid gap-2">
								<span className="label">{d.catFeature}</span>
								<ChangeList items={feat} />
							</div>
						)}
						{fix.length > 0 && (
							<div className="grid gap-2">
								<span className="label">{d.catFix}</span>
								<ChangeList items={fix} />
							</div>
						)}
						{other.length > 0 &&
							(hasServerChanges ? (
								<Disclosure summary={t(d.catOther, { n: other.length })}>
									<ChangeList items={other} />
								</Disclosure>
							) : (
								<div className="grid gap-2">
									<span className="label">{t(d.catOther, { n: other.length })}</span>
									<ChangeList items={other} />
								</div>
							))}
					</div>
					{foldable && (
						<div>
							<Button variant="secondary" size="sm" aria-expanded={expanded} onClick={() => setExpanded((v) => !v)}>
								{expanded ? d.showLess : t(d.showMore, { n: changes.length })}
							</Button>
						</div>
					)}
				</div>
			)}
		</div>
	);
}

export function DownloadSections({
	lines,
	releases,
	defaults,
	setupTitle,
}: {
	lines: VersionLine[];
	// The stable releases, the newest first.
	releases: Release[];
	defaults: string;
	setupTitle: string;
}) {
	const { dict } = useLocale();
	const d = dict.downloads;
	const nightlyVersions = downloadVersionOptions(lines);
	const defaultLine = lines.find((line) => line.tag === nightlyVersions[0]?.tag);
	const [releaseTag, setReleaseTag] = useState<string>(defaultLine?.tag ?? DEFAULT_RELEASE_LINE.tag);
	const [pickedStable, setPickedStable] = useState(false);
	const [selectedTarget, setSelectedTarget] = useState<TargetId>('windows-x64');
	const newestStable = releases[0] ?? null;
	const stable = pickedStable ? newestStable : null;
	const versions = stable ? [{ tag: stable.tag, version: stable.minecraft, updatedAt: stable.nightly.built, support: 'current' as const }] : nightlyVersions;
	const activeLine = lines.find((l) => l.tag === releaseTag) ?? defaultLine;
	const release: ReleaseLine = stable
		? { version: stable.minecraft, tag: stable.tag }
		: activeLine
			? { version: activeLine.version, tag: activeLine.tag, latest: activeLine.latest, kind: activeLine.kind }
			: DEFAULT_RELEASE_LINE;
	const latestBuild = stable ?? activeLine?.builds[0] ?? null;
	const n = latestBuild?.nightly ?? null;

	const archives = lines.length === 0 && !stable ? new Set<string>() : releaseArchives(latestBuild);
	const sizes: Partial<Record<TargetId, number>> = {};
	const available: TargetId[] = [];
	for (const target of TARGET_LIST) {
		const a = n?.assets.find((x) => x.name === target.file);
		if (a) sizes[target.id] = a.size;
		if (targetAvailability(target, archives) === 'available') available.push(target.id);
	}

	const builds: ReleaseBuild[] = stable ? releases : (activeLine?.builds ?? []);

	return (
		<>
			<section id="build" className="scroll-mt-24">
				{newestStable && <BuildChoice version={newestStable.version} stable={pickedStable} onChange={setPickedStable} />}
				<Downloads
					selected={selectedTarget}
					setupTitle={setupTitle}
					nightly={n}
					archives={archives}
					releaseKnown={latestBuild !== null}
					release={release}
					stable={stable !== null}
					versions={versions}
					onReleaseChange={setReleaseTag}
					onTargetChange={setSelectedTarget}
				/>
			</section>

			<section id="setup" className="my-12 scroll-mt-24 lg:my-16">
				<h2 className="mb-6 font-display text-[clamp(32px,4vw,60px)] leading-none font-extrabold tracking-title">{setupTitle}</h2>
				<Setup defaults={defaults} sizes={sizes} available={available} availabilityUnknown={archives === null} release={release} target={selectedTarget} />
			</section>

			{builds.length > 0 && (
				<section id="builds" className="rule-t">
					<Disclosure big summary={`${d.recentBuilds} · ${stable ? t(d.stable, { version: stable.version }) : release.version}`}>
						{builds.map((b) => {
							const count = b.nightly?.changes?.length ?? 0;
							const countLabel = count > 0 ? t(count === 1 ? d.commitsOne : d.commitsMany, { n: count }) : null;
							const summary = [b.committedDate || b.publishedAt.slice(0, 10), b.tag, countLabel].filter(Boolean).join(' · ');
							return (
								<Disclosure key={b.tag} summary={summary}>
									<BuildBody build={b} targetId={selectedTarget} />
								</Disclosure>
							);
						})}
					</Disclosure>
				</section>
			)}
		</>
	);
}
