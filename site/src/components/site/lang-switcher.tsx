'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { cn } from '@/lib/cn';
import { LOCALE_COOKIE, LOCALE_LABELS, localePath, LOCALES, stripLocale, type Locale } from '@/lib/i18n/config';
import { useLocale } from '@/components/locale-provider';

function persistLocale(next: Locale) {
	document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=31536000; SameSite=Lax`;
}

export function LangSwitcher({ variant = 'menu' }: { variant?: 'menu' | 'row' }) {
	const { locale, dict } = useLocale();
	const pathname = usePathname();
	const router = useRouter();
	const [open, setOpen] = useState(false);
	const wrap = useRef<HTMLDivElement>(null);

	useEffect(() => {
		if (!open) return;
		const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
		const onClick = (e: MouseEvent) => {
			if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false);
		};
		addEventListener('keydown', onKey);
		addEventListener('mousedown', onClick);
		return () => {
			removeEventListener('keydown', onKey);
			removeEventListener('mousedown', onClick);
		};
	}, [open]);

	const pick = (next: Locale) => {
		setOpen(false);
		persistLocale(next);
		if (next === locale) return;
		const { path } = stripLocale(pathname);
		const search = typeof window !== 'undefined' ? window.location.search : '';
		const hash = typeof window !== 'undefined' ? window.location.hash : '';
		router.push(localePath(next, path) + search + hash);
	};

	if (variant === 'row') {
		return (
			<div className="flex flex-wrap gap-2 py-4" role="group" aria-label={dict.nav.language}>
				{LOCALES.map((l) => {
					const active = l === locale;
					return (
						<button
							key={l}
							type="button"
							lang={l === 'zh' ? 'zh-CN' : l}
							aria-current={active ? 'true' : undefined}
							onClick={() => pick(l)}
							className={cn(
								'px-3 py-2 font-mono text-[13px] leading-none',
								active ? 'border border-ink bg-ink text-paper' : 'rule hover:bg-ink hover:text-paper hover:[border-style:solid]',
							)}
						>
							{LOCALE_LABELS[l].native}
						</button>
					);
				})}
			</div>
		);
	}

	return (
		<div ref={wrap} className="relative">
			<button
				type="button"
				aria-haspopup="menu"
				aria-expanded={open}
				aria-label={dict.nav.language}
				onClick={() => setOpen((o) => !o)}
				className="flex items-center gap-1.5 rule px-3 py-2 font-mono text-[13px] leading-none hover:bg-ink hover:text-paper hover:[border-style:solid]"
			>
				{LOCALE_LABELS[locale].short} <span aria-hidden className="text-[10px]">▾</span>
			</button>
			{open && (
				<div role="menu" aria-label={dict.nav.language} className="absolute right-0 top-full z-50 mt-1.5 grid min-w-[136px] animate-dis-in border border-ink bg-paper">
					{LOCALES.map((l, i) => {
						const active = l === locale;
						return (
							<button
								key={l}
								type="button"
								role="menuitemradio"
								aria-checked={active}
								lang={l === 'zh' ? 'zh-CN' : l}
								onClick={() => pick(l)}
								className={cn(
									'flex items-center justify-between gap-3 px-3.5 py-2.5 text-left font-mono text-[13px] leading-none whitespace-nowrap',
									i > 0 && 'rule-t',
									active ? 'bg-ink text-paper' : 'hover:bg-ink hover:text-paper',
								)}
							>
								<span>{LOCALE_LABELS[l].native}</span>
								{active && <i className="size-1.5 bg-paper" aria-hidden />}
							</button>
						);
					})}
				</div>
			)}
		</div>
	);
}
