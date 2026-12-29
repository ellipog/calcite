import { notFound } from 'next/navigation';
import { ThreadPage } from '@/components/store/forum-thread';
import { isLocale } from '@/lib/i18n/config';
import { getForumDict } from '@/lib/i18n/forum';
import { PRIVATE } from '@/lib/store/seo';

type Props = { params: Promise<{ locale: string; id: string }> };

export async function generateMetadata({ params }: Props) {
	const { locale } = await params;
	if (!isLocale(locale)) return {};
	const { title, description } = getForumDict(locale);
	return { title, description, robots: PRIVATE };
}

export default async function Page({ params, searchParams }: Props & { searchParams: Promise<{ post?: string }> }) {
	const { id } = await params;
	if (!/^[1-9]\d*$/.test(id) || !Number.isSafeInteger(Number(id))) notFound();
	const { post } = await searchParams;
	const focus = typeof post === 'string' && /^[1-9]\d*$/.test(post) && Number.isSafeInteger(Number(post)) && Number(post) > Number(id) ? Number(post) : 0;
	return <ThreadPage key={id + '/' + focus} id={Number(id)} focus={focus} />;
}
