'use client';

// Keep Discord visible when the sections fold into the mobile menu.

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { LiveMark } from '@/components/live-mark';
import { useLocale } from '@/components/locale-provider';
import { LangMenu, LangSwitcher } from '@/components/site/lang-switcher';
import { ThemeToggle } from '@/components/theme';
import { cn } from '@/lib/cn';
import { stripLocale } from '@/lib/i18n/config';
import { PLUGIN_STORE, SITE } from '@/lib/site';
import { FORUM_BASE } from '@/lib/store/config';

const on = (path: string, href: string) => path === href || path.startsWith(href + '/') ||
	(href === PLUGIN_STORE && (path === FORUM_BASE || path.startsWith(FORUM_BASE + '/')));

export function SiteHeader() {
	const rawPath = usePathname();
	const { path } = stripLocale(rawPath);
	const { dict, href } = useLocale();
	const [open, setOpen] = useState(false);
	const [at, setAt] = useState(rawPath);
	// a new page closes the menu, as it's rendered rather than in an effect
	if (at !== rawPath) {
		setAt(rawPath);
		setOpen(false);
	}
	useEffect(() => {
		if (!open) return;
		const key = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
		addEventListener('keydown', key);
		return () => removeEventListener('keydown', key);
	}, [open]);

	const nav = [
		{ base: '/docs', label: dict.nav.docs },
		{ base: '/benchmarks', label: dict.nav.benchmarks },
		{ base: PLUGIN_STORE, label: dict.nav.plugins },
		{ base: '/profile', label: dict.nav.profiler },
		{ base: '/download', label: dict.nav.download },
	] as const;

	return (
		<header className="sticky top-0 z-40 rule-b bg-paper">
			<div className="flex h-16 items-center gap-2 px-(--gutter)">
				<Link href={href('/')} className="mr-auto flex items-center gap-2.5 font-display text-[24px] leading-none font-extrabold tracking-display" aria-label={dict.nav.homeAria}>
					<LiveMark cells={24} size={24} />
					calcite
				</Link>{' '}
				<nav aria-label={dict.nav.siteAria} className="flex items-center gap-1 max-lg:hidden">
					{nav.map((n) => (
						<Link key={n.base} href={href(n.base)} prefetch={n.base === PLUGIN_STORE && !on(path, n.base) ? true : undefined} aria-current={on(path, n.base) ? 'page' : undefined} className="group px-2.5 py-2 text-[15px] leading-none whitespace-nowrap">
							<span className={cn('bg-size-[100%_2px] bg-bottom bg-no-repeat pb-1', on(path, n.base) ? 'bg-(image:--solid) font-semibold' : 'group-hover:bg-(image:--solid)')}>{n.label}</span>{' '}
						</Link>
					))}
					<div className="ml-2 flex items-center gap-2">
						<LangMenu />{' '}
						<ThemeToggle label={dict.nav.darkTheme} />{' '}
						<a href={SITE.github} className="group flex items-center gap-1.5 rule px-3 py-2 font-mono text-[13px] leading-none hover:bg-ink hover:text-paper hover:[border-style:solid]">
							GitHub <span aria-hidden>↗</span>
						</a>
					</div>
				</nav>{' '}
				<ThemeToggle label={dict.nav.darkTheme} className="lg:hidden" />{' '}
				<a href={SITE.discord} aria-label="Discord" title="Discord" className="flex items-center gap-1.5 rule px-2.5 py-2 font-mono text-[13px] leading-none hover:bg-ink hover:text-paper hover:[border-style:solid] lg:py-1.5">
					<svg aria-hidden="true" width="19" height="17" viewBox="0 0 24 24" fill="currentColor">
						<path fillRule="evenodd" d="M20.32 4.37a19.8 19.8 0 0 0-4.89-1.52l-.69 1.29a18.5 18.5 0 0 0-5.48 0l-.7-1.29a19.7 19.7 0 0 0-4.89 1.52C.53 9.05-.32 13.58.1 18.11a19.8 19.8 0 0 0 6.08 3.03l1.23-2.02a12 12 0 0 1-1.96-1l.45-.36a14.4 14.4 0 0 0 12.2 0l.45.36a12 12 0 0 1-1.96 1l1.23 2.02a19.8 19.8 0 0 0 6.08-3.03c.5-5.18-.84-9.68-3.58-13.74ZM8 15.33a2.16 2.42 0 1 0 0-4.84 2.16 2.42 0 1 0 0 4.84Zm8 0a2.16 2.42 0 1 0 0-4.84 2.16 2.42 0 1 0 0 4.84Z" />
					</svg>
					<span className="max-xl:hidden">Discord</span>
				</a>{' '}
				<button
					type="button"
					className="rule px-3.5 py-2.5 font-mono text-[13px] leading-none lg:hidden"
					aria-expanded={open}
					aria-controls="site-menu"
					onClick={() => setOpen((o) => !o)}
				>
					{open ? dict.nav.close : dict.nav.menu}
				</button>
			</div>
			{open && (
				<nav id="site-menu" aria-label={dict.nav.siteAria} className="absolute inset-x-0 top-full max-h-[calc(100dvh-4rem)] overflow-y-auto animate-dis-in rule-b bg-paper lg:hidden">
					<div className="wrap grid py-2">
						{nav.map((n) => (
							<Link key={n.base} href={href(n.base)} prefetch={n.base === PLUGIN_STORE && !on(path, n.base) ? true : undefined} aria-current={on(path, n.base) ? 'page' : undefined} className="flex items-center justify-between rule-b py-4 font-display text-[28px] leading-none font-bold tracking-tight">
								{n.label}
								{on(path, n.base) && <i className="size-2.5 bg-ink" aria-hidden />}
							</Link>
						))}
						<a href={SITE.github} className="flex items-center justify-between rule-b py-4 font-display text-[28px] leading-none font-bold tracking-tight">
							GitHub <span className="font-mono text-base font-normal">↗</span>
						</a>
						<div className="py-4">
							<LangSwitcher />
						</div>
					</div>
				</nav>
			)}
		</header>
	);
}
