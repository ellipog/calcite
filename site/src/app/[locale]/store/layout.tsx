import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { StoreProvider } from '@/components/store/context';
import { StoreHeader } from '@/components/store/header';
import { isLocale } from '@/lib/i18n/config';
import { getStoreDict } from '@/lib/i18n/store';
import { catalogue } from '@/lib/store/api';
import { CATEGORIES } from '@/lib/store/listing';
import './store.css';

export const metadata: Metadata = { robots: { index: false, follow: false } };

// The directory's answers are read again at most once a minute (REVALIDATE in lib/store/api.ts).
export const revalidate = 60;

export default async function StoreLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
	const { locale } = await params;
	if (!isLocale(locale)) notFound();
	const { asOf, projects } = await catalogue(undefined, locale);
	const names = Object.fromEntries([...projects.plugins, ...projects.ports].map((p) => [p.id, p.name]));
	return (
		<div className="store">
			<StoreProvider d={getStoreDict(locale)} asOf={asOf} categories={CATEGORIES} names={names}>
				<StoreHeader />
				{children}
			</StoreProvider>
		</div>
	);
}
