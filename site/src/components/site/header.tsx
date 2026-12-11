'use client';

// The public site's bar: the live mark and the name, the sections, language switcher, and GitHub.
// On a phone the sections fold into a menu that dissolves in under the bar.

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { LiveMark } from '@/components/live-mark';
import { useLocale } from '@/components/locale-provider';
import { LangSwitcher } from '@/components/site/lang-switcher';
import { cn } from '@/lib/cn';
import { stripLocale } from '@/lib/i18n/config';
import { SITE } from '@/lib/site';

const on = (path: string, href: string) => path === href || path.startsWith(href + '/');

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
		{ base: '/plugins', label: dict.nav.plugins },
		{ base: '/profile', label: dict.nav.profiler },
		{ base: '/download', label: dict.nav.download },
	] as const;

	return (
		<header className="sticky top-0 z-40 rule-b bg-paper">
			<div className="flex h-16 items-center gap-6 px-(--gutter)">
				<Link href={href('/')} className="mr-auto flex items-center gap-2.5 font-display text-[24px] leading-none font-extrabold tracking-display" aria-label={dict.nav.homeAria}>
					<LiveMark cells={24} size={24} />
					calcite
				</Link>
				<nav aria-label={dict.nav.siteAria} className="flex items-center gap-1 max-md:hidden">
					{nav.map((n) => (
						<Link key={n.base} href={href(n.base)} aria-current={on(path, n.base) ? 'page' : undefined} className="group px-2.5 py-2 text-[15px] leading-none whitespace-nowrap">
							<span className={cn('bg-size-[100%_2px] bg-bottom bg-no-repeat pb-1', on(path, n.base) ? 'bg-(image:--solid) font-semibold' : 'group-hover:bg-(image:--solid)')}>{n.label}</span>
						</Link>
					))}
					<div className="ml-2 flex items-center gap-2">
						<LangSwitcher />
						<a href={SITE.github} className="group flex items-center gap-1.5 rule px-3 py-2 font-mono text-[13px] leading-none hover:bg-ink hover:text-paper hover:[border-style:solid]">
							GitHub <span aria-hidden>↗</span>
						</a>
					</div>
				</nav>
				<button
					type="button"
					className="rule px-3.5 py-2.5 font-mono text-[13px] leading-none md:hidden"
					aria-expanded={open}
					aria-controls="site-menu"
					onClick={() => setOpen((o) => !o)}
				>
					{open ? dict.nav.close : dict.nav.menu}
				</button>
			</div>
			{open && (
				<nav id="site-menu" aria-label={dict.nav.siteAria} className="absolute inset-x-0 top-full animate-dis-in rule-b bg-paper md:hidden">
					<div className="wrap grid py-2">
						{nav.map((n) => (
							<Link key={n.base} href={href(n.base)} aria-current={on(path, n.base) ? 'page' : undefined} className="flex items-center justify-between rule-b py-4 font-display text-[28px] leading-none font-bold tracking-tight">
								{n.label}
								{on(path, n.base) && <i className="size-2.5 bg-ink" aria-hidden />}
							</Link>
						))}
						<a href={SITE.github} className="flex items-center justify-between rule-b py-4 font-display text-[28px] leading-none font-bold tracking-tight">
							GitHub <span className="font-mono text-base font-normal">↗</span>
						</a>
						<LangSwitcher variant="row" />
					</div>
				</nav>
			)}
		</header>
	);
}
