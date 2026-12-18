'use client';

// The creators list and a creator's page (CAL-1930): the directory's publisher records beside the
// catalogue's projects.

import Link from 'next/link';
import { useState } from 'react';
import { fill } from '@/lib/i18n/store-en';
import type { Project } from '@/lib/store/catalogue';
import { STORE_BASE, STUDIO, type Tab } from '@/lib/store/config';
import { avatarOf, CREATORS, creatorPath, displayName, type Creator, type Publisher } from '@/lib/store/creators';
import type { Account } from '@/lib/store/listing';
import { count, number } from '@/lib/store/format';
import { hostOf } from '@/lib/store/safe';
import { Card } from './card';
import { useStore } from './context';
import { Icon } from './icons';
import { useSaved } from './prefs';

export function Avatar({ account }: { account: Account }) {
	const { hue, cells } = avatarOf(account);
	return (
		<svg className="avatar" aria-hidden="true" viewBox="0 0 7 7" shapeRendering="crispEdges" fill={`hsl(${hue},52%,44%)`}>
			<rect width="7" height="7" fill={`hsl(${hue},51%,93%)`} />
			{cells.map(([x, y]) => (
				<path key={`${x},${y}`} d={`M${x} ${y}h1v1h-1zM${6 - x} ${y}h1v1h-1z`} />
			))}
		</svg>
	);
}

function Out({ href, children }: { href: string; children: React.ReactNode }) {
	return (
		<a className="link" href={href} target="_blank" rel="noopener noreferrer nofollow">
			{children} &#8599;
		</a>
	);
}

export function CreatorList({ creators }: { creators: (Creator & { publisher: Publisher | null })[] }) {
	const { d, intl, href } = useStore();
	return (
		<div className="creators">
			<div className="project-nav">
				<Link className="back" href={href(STORE_BASE)}>
					<Icon name="back" /> {d.tabs.plugins}
				</Link>
			</div>
			<div className="creator-title">
				<h1>{d.creators.title}</h1>
				{creators.length > 0 && <Link className="btn" href={href(STUDIO)}>{d.studio.publishPlugin} <Icon name="arrow" /></Link>}
			</div>
			{!creators.length && (
				<div className="creator-entry">
					<h2>{d.creators.empty}</h2>
					<Link className="action" href={href(STUDIO)}>{d.studio.publishPlugin} <Icon name="arrow" /></Link>
				</div>
			)}
			{creators.length > 0 && <ul className="people">
				{creators.map((c) => (
					<li key={`${c.account.provider}/${c.account.account_id}`}>
						<Link href={href(creatorPath(c.account))}>
							<Avatar account={c.account} />
							<div>
								<h2>{displayName(d, c.publisher)}</h2>
								<small>
									{c.projects.length === 1 ? d.creators.project : fill(d.creators.projects, { n: c.projects.length })} &middot; {fill(d.page.downloads, { n: count(intl, c.downloads) })}
								</small>
							</div>
							<Icon name="arrow" size={20} />
						</Link>
					</li>
				))}
			</ul>}
		</div>
	);
}

type Kind = 'all' | Tab;

export function CreatorPage({ publisher, projects }: { publisher: Publisher; projects: Project[] }) {
	const { d, intl, href } = useStore();
	const [saved, toggleSaved] = useSaved();
	const [kind, setKind] = useState<Kind>('all');
	const { account, login, profile } = publisher;
	const name = displayName(d, publisher);
	const of: Record<Kind, Project[]> = { all: projects, plugins: projects.filter((p) => p.tab === 'plugins'), ports: projects.filter((p) => p.tab === 'ports') };
	const downloads = projects.reduce((n, p) => n + p.downloads, 0);
	const kinds: Kind[] = of.plugins.length && of.ports.length ? ['all', 'plugins', 'ports'] : [];
	return (
		<div className="creator">
			<div className="project-nav">
				<Link className="back" href={href(CREATORS)}>
					<Icon name="back" /> {d.creators.title}
				</Link>
			</div>
			<header className="creator-header">
				<Avatar account={account} />
				<div>
					<h1>{name}</h1>
					<div className="byline">
						{login && login !== name && <span>@{login}</span>}
						{profile.website && <Out href={profile.website}>{hostOf(profile.website) ?? d.creators.website}</Out>}
						{profile.discord && <Out href={profile.discord}>{d.creators.discord}</Out>}
						{profile.x && <Out href={`https://x.com/${profile.x}`}>{`${d.creators.x} @${profile.x}`}</Out>}
					</div>
					{profile.bio && <p>{profile.bio}</p>}
				</div>
				<div className="creator-stats">
					<strong title={number(intl, downloads)}>{count(intl, downloads)}</strong>
					<small>{d.creators.downloads}</small>
				</div>
			</header>
			{kinds.length > 0 && (
				<nav className="tabs" aria-label={name}>
					{kinds.map((k) => (
						<button key={k} type="button" aria-pressed={k === kind} onClick={() => setKind(k)}>
							{k === 'all' ? d.browse.all : d.tabs[k]} <small>{of[k].length}</small>
						</button>
					))}
				</nav>
			)}
			<div className="portfolio">
				{of[kind].map((p) => (
					<Card key={p.id} project={p} saved={saved.has(p.id)} onSave={() => toggleSaved(p.id)} />
				))}
			</div>
		</div>
	);
}
