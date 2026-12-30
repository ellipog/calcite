import type { Metadata } from 'next';
import { NotFoundView } from '@/components/site/not-found-view';
import { ThemeScript } from '@/components/theme';
import { SITE } from '@/lib/site';
import './globals.css';

export const metadata: Metadata = {
	title: '404',
	metadataBase: new URL(SITE.url),
};

export default function GlobalNotFound() {
	return (
		<html lang="en" suppressHydrationWarning>
			<head>
				<ThemeScript />
			</head>
			<body>
				<main id="main"><NotFoundView /></main>
			</body>
		</html>
	);
}
