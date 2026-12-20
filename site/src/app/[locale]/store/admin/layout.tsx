import type { Metadata } from 'next';
import { AdminShell } from '@/components/store/admin/shell';
import { isLocale } from '@/lib/i18n/config';
import { getStoreDict } from '@/lib/i18n/store';
import { PRIVATE } from '@/lib/store/seo';

// The service checks the session and admin role on every call.
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
	const { locale } = await params;
	return isLocale(locale) ? { title: getStoreDict(locale).admin.title, robots: PRIVATE } : { robots: PRIVATE };
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
	return <AdminShell>{children}</AdminShell>;
}
