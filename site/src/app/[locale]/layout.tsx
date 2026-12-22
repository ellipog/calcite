import type { Metadata, Viewport } from 'next';
import { Bricolage_Grotesque, DM_Mono } from 'next/font/google';
import { notFound } from 'next/navigation';
import { LocaleProvider } from '@/components/locale-provider';
import { SiteFooter } from '@/components/site/footer';
import { LanguagePicker } from '@/components/site/lang-switcher';
import { SiteHeader } from '@/components/site/header';
import { FocusRing } from '@/components/ui/focus-ring';
import { MarchWatch } from '@/components/ui/march-watch';
import { Toaster } from '@/components/ui/overlay';
import { getClientDict } from '@/lib/i18n/client';
import { HTML_LANG, isLocale, LOCALES, OG_LOCALE } from '@/lib/i18n/config';
import { getServerDict } from '@/lib/i18n/server';
import { SITE } from '@/lib/site';
import '../globals.css';

// Weight and optical size only: the type is never condensed or stretched, and the width axis was
// 54 KB of the 131 KB file.
const bricolage = Bricolage_Grotesque({ subsets: ['latin'], axes: ['opsz'], variable: '--font-bricolage', display: 'swap' });
const dmMono = DM_Mono({ subsets: ['latin'], weight: ['400', '500'], variable: '--font-dm-mono', display: 'swap' });

export const dynamicParams = false;

export function generateStaticParams() {
	return LOCALES.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
	const { locale } = await params;
	if (!isLocale(locale)) return {};
	const d = getServerDict(locale);
	return {
		metadataBase: new URL(SITE.url),
		title: { default: d.site.title, template: `%s${d.site.suffix}` },
		description: d.site.description,
		applicationName: 'calcite',
		openGraph: { type: 'website', siteName: 'calcite', title: d.site.title, description: d.site.description, locale: OG_LOCALE[locale] },
		twitter: { card: 'summary_large_image', title: d.site.title, description: d.site.description },
		formatDetection: { telephone: false, address: false, email: false },
	};
}

export const viewport: Viewport = { themeColor: '#F8F8F5', colorScheme: 'light' };

export default async function LocaleLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
	const { locale } = await params;
	if (!isLocale(locale)) notFound();
	const serverDict = getServerDict(locale);
	const clientDict = getClientDict(locale);
	// Share only the short preview sentences across languages, not the server dictionaries.
	const previews = LOCALES.map((id) => ({ id, blurb: getServerDict(id).footer.blurb }));
	return (
		<html lang={HTML_LANG[locale]} className={`${bricolage.variable} ${dmMono.variable}`}>
			<body>
				<LocaleProvider locale={locale} dict={clientDict}>
					<Toaster>
						<a href="#main" className="sr-only z-50 bg-ink px-4 py-3 font-mono text-sm text-paper focus:not-sr-only focus:fixed focus:top-2 focus:left-2">
							{serverDict.site.skipToPage}
						</a>
						<LanguagePicker previews={previews}>
							<SiteHeader />
							<main id="main">{children}</main>
							<SiteFooter locale={locale} />
						</LanguagePicker>
					</Toaster>
					<FocusRing />
					<MarchWatch />
				</LocaleProvider>
			</body>
		</html>
	);
}
