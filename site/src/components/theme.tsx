'use client';

import { useLayoutEffect } from 'react';
import { cn } from '@/lib/cn';
import { THEME_SCRIPT, pickTheme, useTheme, watchTheme } from '@/lib/theme';

/** Sets the theme before the first paint, and keeps it set: a change of language renders <html>
 *  again without what the script put on it. */
export function ThemeScript() {
	useLayoutEffect(() => watchTheme(), []);
	return <script type={typeof window === 'undefined' ? 'text/javascript' : 'text/plain'} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />;
}

const SUN = 'M7 0h2v2H7zM7 14h2v2H7zM0 7h2v2H0zM14 7h2v2h-2zM2 2h2v2H2zM12 2h2v2h-2zM2 12h2v2H2zM12 12h2v2h-2zM6 4h4v1h1v1h1v4h-1v1h-1v1H6v-1H5v-1H4V6h1V5h1z';
const MOON = 'M5 1h4v1H8v1H7v2H6v3h1v2h1v1h2v1h3v-1h2v2h-1v1h-1v1h-2v1H6v-1H4v-1H3v-1H2v-2H1V6h1V4h1V3h1V2h1z';

export function ThemeToggle({ label, className }: { label: string; className?: string }) {
	const dark = useTheme() === 'dark';
	return (
		<button
			type="button"
			aria-label={label}
			aria-pressed={dark}
			title={label}
			onClick={() => pickTheme(dark ? 'light' : 'dark')}
			className={cn('grid flex-none place-items-center rule px-2.5 py-2 leading-none lg:h-[31px] lg:py-0 hover:bg-ink hover:text-paper hover:[border-style:solid]', className)}
		>
			<svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="currentColor" shapeRendering="crispEdges">
				<path d={MOON} className="in-data-[theme=dark]:hidden" />
				<path d={SUN} className="not-in-data-[theme=dark]:hidden" />
			</svg>
		</button>
	);
}
