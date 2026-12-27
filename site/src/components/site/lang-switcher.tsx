'use client';

import { createContext, useContext, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useLocale } from '@/components/locale-provider';
import { cn } from '@/lib/cn';
import { HTML_LANG, LOCALE_COOKIE, LOCALE_LABELS, localePath, LOCALES, preferredLocale, stripLocale, type Locale } from '@/lib/i18n/config';
import { STORE_BASE } from '@/lib/store/config';

const OpenPicker = createContext<() => void>(() => {});

// The mobile navigation and footer share one dialog. Mount it only on demand.
export function LanguagePicker({ children }: { children: ReactNode }) {
	const [open, setOpen] = useState(false);
	return (
		<OpenPicker.Provider value={() => setOpen(true)}>
			{children}
			{open && <LanguageDialog onClose={() => setOpen(false)} />}
		</OpenPicker.Provider>
	);
}

function PixelGlobe() {
	const clip = useId();
	// Two copies of the same land mass slide behind a fixed pixel outline.
	const land = 'M0 4h5v2h2v2H5v2H3v3H1v-3H0zM6 11h4v2h2v2h-2v3H8v-3H6zM11 4h5v3h4v3h-4v4h-2v-2h-2V9h-2V6h1z';
	return (
		<svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="currentColor" shapeRendering="crispEdges">
			<defs>
				<clipPath id={clip}><path d="M6 2h8v2h2v2h2v8h-2v2h-2v2H6v-2H4v-2H2V6h2V4h2z" /></clipPath>
			</defs>
			<path fillRule="evenodd" d="M6 0h8v2h2v2h2v2h2v8h-2v2h-2v2h-2v2H6v-2H4v-2H2v-2H0V6h2V4h2z M6 2h8v2h2v2h2v8h-2v2h-2v2H6v-2H4v-2H2V6h2V4h2z" />
			<g clipPath={`url(#${clip})`}>
				<g className="language-globe"><path d={land} /><path d={land} transform="translate(20)" /></g>
			</g>
		</svg>
	);
}

/** The footer's and the mobile navigation's button, which opens the picker. */
export function LangSwitcher() {
	const { locale, dict } = useLocale();
	const open = useContext(OpenPicker);
	const { native } = LOCALE_LABELS[locale];
	return (
		<button
			type="button"
			aria-haspopup="dialog"
			aria-label={`${dict.nav.language}: ${native}`}
			onClick={open}
			className="language-trigger flex min-h-11 max-w-full items-center gap-3 rule px-3 py-2 font-mono text-[13px] leading-none hover:bg-ink hover:text-paper hover:[border-style:solid]"
		>
			<PixelGlobe />
			{native} <span aria-hidden="true" className="text-[10px]">▾</span>
		</button>
	);
}

/** The desktop header's menu, open right below its button. */
export function LangMenu() {
	const { locale, dict } = useLocale();
	const go = useSwitchLocale();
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
								lang={HTML_LANG[l]}
								onClick={() => { setOpen(false); go(l); }}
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

/** Remembers a language and shows this page in it, with the same query and fragment. */
function useSwitchLocale() {
	const { locale } = useLocale();
	const pathname = usePathname();
	const router = useRouter();
	return (next: Locale) => {
		document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=31536000; SameSite=Lax`;
		if (next === locale) return;
		const { path } = stripLocale(pathname);
		router.push(localePath(next, path) + window.location.search + window.location.hash);
		// The browser can translate the creators' texts there, but may need a click such as this one first.
		if (path === STORE_BASE || path.startsWith(`${STORE_BASE}/`)) void import('@/lib/store/translation').then((t) => t.pick(next)).catch(() => {});
	};
}

function LanguageDialog({ onClose }: { onClose: () => void }) {
	const { locale, dict: { nav } } = useLocale();
	const go = useSwitchLocale();
	const dialog = useRef<HTMLDialogElement>(null);
	const title = useId();
	const [suggestion] = useState(() => preferredLocale(navigator.languages));

	useEffect(() => {
		const panel = dialog.current!;
		// Keyboard focus is drawn in viewport coordinates. Keep the sheet still while it lands.
		panel.toggleAttribute('data-slide', !document.activeElement?.matches(':focus-visible'));
		panel.showModal();
		panel.querySelector<HTMLElement>('[aria-pressed="true"]')?.focus();
	}, []);

	return (
		<dialog
			ref={dialog}
			aria-labelledby={title}
			onClose={onClose}
			onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}
			onKeyDown={(event) => {
				// Escape closes this sheet without also dismissing the mobile navigation behind it.
				if (event.key === 'Escape') event.stopPropagation();
			}}
			className="language-dialog d-dialog m-auto w-[min(480px,calc(100vw-32px))] max-h-[90dvh] overscroll-contain border border-ink bg-paper p-0 text-ink"
		>
			<div className="p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-6">
				<div className="mb-4 flex items-center justify-between gap-3">
					<h2 id={title} className="font-display text-[26px] leading-tight font-bold tracking-tight">{nav.chooseLanguage}</h2>
					<button type="button" aria-label={nav.close} onClick={() => dialog.current?.close()} className="grid size-11 shrink-0 place-items-center hover:bg-ink hover:text-paper">
						<svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" stroke="currentColor" strokeWidth="2"><path d="M2 2l14 14M16 2L2 16" /></svg>
					</button>
				</div>
				<div className="grid grid-cols-2 gap-2">
					{LOCALES.map((id) => {
						const active = id === locale;
						return (
							<button
								key={id}
								type="button"
								aria-pressed={active}
								onClick={() => { dialog.current?.close(); go(id); }}
								className={cn(
									'flex min-h-12 min-w-0 flex-wrap items-center justify-between gap-x-2 gap-y-1 px-3 py-2 text-left font-mono text-[14px] leading-tight',
									active ? 'border border-ink bg-ink text-paper' : 'rule hover:[border-style:solid] hover:tint-12 focus-visible:tint-12',
								)}
							>
								<span lang={HTML_LANG[id]} className="wrap-anywhere">{LOCALE_LABELS[id].native}</span>
								{active && <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2"><path d="m2 8 4 4 8-8" /></svg>}
								{!active && id === suggestion && <span className="text-[11px] text-soft">{nav.suggestedLanguage}</span>}
							</button>
						);
					})}
				</div>
			</div>
		</dialog>
	);
}
