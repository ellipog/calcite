import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { StoreProvider } from './context';
import { StoreBar } from './header';
import { isLocale } from '@/lib/i18n/config';
import { getForumDict } from '@/lib/i18n/forum';
import { getStoreDict } from '@/lib/i18n/store';
import type { ForumMode } from '@/lib/store/forum-mode';
import { CATEGORIES } from '@/lib/store/listing';
import { storeRobots } from '@/lib/store/seo';
import '@/app/[locale]/plugins/store.css';
import '@/app/[locale]/plugins/project.css';
import '@/app/[locale]/plugins/workspace.css';
import '@/app/[locale]/plugins/forum.css';

// Search engines may index the Store only when the deployment sets STORE_INDEXABLE=1 (lib/store/seo.ts).
export const metadata: Metadata = { robots: storeRobots() };

export type StoreLayoutProps = { children: React.ReactNode; params: Promise<{ locale: string }> };

export default async function StoreLayout({ children, params, mode }: StoreLayoutProps & { mode?: ForumMode }) {
	const { locale } = await params;
	if (!isLocale(locale)) notFound();
	await connection();
	return (
		<div className="store">
			<StoreProvider d={getStoreDict(locale)} forum={getForumDict(locale)} forumMode={mode} categories={CATEGORIES}>
				<StoreBar /> {children}
			</StoreProvider>
		</div>
	);
}
