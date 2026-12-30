'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { HTML_LANG, localePath, type Locale } from '@/lib/i18n/config';
import { FORUM_BASE } from '@/lib/store/config';
import { browserForumStatus, type ForumMode } from '@/lib/store/forum-status';

export const ForumModeContext = createContext<ForumMode | null>(null);

const checkMode = browserForumStatus();

/** A status request must never hold up the Store, Studio, Admin, docs or downloads. */
export function useForumMode(known?: ForumMode | null): ForumMode {
	const path = usePathname();
	const [status, setStatus] = useState<ForumMode>('off');
	useEffect(() => {
		if (known != null) return;
		let live = true;
		const refresh = () => { checkMode().then((value) => { if (live) setStatus(value); }); };
		refresh();
		window.addEventListener('focus', refresh);
		return () => { live = false; window.removeEventListener('focus', refresh); };
	}, [known, path]);
	return known ?? status;
}

/** Docs and downloads are static. Outside the store, wait for the directory before linking. */
export function ForumLink({ locale, area, children }: { locale: Locale; area: 'guide' | 'release'; children: ReactNode }) {
	const mode = useForumMode(useContext(ForumModeContext));
	if (mode === 'off') return null;
	const link = <Link href={localePath(locale, `${FORUM_BASE}?area=${area}`)} className="link">{children}</Link>;
	return area === 'guide' ? <p lang={HTML_LANG[locale]} className="mt-10">{link}</p> : link;
}
