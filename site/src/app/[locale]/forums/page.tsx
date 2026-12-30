import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { Forum } from '@/components/store/forum';
import { isLocale } from '@/lib/i18n/config';
import { getForumDict } from '@/lib/i18n/forum';
import { meta } from '@/lib/meta';
import { catalogue } from '@/lib/store/api';
import { FORUM_BASE } from '@/lib/store/config';
import { forumMode } from '@/lib/store/forum-mode';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
	const { locale } = await params;
	if (!isLocale(locale)) return {};
	const { title, description } = getForumDict(locale);
	return meta({ title, description, path: FORUM_BASE, locale });
}

export default async function Page({ params }: Props) {
	const { locale } = await params;
	if (!isLocale(locale)) notFound();
	await connection();
	if (await forumMode() === 'off') notFound();
	const { projects } = await catalogue(undefined, locale);
	const plugins = projects.map(({ id, name }) => ({ id, name }));
	return <Forum plugins={plugins.sort((a, b) => a.name.localeCompare(b.name, locale))} />;
}
