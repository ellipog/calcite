'use client';

import { createContext, useContext, type ReactNode } from 'react';
import { DEFAULT_LOCALE, INTL_LOCALE, localePath, type Locale } from '@/lib/i18n/config';
import { CLIENT_EN, type ClientDict } from '@/lib/i18n/client-en';

interface LocaleValue {
	locale: Locale;
	intl: string;
	dict: ClientDict;
	href: (path: string) => string;
}

const LocaleContext = createContext<LocaleValue>({
	locale: DEFAULT_LOCALE,
	intl: INTL_LOCALE[DEFAULT_LOCALE],
	dict: CLIENT_EN,
	href: (path: string) => path,
});

export function LocaleProvider({ locale, dict, children }: { locale: Locale; dict: ClientDict; children: ReactNode }) {
	const value: LocaleValue = {
		locale,
		intl: INTL_LOCALE[locale],
		dict,
		href: (path: string) => localePath(locale, path),
	};
	return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export const useLocale = () => useContext(LocaleContext);
