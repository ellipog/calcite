// What the store's routes share: their metadata, and the browse and project pages built from the
// directory's listings. The routes themselves are thin, internal-only files under app/[locale]/store.

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { isLocale } from '@/lib/i18n/config';
import { getStoreDict } from '@/lib/i18n/store';
import { meta, snippet } from '@/lib/meta';
import { catalogue, currentEvent, featured, findProject } from '@/lib/store/api';
import { projectPath, tabPath, type Tab } from '@/lib/store/config';
import { ProjectPage } from './project';
import { Rich } from './rich';
import { Shop } from './shop';

type LocaleParams = { params: Promise<{ locale: string }> };
type ProjectParams = { params: Promise<{ locale: string; id: string }> };

export function browseMetadata(tab: Tab) {
	return async ({ params }: LocaleParams): Promise<Metadata> => {
		const { locale } = await params;
		if (!isLocale(locale)) return {};
		const d = getStoreDict(locale);
		return meta({ title: tab === 'ports' ? `${d.tabs.ports} · ${d.meta.title}` : d.meta.title, description: d.meta.description, path: tabPath(tab), locale });
	};
}

export function browsePage(tab: Tab) {
	return async function Browse() {
		const [{ projects: all }, shelves, event] = await Promise.all([catalogue(), featured(tab), currentEvent(tab)]);
		return <Shop tab={tab} projects={all[tab]} counts={{ plugins: all.plugins.length, ports: all.ports.length }} shelves={shelves} event={event} />;
	};
}

export function projectMetadata(tab: Tab) {
	return async ({ params }: ProjectParams): Promise<Metadata> => {
		const { locale, id } = await params;
		const p = await findProject(tab, id);
		if (!isLocale(locale) || !p) return {};
		return meta({ title: p.name, description: snippet(p.listing.directory.summary), path: projectPath(tab, id), locale });
	};
}

export function projectPage(tab: Tab) {
	return async function Project({ params }: ProjectParams) {
		const { id } = await params;
		const p = await findProject(tab, id);
		if (!p) notFound();
		return <ProjectPage project={p} description={p.listing.description ? <Rich markdown={p.listing.description} /> : null} />;
	};
}
