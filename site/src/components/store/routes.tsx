// What the store's routes share: their metadata, and the browse and project pages built from the
// catalogue. The routes themselves are thin, internal-only files under app/[locale]/store.

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { isLocale } from '@/lib/i18n/config';
import { getStoreDict } from '@/lib/i18n/store';
import { meta, snippet } from '@/lib/meta';
import { catalogue, findProject } from '@/lib/store/catalogue';
import { projectPath, tabPath, type Tab } from '@/lib/store/config';
import { shelves } from '@/lib/store/listing';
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
	return function Browse() {
		const all = catalogue();
		return <Shop tab={tab} projects={all[tab]} counts={{ plugins: all.plugins.length, ports: all.ports.length }} shelves={shelves(tab)} />;
	};
}

export function projectParams(tab: Tab) {
	return () => catalogue()[tab].map((p) => ({ id: p.id }));
}

export function projectMetadata(tab: Tab) {
	return async ({ params }: ProjectParams): Promise<Metadata> => {
		const { locale, id } = await params;
		const p = findProject(tab, id);
		if (!isLocale(locale) || !p) return {};
		return meta({ title: p.name, description: snippet(p.listing.directory.summary), path: projectPath(tab, id), locale });
	};
}

export function projectPage(tab: Tab) {
	return async function Project({ params }: ProjectParams) {
		const { id } = await params;
		const p = findProject(tab, id);
		if (!p) notFound();
		return <ProjectPage project={p} description={<Rich markdown={p.listing.description} />} />;
	};
}
