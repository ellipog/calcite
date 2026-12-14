import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { StoreProvider } from '@/components/store/context';
import { isLocale } from '@/lib/i18n/config';
import { getStoreDict } from '@/lib/i18n/store';
import { catalogue } from '@/lib/store/catalogue';
import { asOf, categories } from '@/lib/store/listing';
import './store.css';

// The plugin store, internal until the directory service exists (slice D): its files end in
// .internal.tsx, so only `next dev` and CALCITE_INTERNAL=1 builds have it, and it asks not to be
// indexed even there. Nothing in the site's navigation links to it.
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function StoreLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
	const { locale } = await params;
	if (!isLocale(locale)) notFound();
	const all = catalogue();
	const names = Object.fromEntries([...all.plugins, ...all.ports].map((p) => [p.id, p.name]));
	return (
		<div className="store">
			<StoreProvider d={getStoreDict(locale)} asOf={asOf()} categories={categories()} names={names}>
				{children}
			</StoreProvider>
		</div>
	);
}
