import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PropertiesGenerator } from '@/components/site/tools/properties-generator';
import { toolMeta, ToolPage } from '@/components/site/tools/tool-page';
import { isLocale, localePath } from '@/lib/i18n/config';
import { getToolsDict } from '@/lib/i18n/tools';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
	const { locale } = await params;
	return isLocale(locale) ? toolMeta('properties', locale) : {};
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
	const { locale } = await params;
	if (!isLocale(locale)) notFound();
	const { save, withCalcite } = getToolsDict(locale);
	return (
		<ToolPage id="properties" locale={locale}>
			<PropertiesGenerator d={{ save, withCalcite }} download={localePath(locale, '/download')} />
		</ToolPage>
	);
}
