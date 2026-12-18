import type { Metadata } from 'next';
import { StudioShell } from '@/components/store/studio/shell';
import { isLocale } from '@/lib/i18n/config';
import { getStoreDict } from '@/lib/i18n/store';
import { PRIVATE } from '@/lib/store/seo';

// The service checks the session on every call.
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
	const { locale } = await params;
	return isLocale(locale) ? { title: getStoreDict(locale).studio.title, robots: PRIVATE } : { robots: PRIVATE };
}

export default function StudioLayout({ children }: { children: React.ReactNode }) {
	return <StudioShell>{children}</StudioShell>;
}
