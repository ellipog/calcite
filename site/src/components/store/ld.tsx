// The Store pages' JSON-LD, rendered beside each page from the same directory reads.

import { isLocale, type Locale } from '@/lib/i18n/config';
import { getStoreDict } from '@/lib/i18n/store';
import { JsonLd, trail } from '@/lib/ld';
import { catalogue, findProject, findPublisher } from '@/lib/store/api';
import { projectPath, STORE_BASE, tabPath, type Tab } from '@/lib/store/config';
import { CREATORS, creatorPath, creatorsOf } from '@/lib/store/creators';
import { collectionLd, creatorLd, projectLd } from '@/lib/store/ld';
import { creatorOf } from './routes';

const storeTrail = (locale: Locale, tab: Tab) => {
	const d = getStoreDict(locale);
	return tab === 'ports' ? [[d.meta.title, STORE_BASE] as [string, string], [d.tabs.ports, tabPath('ports')] as [string, string]] : [[d.meta.title, STORE_BASE] as [string, string]];
};

export async function BrowseLd({ tab, params }: { tab: Tab; params: Promise<{ locale: string }> }) {
	const { locale } = await params;
	if (!isLocale(locale)) return null;
	const d = getStoreDict(locale);
	const { projects } = await catalogue(undefined, locale).catch(() => ({ projects: { plugins: [], ports: [] } }));
	const name = tab === 'ports' ? `${d.tabs.ports} · ${d.meta.title}` : d.meta.title;
	const items = projects[tab].map((p): [string, string] => [p.name, projectPath(tab, p.id)]);
	return <JsonLd things={[collectionLd(locale, name, tabPath(tab), items), trail(storeTrail(locale, tab), locale)]} />;
}

export async function ProjectLd({ tab, params }: { tab: Tab; params: Promise<{ locale: string; id: string }> }) {
	const { locale, id } = await params;
	if (!isLocale(locale)) return null;
	const p = await findProject(tab, id, undefined, locale).catch(() => undefined);
	if (!p) return null;
	const d = getStoreDict(locale);
	const publisher = await findPublisher(p.listing.publisher).catch(() => null);
	return <JsonLd things={[projectLd(d, locale, p, publisher), trail([...storeTrail(locale, tab), [p.name, projectPath(tab, id)]], locale)]} />;
}

export async function CreatorsLd({ params }: { params: Promise<{ locale: string }> }) {
	const { locale } = await params;
	if (!isLocale(locale)) return null;
	const d = getStoreDict(locale);
	const { projects } = await catalogue(undefined, locale).catch(() => ({ projects: { plugins: [], ports: [] } }));
	const creators = creatorsOf([...projects.plugins, ...projects.ports]);
	const names = await Promise.all(creators.map((c) => findPublisher(c.account).then((p) => p?.profile.name || p?.login || undefined, () => undefined)));
	const items = creators.map((c, i): [string | undefined, string] => [names[i], creatorPath(c.account)]);
	return (
		<JsonLd
			things={[
				collectionLd(locale, `${d.creators.title} · ${d.meta.title}`, CREATORS, items),
				trail(
					[
						[d.meta.title, STORE_BASE],
						[d.creators.title, CREATORS],
					],
					locale,
				),
			]}
		/>
	);
}

export async function CreatorLd({ params }: { params: Promise<{ locale: string; provider: string; account: string }> }) {
	const { locale, provider, account } = await params;
	if (!isLocale(locale)) return null;
	const found = await creatorOf(provider, account, locale).catch(() => null);
	if (!found) return null;
	const d = getStoreDict(locale);
	const ld = creatorLd(d, locale, found.publisher, found.projects);
	return (
		<JsonLd
			things={[
				ld,
				trail(
					[
						[d.meta.title, STORE_BASE],
						[d.creators.title, CREATORS],
						[ld.name as string, creatorPath(found.publisher.account)],
					],
					locale,
				),
			]}
		/>
	);
}
