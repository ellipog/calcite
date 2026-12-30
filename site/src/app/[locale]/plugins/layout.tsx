import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { StoreProvider } from '@/components/store/context';
import { StoreBar } from '@/components/store/header';
import { isLocale } from '@/lib/i18n/config';
import { getForumDict } from '@/lib/i18n/forum';
import { getStoreDict } from '@/lib/i18n/store';
import { forumMode } from '@/lib/store/forum-mode';
import { CATEGORIES } from '@/lib/store/listing';
import { storeRobots } from '@/lib/store/seo';
import './store.css';
import './project.css';
import './workspace.css';
import './forum.css';

// Search engines may index the Store only when the deployment sets STORE_INDEXABLE=1 (lib/store/seo.ts).
export const metadata: Metadata = { robots: storeRobots() };

export default async function StoreLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
	const { locale } = await params;
	if (!isLocale(locale)) notFound();
	await connection();
	return (
		<div className="store">
			<StoreProvider d={getStoreDict(locale)} forum={getForumDict(locale)} forumMode={await forumMode()} categories={CATEGORIES}>
				<StoreBar /> {children}
			</StoreProvider>
		</div>
	);
}
