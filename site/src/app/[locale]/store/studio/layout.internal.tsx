import type { Metadata } from 'next';
import { StudioShell } from '@/components/store/studio/shell';
import { isLocale } from '@/lib/i18n/config';
import { getStoreDict } from '@/lib/i18n/store';

// The creator pages: a publisher's projects, releases, media, profile and publishing. Internal
// like the rest of the store; the service checks the session on every call.
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
	const { locale } = await params;
	return isLocale(locale) ? { title: getStoreDict(locale).studio.title } : {};
}

export default function StudioLayout({ children }: { children: React.ReactNode }) {
	return <StudioShell>{children}</StudioShell>;
}
