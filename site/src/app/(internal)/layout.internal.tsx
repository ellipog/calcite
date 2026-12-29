import type { Metadata, Viewport } from 'next';
import { Bricolage_Grotesque, DM_Mono } from 'next/font/google';
import { ThemeScript } from '@/components/theme';
import { FocusRing } from '@/components/ui/focus-ring';
import { MarchWatch } from '@/components/ui/march-watch';
import { Toaster } from '@/components/ui/overlay';
import '../globals.css';

const bricolage = Bricolage_Grotesque({ subsets: ['latin'], axes: ['opsz'], variable: '--font-bricolage', display: 'swap' });
const dmMono = DM_Mono({ subsets: ['latin'], weight: ['400', '500'], variable: '--font-dm-mono', display: 'swap' });

// Internal pages: the brand guide and the component sheet. They exist under `next dev` and in a
// CALCITE_INTERNAL=1 build only (see next.config.ts), and ask not to be indexed even then.
export const metadata: Metadata = { robots: { index: false, follow: false } };
export const viewport: Viewport = { colorScheme: 'light dark' };

export default function InternalLayout({ children }: { children: React.ReactNode }) {
	return (
		<html lang="en" className={`${bricolage.variable} ${dmMono.variable}`} suppressHydrationWarning>
			<head>
				<ThemeScript />
			</head>
			<body>
				<Toaster>
					<div data-frame="narrow">{children}</div>
				</Toaster>
				<FocusRing />
				<MarchWatch />
			</body>
		</html>
	);
}
