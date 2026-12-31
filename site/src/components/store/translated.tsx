'use client';

// Creators' texts in the reader's language, where their browser can translate them
// (lib/store/translation.ts), and the line that says so and gives the originals back.

import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type RefObject } from 'react';
import type { Locale } from '@/lib/i18n/config';
import { fill } from '@/lib/i18n/store-en';
import { LANGUAGE_PICKED } from '@/lib/store/config';
import { look, pick, start, stateOf, subscribe, translateTo, version, type State, type Translate } from '@/lib/store/translation';
import { useStore } from './context';
import { useOriginals } from './prefs';

const first = () => 0;

/** What the browser can do from each of `sources`. Nothing until the page is hydrated. */
function useStates(sources: Locale[]): (State | undefined)[] {
	const { locale } = useStore();
	const all = sources.join();
	useEffect(() => {
		for (const from of all.split(',')) if (from) void look(from as Locale, locale);
	}, [all, locale]);
	const changes = useSyncExternalStore(subscribe, version, first);
	return sources.map((from) => (changes ? stateOf(from, locale) : undefined));
}

type Result<T> = { of: T; locale: Locale; ready: string } & ({ failed: false; value: T } | { failed: true });

/** The text and its status change in the same render. A ready translator can still take several
 *  seconds to finish a page, or fail partway through it. */
export function useTranslated<T>(value: T, sources: Locale[], work: (value: T, locale: Locale, translate: Translate, names: Record<string, string>) => Promise<T>) {
	const { locale, names } = useStore();
	const [originals] = useOriginals();
	const states = useStates(sources);
	const ready = originals ? '' : sources.filter((_, i) => states[i]?.is === 'ready').join();
	const [done, setDone] = useState<Result<T> | null>(null);
	const [attempt, retry] = useState(0);
	useEffect(() => {
		if (!ready) return;
		let live = true;
		const page = { of: value, locale, ready };
		void work(value, locale, translateTo(locale), names).then(
			(value) => live && setDone({ ...page, failed: false, value }),
			() => live && setDone({ ...page, failed: true }),
		);
		return () => {
			live = false;
		};
	}, [ready, value, locale, work, attempt, names]);
	const result = ready && done?.of === value && done.locale === locale ? done : null;
	const working = !!ready && result?.ready !== ready;
	const again = () => {
		setDone(null);
		retry((n) => n + 1);
	};
	const progress = { sources, states, working, retry: result?.failed && !working ? again : undefined };
	const bar = <TranslationBar {...progress} />;
	return [result && !result.failed ? result.value : value, bar, progress] as const;
}

type Progress = { sources: Locale[]; states: (State | undefined)[]; working: boolean; retry?: () => void };

/** When an action goes away, keep the keyboard's focus where the reader was. */
function Action({ children, onClick, next, disabled }: { children: string; onClick: () => void; next: RefObject<HTMLElement | null>; disabled?: boolean }) {
	const button = useRef<HTMLButtonElement>(null);
	useLayoutEffect(() => {
		const own = button.current;
		const first = next.current;
		return () => {
			if (document.activeElement === own) first?.focus({ preventScroll: true });
		};
	}, [next]);
	return (
		<button type="button" className="link" ref={button} aria-disabled={disabled || undefined} onClick={disabled ? undefined : onClick}>
			{children}
		</button>
	);
}

/** The page and the release list can each offer the next language their texts need. */
function useLanguages(sources: Locale[], states: Progress['states']) {
	const { d, intl } = useStore();
	const asks = sources.find((_, i) => states[i]?.is === 'ask');
	const failed = states.some((s) => s?.is === 'ask' && s.failed);
	const ready = states.some((s) => s?.is === 'ready');
	const loading = states.find((s) => s?.is === 'loading');
	const progress = (done: number) => fill(d.translation.loading, { n: new Intl.NumberFormat(intl, { style: 'percent' }).format(done) });
	return { asks, failed, ready, loading, progress };
}

/** Says that the browser translated the page's texts, with a way back to the originals, or offers to
 *  when it has to download the language first. Nothing where it can't translate. */
export function TranslationBar({ sources, states, working, retry }: Progress) {
	const { d, locale } = useStore();
	const t = d.translation;
	const [originals, setOriginals] = useOriginals();
	const main = useRef<HTMLButtonElement>(null);
	useEffect(() => {
		const picked = (e: Event) => {
			if (!originals) void pick((e as CustomEvent<Locale>).detail);
		};
		window.addEventListener(LANGUAGE_PICKED, picked);
		return () => window.removeEventListener(LANGUAGE_PICKED, picked);
	}, [originals]);
	const { asks, failed, ready, loading, progress } = useLanguages(sources, states);
	if (!asks && !loading && !ready) return null;
	const toggle = () => setOriginals(!originals);
	const again = originals ? t.again : t.original;
	const offer = ready && !retry ? t.rest : t.start;
	const status = states.every((s) => s?.is === 'ready') ? t.done : t.partial;
	return (
		<p className="translation">
			<span role="status">
				{/* Read out at every quarter, where the button shows every percent. */}
				{loading ? <span className="sr-only">{progress(Math.floor(loading.done * 4) / 4)}</span> : working ? t.translating : retry || failed ? t.failed : ready && !originals ? status : ''}
			</span>{' '}
			{/* One button through every step, so it keeps the keyboard's focus. */}
			<button
				type="button"
				className="link"
				ref={main}
				aria-disabled={loading ? true : undefined}
				aria-label={loading ? offer : undefined}
				onClick={() => {
					if (loading) return;
					if (retry) return retry();
					if (!asks) return toggle();
					setOriginals(false);
					void start(asks, locale);
				}}
			>
				{loading ? progress(loading.done) : asks || retry ? offer : again}
			</button>
			{ready && !retry && (asks || loading) && (
				<>
					{' '}
					<Action onClick={toggle} next={main}>
						{again}
					</Action>
				</>
			)}
		</p>
	);
}

/** Readers can reach the notes without seeing the page controls. Offer only a language the
 *  notes need, even when the description is waiting for a different one. */
export function ReleaseHeading({ notes, progress }: { notes: Locale[]; progress: Progress }) {
	const { d, locale } = useStore();
	const [originals] = useOriginals();
	const heading = useRef<HTMLHeadingElement>(null);
	const { sources, states, working, retry } = progress;
	const t = d.translation;
	const languages = notes.map((from) => states[sources.indexOf(from)]);
	const { asks, failed, ready, loading, progress: percent } = useLanguages(notes, languages);
	const pending = asks || loading || (ready && (working || retry));
	const busy = states.some((s) => s?.is === 'loading') || (!asks && working);
	const translate = () => {
		if (asks) void start(asks, locale);
		else retry?.();
	};
	return (
		<>
			<h2 ref={heading} tabIndex={-1}>{d.page.releases}</h2>{' '}
			{!originals && pending && (
				<p className="translation">
					{(retry || failed) && <span>{t.failed}</span>}
					<Action next={heading} disabled={busy} onClick={translate}>
						{loading ? percent(loading.done) : !asks && working ? t.translating : t.notes}
					</Action>
				</p>
			)}
		</>
	);
}
