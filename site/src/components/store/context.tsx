'use client';

import { createContext, useContext, type ReactNode } from 'react';
import { useLocale } from '@/components/locale-provider';
import type { Locale } from '@/lib/i18n/config';
import { STORE_EN, type StoreDict } from '@/lib/i18n/store-en';
import type { Category } from '@/lib/store/listing';

interface StoreData {
	d: StoreDict;
	/** The day the data is as of, YYYY-MM-DD. */
	asOf: string;
	categories: Category[];
	/** Project names by approval ID, for dependencies. */
	names: Record<string, string>;
}

const StoreContext = createContext<StoreData>({ d: STORE_EN, asOf: '1970-01-01', categories: [], names: {} });

export function StoreProvider({ children, asOf = '1970-01-01', names = {}, ...value }: Omit<StoreData, 'asOf' | 'names'> & Partial<Pick<StoreData, 'asOf' | 'names'>> & { children?: ReactNode }) {
	return <StoreContext.Provider value={{ ...value, asOf, names }}>{children}</StoreContext.Provider>;
}

export function StoreCatalogueData({ children, ...data }: Partial<Pick<StoreData, 'asOf' | 'names'>> & { children: ReactNode }) {
	const store = useContext(StoreContext);
	return <StoreContext.Provider value={{ ...store, ...data }}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreData & { locale: Locale; intl: string; href: (path: string) => string } {
	const { locale, intl, href } = useLocale();
	return { ...useContext(StoreContext), locale, intl, href };
}
