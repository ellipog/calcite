'use client';

// Shared Minecraft release-line state for the download panel, its build metadata line, and the
// interactive setup builder so switching versions keeps all three in sync.

import { useMemo, useState, type ReactNode } from 'react';
import { Downloads } from '@/components/site/downloads';
import { Band } from '@/components/site/parts';
import { Setup } from '@/components/site/setup/setup';
import { DEFAULT_RELEASE_LINE, RELEASE_LINES, releasePageUrl, TARGET_LIST, type Nightly, type TargetId } from '@/lib/downloads';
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

export function DownloadSections({
	releases,
	committedDates,
	defaults,
	metaText,
	setupHead,
}: {
	releases: Record<string, Nightly | null>;
	committedDates: Record<string, string>;
	defaults: string;
	metaText: DownloadMetaText;
	setupHead: ReactNode;
}) {
	const [releaseTag, setReleaseTag] = useState<string>(DEFAULT_RELEASE_LINE.tag);
	const release = RELEASE_LINES.find((r) => r.tag === releaseTag) ?? DEFAULT_RELEASE_LINE;
	const n = releases[release.tag] ?? null;
	const committedDate = committedDates[release.tag];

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

	return (
		<>
			<section className="wrap mt-8">
				<Downloads nightly={n} release={release} onReleaseChange={setReleaseTag} />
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
					<a href={releasePageUrl(release.tag)} className="link">
						{metaText.notesLink}
					</a>
					{metaText.notesMid}
					<a href="#setup" className="link">
						{metaText.notesSetupLink}
					</a>
					{metaText.notesAfter}
				</p>
			</section>

			<Band id="setup">
				{setupHead}
				<Setup defaults={defaults} sizes={sizes} available={available} release={release} onReleaseChange={setReleaseTag} />
			</Band>
		</>
	);
}
