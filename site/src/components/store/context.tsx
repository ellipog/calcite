'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useLocale } from '@/components/locale-provider';
import type { Locale } from '@/lib/i18n/config';
import { FORUM_EN, type ForumDict } from '@/lib/i18n/forum-en';
import { STORE_EN, type StoreDict } from '@/lib/i18n/store-en';
import { session, type Session } from '@/lib/store/admin';
import type { ForumMode } from '@/lib/store/forum-mode';
import type { Category } from '@/lib/store/listing';
import { ForumModeContext, useForumMode } from './forum-visibility';

interface StoreData {
	d: StoreDict;
	forum: ForumDict;
	/** The day the data is as of, YYYY-MM-DD. */
	asOf: string;
	categories: Category[];
	/** Project names by approval ID, for dependencies. */
	names: Record<string, string>;
}

const StoreContext = createContext<StoreData>({ d: STORE_EN, forum: FORUM_EN, asOf: '1970-01-01', categories: [], names: {} });
const AccountContext = createContext<Session | null | undefined>(undefined);

/** The header and discussions see the same signed-in account, including while it loads. */
export const useStoreAccount = () => useContext(AccountContext);

type StoreProviderProps = Pick<StoreData, 'd' | 'categories'> & Partial<StoreData> & { forumMode?: ForumMode; children?: ReactNode };

export function StoreProvider({ children, asOf = '1970-01-01', names = {}, forum = FORUM_EN, forumMode, ...value }: StoreProviderProps) {
	const mode = useForumMode(forumMode);
	const [account, setAccount] = useState<Session | null | undefined>(undefined);
	useEffect(() => {
		let live = true;
		session().then(
			(value) => { if (live) setAccount(value); },
			() => { if (live) setAccount(null); },
		);
		return () => { live = false; };
	}, []);
	return (
		<StoreContext.Provider value={{ ...value, forum, asOf, names }}>
			<ForumModeContext.Provider value={mode}>
				<AccountContext.Provider value={account}>{children}</AccountContext.Provider>
			</ForumModeContext.Provider>
		</StoreContext.Provider>
	);
}

export function StoreCatalogueData({ children, ...data }: Partial<Pick<StoreData, 'asOf' | 'names'>> & { children: ReactNode }) {
	const store = useContext(StoreContext);
	return <StoreContext.Provider value={{ ...store, ...data }}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreData & { forumMode: ForumMode; locale: Locale; intl: string; href: (path: string) => string } {
	const { locale, intl, href } = useLocale();
	const forumMode = useContext(ForumModeContext) ?? 'off';
	return { ...useContext(StoreContext), forumMode, locale, intl, href };
}
