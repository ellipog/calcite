import { cookies } from 'next/headers';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { ThreadPage } from '@/components/store/forum-thread';
import { isLocale } from '@/lib/i18n/config';
import { getForumDict } from '@/lib/i18n/forum';
import { threadTitle } from '@/lib/store/forum';
import { DIRECTORY_SESSION, readThread } from '@/lib/store/forum-detail';
import { PRIVATE } from '@/lib/store/seo';

type Props = { params: Promise<{ locale: string; id: string }> };

// Share one access check between metadata and the page, within this request only.
const threadForPage = cache(async (id: string) => {
	const session = (await cookies()).get(DIRECTORY_SESSION)?.value;
	const thread = await readThread(id, session);
	if (!thread) notFound();
	return thread;
});

export async function generateMetadata({ params }: Props) {
	const { locale, id } = await params;
	if (!isLocale(locale)) return {};
	const d = getForumDict(locale);
	const thread = await threadForPage(id);
	return { title: threadTitle(thread, d), description: d.description, robots: PRIVATE };
}

export default async function Page({ params, searchParams }: Props & { searchParams: Promise<{ post?: string }> }) {
	const { id } = await params;
	await threadForPage(id);
	const { post } = await searchParams;
	const focus = typeof post === 'string' && /^[1-9]\d*$/.test(post) && Number.isSafeInteger(Number(post)) && Number(post) > Number(id) ? Number(post) : 0;
	return <ThreadPage key={id + '/' + focus} id={Number(id)} focus={focus} />;
}
