'use client';

// Shared Minecraft release-line state for the download panel, its build metadata line, recent
// builds/changelogs, and the interactive setup builder so switching versions keeps all of them in
// sync.

import { useMemo, useState, type ReactNode } from 'react';
import { useLocale } from '@/components/locale-provider';
import { Downloads } from '@/components/site/downloads';
import { Band, SectionHead } from '@/components/site/parts';
import { Setup } from '@/components/site/setup/setup';
import { Button } from '@/components/ui/button';
import { Disclosure } from '@/components/ui/feedback';
import {
	DEFAULT_RELEASE_LINE,
	mb,
	releaseDownloadBase,
	releasePageUrl,
	TARGET_LIST,
	TARGETS,
	type NightlyChange,
	type ReleaseBuild,
	type ReleaseLine,
	type TargetId,
	type VersionLine,
} from '@/lib/downloads';
import { t } from '@/lib/i18n/client-en';
import { SITE } from '@/lib/site';

export interface DownloadMetaText {
	builtFrom: string;
	committedOn: string;
	withCalxAt: string;
	notesBefore: string;
	notesLink: string;
	notesMid: string;
	notesSetupLink: string;
	notesAfter: string;
}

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
				<a href={releaseDownloadBase(build.tag) + target.file} className="link">
					{target.file}
					{asset ? ` (${mb(asset.size)})` : ''}
				</a>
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
	defaults,
	metaText,
	setupHead,
}: {
	lines: VersionLine[];
	defaults: string;
	metaText: DownloadMetaText;
	setupHead: ReactNode;
}) {
	const { dict } = useLocale();
	const d = dict.downloads;
	const releaseLines: ReleaseLine[] = useMemo(
		() => lines.map((l) => ({ version: l.version, tag: l.tag, latest: l.latest, kind: l.kind })),
		[lines],
	);
	const defaultLine = lines[0];
	const [releaseTag, setReleaseTag] = useState<string>(defaultLine?.tag ?? DEFAULT_RELEASE_LINE.tag);
	const [selectedTarget, setSelectedTarget] = useState<TargetId>('windows-x64');
	const activeLine = lines.find((l) => l.tag === releaseTag) ?? defaultLine;
	const release: ReleaseLine = activeLine
		? { version: activeLine.version, tag: activeLine.tag, latest: activeLine.latest, kind: activeLine.kind }
		: DEFAULT_RELEASE_LINE;
	const latestBuild = activeLine?.builds[0] ?? null;
	const n = latestBuild?.nightly ?? null;
	const committedDate = latestBuild?.committedDate;

	const { sizes, available } = useMemo(() => {
		const nextSizes: Partial<Record<TargetId, number>> = {};
		const nextAvailable: TargetId[] | undefined = n ? [] : undefined;
		for (const target of TARGET_LIST) {
			const a = n?.assets.find((x) => x.name === target.file);
			if (a) {
				nextSizes[target.id] = a.size;
				nextAvailable?.push(target.id);
			}
		}
		return { sizes: nextSizes, available: nextAvailable };
	}, [n]);

	const builds = activeLine?.builds ?? [];

	return (
		<>
			<section className="wrap mt-8">
				<Downloads
					nightly={n}
					release={release}
					releaseLines={releaseLines}
					onReleaseChange={setReleaseTag}
					onTargetChange={setSelectedTarget}
				/>
				<p className="mt-6 max-w-[72ch] text-[15px] leading-normal">
					{n ? (
						<>
							{metaText.builtFrom}
							<a href={`${SITE.github}/commit/${n.commit}`} className="link font-mono text-sm">
								{n.commit.slice(0, 7)}
							</a>
							{t(metaText.committedOn, { date: committedDate ?? n.committed.slice(0, 10) })}
							<a href={`https://github.com/ellipog/calx/commit/${n.calx}`} className="link font-mono text-sm">
								{n.calx.slice(0, 7)}
							</a>
							{metaText.withCalxAt}
						</>
					) : null}
					{metaText.notesBefore}
					<a href={latestBuild?.htmlUrl ?? releasePageUrl(release.tag)} className="link">
						{metaText.notesLink}
					</a>
					{metaText.notesMid}
					<a href="#setup" className="link">
						{metaText.notesSetupLink}
					</a>
					{metaText.notesAfter}
				</p>
			</section>

			{builds.length > 0 && (
				<Band id="builds">
					<SectionHead title={d.recentBuilds} />
					<div className="grid gap-6">
						{builds.map((b, idx) => {
							const count = b.nightly?.changes?.length ?? 0;
							const countLabel = count > 0 ? t(count === 1 ? d.commitsOne : d.commitsMany, { n: count }) : null;
							const summary = [b.committedDate || b.publishedAt.slice(0, 10), b.tag, countLabel].filter(Boolean).join(' · ');
							if (idx === 0) {
								return (
									<div key={b.tag} className="grid gap-4 rule p-5 md:p-6">
										<p className="font-mono text-sm font-medium">{summary}</p>
										<BuildBody build={b} targetId={selectedTarget} />
									</div>
								);
							}
							return (
								<Disclosure key={b.tag} summary={summary}>
									<BuildBody build={b} targetId={selectedTarget} />
								</Disclosure>
							);
						})}
					</div>
				</Band>
			)}

			<Band id="setup">
				{setupHead}
				<Setup
					defaults={defaults}
					sizes={sizes}
					available={available}
					release={release}
					releaseLines={releaseLines}
					onReleaseChange={setReleaseTag}
				/>
			</Band>
		</>
	);
}
