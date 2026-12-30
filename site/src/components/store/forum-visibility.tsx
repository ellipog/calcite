'use client';

import Link from 'next/link';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { HTML_LANG, localePath, type Locale } from '@/lib/i18n/config';
import { FORUM_BASE } from '@/lib/store/config';
import { readForumMode, type ForumMode } from '@/lib/store/forum-status';

export const ForumModeContext = createContext<ForumMode | null>(null);

/** Docs and downloads are static. Outside the store, wait for the directory before linking. */
export function ForumLink({ locale, area, children }: { locale: Locale; area: 'guide' | 'release'; children: ReactNode }) {
	const mode = useContext(ForumModeContext);
	const [status, setStatus] = useState<ForumMode>('off');
	useEffect(() => {
		if (mode !== null) return;
		const controller = new AbortController();
		readForumMode(async (path) => {
			// Public pages should never prompt for the staging store's password.
			const res = await fetch(`/api/v1${path}`, { cache: 'no-store', headers: { 'X-Calcite-Forum-Link': '1' }, signal: controller.signal });
			return res.ok ? res.json() : null;
		}).then((value) => {
			if (!controller.signal.aborted) setStatus(value);
		});
		return () => controller.abort();
	}, [mode]);

	if ((mode ?? status) === 'off') return null;
	const link = <Link href={localePath(locale, `${FORUM_BASE}?area=${area}`)} className="link">{children}</Link>;
	return area === 'guide' ? <p lang={HTML_LANG[locale]} className="mt-10">{link}</p> : link;
}
