import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { StoreProvider } from '@/components/store/context';
import { isLocale } from '@/lib/i18n/config';
import { getStoreDict } from '@/lib/i18n/store';
import { catalogue } from '@/lib/store/api';
import { CATEGORIES } from '@/lib/store/listing';
import './store.css';

// The plugin store, internal until it goes public: its files end in .internal.tsx, so only
// `next dev` and CALCITE_INTERNAL=1 builds have it, and it asks not to be indexed even there.
// Nothing in the site's navigation links to it.
export const metadata: Metadata = { robots: { index: false, follow: false } };

// The directory's answers are read again at most once a minute (REVALIDATE in lib/store/api.ts).
export const revalidate = 60;

export default async function StoreLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
	const { locale } = await params;
	if (!isLocale(locale)) notFound();
	const { asOf, projects } = await catalogue();
	const names = Object.fromEntries([...projects.plugins, ...projects.ports].map((p) => [p.id, p.name]));
	return (
		<div className="store">
			<StoreProvider d={getStoreDict(locale)} asOf={asOf} categories={CATEGORIES} names={names}>
				{children}
			</StoreProvider>
		</div>
	);
}
