'use client';

import { createContext, useContext, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useLocale } from '@/components/locale-provider';
import { Mark } from '@/components/mark';
import { cn } from '@/lib/cn';
import { HTML_LANG, LOCALE_COOKIE, LOCALE_LABELS, localePath, preferredLocale, stripLocale, type Locale } from '@/lib/i18n/config';
import { matchingLanguages, needsLanguageSearch } from '@/lib/i18n/language-search';

type Preview = { id: Locale; blurb: string };
const OpenPicker = createContext<() => void>(() => {});

// The header, mobile navigation and footer share one dialog. Mount it only on demand.
export function LanguagePicker({ previews, children }: { previews: Preview[]; children: ReactNode }) {
	const [open, setOpen] = useState(false);
	return (
		<OpenPicker.Provider value={() => setOpen(true)}>
			{children}
			{open && <LanguageDialog previews={previews} onClose={() => setOpen(false)} />}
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

export function LangSwitcher({ compact = false }: { compact?: boolean }) {
	const { locale, dict } = useLocale();
	const open = useContext(OpenPicker);
	const { short, native } = LOCALE_LABELS[locale];
	return (
		<button
			type="button"
			aria-haspopup="dialog"
			aria-label={`${dict.nav.language}: ${native}`}
			onClick={open}
			className={cn(
				'language-trigger flex max-w-full items-center rule px-3 py-2 font-mono text-[13px] leading-none hover:bg-ink hover:text-paper hover:[border-style:solid]',
				compact ? 'gap-1.5' : 'min-h-11 gap-3',
			)}
		>
			{!compact && <PixelGlobe />}
			{compact ? short : native}
			<span aria-hidden="true" className="text-[10px]">▾</span>
		</button>
	);
}

function persistLocale(next: Locale) {
	document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=31536000; SameSite=Lax`;
}

function LanguageDialog({ previews, onClose }: { previews: Preview[]; onClose: () => void }) {
	const { locale, dict: { nav } } = useLocale();
	const pathname = usePathname();
	const router = useRouter();
	const dialog = useRef<HTMLDialogElement>(null);
	const title = useId();
	const [query, setQuery] = useState('');
	const [hover, setHover] = useState<Locale>();
	const [focus, setFocus] = useState<Locale>();
	const [suggestion] = useState(() => preferredLocale(navigator.languages));
	const search = needsLanguageSearch(previews.length);
	const matches = matchingLanguages(query, locale);
	const sample = hover ?? focus ?? locale;

	useEffect(() => {
		const panel = dialog.current!;
		// Keyboard focus is drawn in viewport coordinates. Keep the sheet still while it lands.
		panel.toggleAttribute('data-slide', !document.activeElement?.matches(':focus-visible'));
		panel.showModal();
		panel.querySelector<HTMLElement>('input, [aria-pressed="true"]')?.focus();
	}, []);

	function pick(next: Locale) {
		dialog.current?.close();
		persistLocale(next);
		if (next === locale) return;
		const { path } = stripLocale(pathname);
		router.push(localePath(next, path) + window.location.search + window.location.hash);
	}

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
				<div className="flex items-center justify-between gap-3">
					<h2 id={title} className="font-display text-[26px] leading-tight font-bold tracking-tight">{nav.chooseLanguage}</h2>
					<button type="button" aria-label={nav.close} onClick={() => dialog.current?.close()} className="grid size-11 shrink-0 place-items-center hover:bg-ink hover:text-paper">
						<svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" stroke="currentColor" strokeWidth="2"><path d="M2 2l14 14M16 2L2 16" /></svg>
					</button>
				</div>
				<div className="mt-3 mb-4 flex items-center gap-4 rule-t rule-b py-4">
					<Mark size={36} />
					{/* Reserve the tallest translation's space so the options never move under the pointer. */}
					<div className="grid text-[16px] leading-snug">
						{previews.map(({ id, blurb }) => (
							<p key={id} lang={HTML_LANG[id]} className={cn('col-start-1 row-start-1', id !== sample && 'invisible')}>{blurb}</p>
						))}
					</div>
				</div>
				{search && (
					<input
						type="search" value={query} onChange={(e) => setQuery(e.target.value)}
						aria-label={nav.searchLanguages} placeholder={nav.searchLanguages}
						className="mb-3 min-h-11 w-full border border-ink bg-paper px-3 text-base"
					/>
				)}
				<div className="grid max-h-[45dvh] grid-cols-2 gap-2 overflow-y-auto overscroll-contain p-1.5 -m-1.5">
					{matches.map((id) => {
						const active = id === locale;
						return (
							<button
								key={id}
								type="button"
								aria-pressed={active}
								onFocus={() => { setHover(undefined); setFocus(id); }}
								onBlur={() => setFocus(undefined)}
								onPointerEnter={(e) => { if (e.pointerType !== 'touch') setHover(id); }}
								onPointerLeave={() => setHover(undefined)}
								onClick={() => pick(id)}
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
				{matches.length === 0 && <p role="status" className="py-4 text-sm">{nav.noLanguages}</p>}
			</div>
		</dialog>
	);
}
