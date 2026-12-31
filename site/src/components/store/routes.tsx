// What the store's routes share: their metadata, and the browse and project pages built from the
// directory's listings. The routes themselves are thin, internal-only files under app/[locale]/plugins.

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { isLocale, type Locale } from '@/lib/i18n/config';
import { fill } from '@/lib/i18n/store-en';
import { getStoreDict } from '@/lib/i18n/store';
import { meta, snippet } from '@/lib/meta';
import { catalogue, currentEvent, featured, findCoCreators, findProject, findPublisher, liveDirectory } from '@/lib/store/api';
import { projectPath, tabPath, type Tab } from '@/lib/store/config';
import { CREATORS, creatorPath, creatorsOf, displayName, isAccount, sameAccount } from '@/lib/store/creators';
import { StoreCatalogueData } from './context';
import { CreatorList, CreatorPage } from './creators';
import { ProjectPage } from './project';
import { Rich, richBlocks } from './rich';
import { Shop } from './shop';

type LocaleParams = { params: Promise<{ locale: string }> };
type ProjectParams = { params: Promise<{ locale: string; id: string }> };
type CreatorParams = { params: Promise<{ locale: string; provider: string; account: string }> };

export function browseMetadata(tab: Tab) {
	return async ({ params }: LocaleParams): Promise<Metadata> => {
		const { locale } = await params;
		if (!isLocale(locale)) return {};
		const d = getStoreDict(locale);
		return meta({ title: tab === 'ports' ? `${d.tabs.ports} · ${d.meta.title}` : d.meta.title, description: tab === 'ports' ? d.meta.ports : d.meta.description, path: tabPath(tab), locale });
	};
}

export function browsePage(tab: Tab) {
	return async function Browse({ params }: LocaleParams) {
		const { locale } = await params;
		if (!isLocale(locale)) notFound();
		await connection();
		const [{ projects, asOf }, shelves, event] = await Promise.all([catalogue(undefined, locale), featured(), currentEvent()]);
		return (
			<StoreCatalogueData asOf={asOf}>
				<Shop tab={tab} projects={projects} shelves={shelves} event={event} />
			</StoreCatalogueData>
		);
	};
}

export async function projectMetadata({ params }: ProjectParams): Promise<Metadata> {
	const { locale, id } = await params;
	if (!isLocale(locale)) return {};
	const p = await findProject(id, undefined, locale);
	if (!p) return {};
	return meta({ title: p.name, description: snippet(p.listing.directory.summary), path: projectPath(id), locale });
}

export async function projectPage({ params }: ProjectParams) {
	const { locale, id } = await params;
	if (!isLocale(locale)) notFound();
	const p = await findProject(id, undefined, locale);
	if (!p) notFound();
	const [publisher, coCreators, { projects }] = await Promise.all([
		findPublisher(p.listing.publisher).catch(() => null),
		findCoCreators(p),
		catalogue(undefined, locale),
	]);
	const names = Object.fromEntries(projects.map(({ id, name }) => [id, name]));
	const { description, from } = p.listing;
	const project = description && from?.description ? { ...p, blocks: richBlocks(description) } : p;
	return (
		<StoreCatalogueData names={names}>
			<ProjectPage project={project} publisher={publisher} coCreators={coCreators} description={description && !from?.description ? <Rich markdown={description} /> : null} />
		</StoreCatalogueData>
	);
}

const allCreators = async (locale: Locale) => {
	const { projects, asOf } = await catalogue(undefined, locale);
	return { asOf, creators: creatorsOf(projects) };
};

export async function creatorsMetadata({ params }: LocaleParams): Promise<Metadata> {
	const { locale } = await params;
	if (!isLocale(locale)) return {};
	const d = getStoreDict(locale);
	return meta({ title: `${d.creators.title} · ${d.meta.title}`, description: d.meta.description, path: CREATORS, locale });
}

export async function creatorsPage({ params }: LocaleParams) {
	const { locale } = await params;
	if (!isLocale(locale)) notFound();
	await connection();
	const { creators } = await allCreators(locale);
	const publishers = await Promise.all(creators.map((c) => findPublisher(c.account).catch(() => null)));
	return <CreatorList creators={creators.map((c, i) => ({ ...c, publisher: publishers[i] }))} />;
}

export async function creatorOf(provider: string, account: string, locale: Locale) {
	if (!isAccount(provider, account)) return null;
	const a = { provider, account_id: account };
	const { asOf, creators } = await allCreators(locale);
	const projects = creators.find((c) => sameAccount(c.account, a))?.projects ?? [];
	// Warm the cache even on a direct visit, but only for accounts that publish a listed plugin.
	// A live 404 (null) hides the profile. Only a failed request (undefined) allows a fallback.
	const [live, cached] = await Promise.all([
		findPublisher(a, liveDirectory()).catch(() => undefined),
		projects.length ? findPublisher(a).catch(() => null) : null,
	]);
	const publisher = live === undefined ? cached : live;
	return publisher && { asOf, publisher, projects };
}

export async function creatorMetadata({ params }: CreatorParams): Promise<Metadata> {
	const { locale, provider, account } = await params;
	if (!isLocale(locale)) return {};
	const found = await creatorOf(provider, account, locale);
	if (!found) return {};
	const d = getStoreDict(locale);
	const { publisher } = found;
	return meta({ title: displayName(d, publisher), description: snippet(publisher.profile.bio) || (publisher.profile.name || publisher.login ? fill(d.byline, { name: displayName(d, publisher) }) : d.meta.description), path: creatorPath(publisher.account), locale });
}

export async function creatorPage({ params }: CreatorParams) {
	const { locale, provider, account } = await params;
	if (!isLocale(locale)) notFound();
	const found = await creatorOf(provider, account, locale);
	if (!found) notFound();
	return (
		<StoreCatalogueData asOf={found.asOf}>
			<CreatorPage publisher={found.publisher} projects={found.projects} />
		</StoreCatalogueData>
	);
}
