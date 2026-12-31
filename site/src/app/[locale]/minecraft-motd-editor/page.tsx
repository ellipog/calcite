import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { MotdEditor } from '@/components/site/tools/motd-editor';
import { toolMeta, ToolPage } from '@/components/site/tools/tool-page';
import { isLocale } from '@/lib/i18n/config';
import { getToolsDict } from '@/lib/i18n/tools';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
	const { locale } = await params;
	return isLocale(locale) ? toolMeta('motd', locale) : {};
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
	const { locale } = await params;
	if (!isLocale(locale)) notFound();
	const { save, motd } = getToolsDict(locale);
	return (
		<ToolPage id="motd" locale={locale}>
			<MotdEditor d={{ save, motd }} />
		</ToolPage>
	);
}
