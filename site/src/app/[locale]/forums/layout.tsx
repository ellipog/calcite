import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { forumMode } from '@/lib/store/forum-mode';
import StoreLayout, { type StoreLayoutProps } from '@/components/store/layout';

export { metadata } from '@/components/store/layout';

// Only forum pages need to know the mode before rendering. Off must return a real 404.
export default async function ForumLayout(props: StoreLayoutProps) {
	await connection();
	const mode = await forumMode();
	if (mode === 'off') notFound();
	return <StoreLayout {...props} mode={mode} />;
}
