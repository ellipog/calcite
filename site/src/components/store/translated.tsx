'use client';

// Creators' texts in the reader's language, where their browser can translate them
// (lib/store/translation.ts), and the line that says so and gives the originals back.

import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import type { Locale } from '@/lib/i18n/config';
import { fill } from '@/lib/i18n/store-en';
import type { Block } from '@/lib/markdown';
import type { Source } from '@/lib/store/listing';
import { look, start, stateOf, subscribe, translateBlocks, translateTo, version, type State, type Translate } from '@/lib/store/translation';
import { useStore } from './context';
import { useOriginals } from './prefs';
import { RichBlocks } from './rich';

const first = () => 0;

/** What the browser can do from each of `sources`. Nothing until the page is hydrated. */
function useStates(sources: Source[]): (State | undefined)[] {
	const { locale } = useStore();
	const all = sources.join();
	useEffect(() => {
		for (const from of all.split(',')) if (from) void look(from as Source, locale);
	}, [all, locale]);
	const changes = useSyncExternalStore(subscribe, version, first);
	return sources.map((from) => (changes ? stateOf(from, locale) : undefined));
}

/** `value` once `work` has translated it, and as written until then or when the reader wants that. */
export function useTranslated<T>(value: T, sources: Source[], work: (value: T, locale: Locale, translate: Translate) => Promise<T>): T {
	const { locale } = useStore();
	const [originals] = useOriginals();
	const states = useStates(sources);
	const ready = originals ? '' : sources.filter((_, i) => states[i]?.is === 'ready').join();
	const [done, setDone] = useState<{ of: T; to: T } | null>(null);
	useEffect(() => {
		if (!ready) return;
		let live = true;
		void work(value, locale, translateTo(locale)).then((to) => live && setDone({ of: value, to }));
		return () => {
			live = false;
		};
	}, [ready, value, locale, work]);
	return ready && done?.of === value ? done.to : value;
}

/** A description that isn't in the reader's language. */
export function Description({ list, from, name }: { list: Block[]; from: Source; name: string }) {
	const work = useCallback((blocks: Block[], _: Locale, translate: Translate) => translateBlocks(blocks, from, name, translate), [from, name]);
	return <RichBlocks list={useTranslated(list, [from], work)} />;
}

/** Says that the browser translated the page's texts, with a way back to the originals, or offers to
 *  when it has to download the language first. Nothing where it can't translate. */
export function TranslationBar({ sources }: { sources: Source[] }) {
	const { d, locale, intl } = useStore();
	const t = d.translation;
	const [originals, setOriginals] = useOriginals();
	const states = useStates(sources);
	const asks = sources.find((_, i) => states[i]?.is === 'ask');
	const ask = states.find((s) => s?.is === 'ask');
	const loading = states.find((s) => s?.is === 'loading');
	const ready = states.some((s) => s?.is === 'ready');
	if (!asks && !loading && !ready) return null;
	const toggle = () => setOriginals(!originals);
	const again = originals ? t.again : t.original;
	return (
		<p className="translation">
			<span role="status">{ask?.failed ? t.failed : ready && !originals && !loading ? t.done : ''}</span>{' '}
			{/* One button through every step, so it keeps the keyboard's focus. */}
			<button
				type="button"
				className="link"
				aria-disabled={loading ? true : undefined}
				onClick={() => {
					if (loading) return;
					if (!asks) return toggle();
					setOriginals(false);
					void start(asks, locale);
				}}
			>
				{loading ? fill(t.loading, { n: new Intl.NumberFormat(intl, { style: 'percent' }).format(loading.done) }) : asks ? (ready ? t.rest : t.start) : again}
			</button>
			{ready && (asks || loading) && (
				<>
					{' '}
					<button type="button" className="link" onClick={toggle}>
						{again}
					</button>
				</>
			)}
		</p>
	);
}
