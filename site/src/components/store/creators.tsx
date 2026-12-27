'use client';

// The creators list and a creator's page (CAL-1930): the directory's publisher records beside the
// catalogue's projects.

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { fill } from '@/lib/i18n/store-en';
import { ApiError, session, setVerified } from '@/lib/store/admin';
import type { Project } from '@/lib/store/catalogue';
import { STUDIO, type Tab } from '@/lib/store/config';
import { CREATORS, creatorPath, displayName, type Creator, type Publisher } from '@/lib/store/creators';
import { downloadCount } from '@/lib/store/format';
import { hostOf } from '@/lib/store/safe';
import { summarySources, translateSummaries } from '@/lib/store/translation';
import { Emblem } from './art';
import { Avatar } from './avatar';
import { Card } from './card';
import { useStore } from './context';
import { CreatorName } from './creator-name';
import { DetailLink } from './detail-link';
import { Icon } from './icons';
import { useSaved } from './prefs';
import { TranslationBar, useTranslated } from './translated';
import { Gate } from './workspace';

function Out({ href, children }: { href: string; children: React.ReactNode }) {
	return (
		<a className="link" href={href} target="_blank" rel="noopener noreferrer nofollow">
			{children}
		</a>
	);
}

export function CreatorList({ creators }: { creators: (Creator & { publisher: Publisher | null })[] }) {
	const { d, intl, href } = useStore();
	return (
		<div className="creators">
			<h1>{d.creators.title}</h1>{' '}
			{!creators.length && (
				<Gate as="h2" seed="calcite-creators" title={d.creators.empty}>
					<Link className="action" href={`${href(STUDIO)}/new`}>{d.studio.publishPlugin}</Link>
				</Gate>
			)}
			{creators.length > 0 && <ul className="people">
				{creators.map((c) => (
					<li key={`${c.account.provider}/${c.account.account_id}`}>
						<DetailLink href={href(creatorPath(c.account))}>
							<Avatar account={c.account} />
							<h2><CreatorName name={displayName(d, c.publisher)} verified={c.publisher?.verified} /></h2>{' '}
							<span className="works">
								{c.projects.slice(0, 5).map((p) => (
									<span key={p.id} title={p.name}><Emblem listing={p.listing} /></span>
								))}
							</span>
							<span className="tally">
								<span>{c.projects.length === 1 ? d.creators.project : fill(d.creators.projects, { n: c.projects.length })}</span>{' '}
								<span>{downloadCount(d, intl, c.downloads)}</span>
							</span>
						</DetailLink>{' '}
					</li>
				))}
			</ul>}
		</div>
	);
}

type Kind = 'all' | Tab;

export function CreatorPage({ publisher, projects: written }: { publisher: Publisher; projects: Project[] }) {
	const { d, intl, href } = useStore();
	const sources = summarySources(written);
	const projects = useTranslated(written, sources, translateSummaries);
	const [saved, toggleSaved] = useSaved();
	const [kind, setKind] = useState<Kind>('all');
	const { account, login, profile } = publisher;
	const name = displayName(d, publisher);
	const of: Record<Kind, Project[]> = { all: projects, plugins: projects.filter((p) => p.tab === 'plugins'), ports: projects.filter((p) => p.tab === 'ports') };
	const downloads = projects.reduce((n, p) => n + p.downloads, 0);
	const kinds: Kind[] = of.plugins.length && of.ports.length ? ['all', 'plugins', 'ports'] : [];
	const [verified, setShown] = useState(publisher.verified);
	const [adminToken, setAdminToken] = useState<string | null>(null);
	const [busy, setBusy] = useState(false);
	const [problem, setProblem] = useState<string | null>(null);

	// Only an admin sees the button, and the service checks again on every write.
	useEffect(() => {
		let live = true;
		session().then(
			(s) => live && setAdminToken(s?.admin ? s.form_token : null),
			() => {},
		);
		return () => {
			live = false;
		};
	}, []);

	async function toggle() {
		if (!adminToken || busy) return;
		setBusy(true);
		setProblem(null);
		try {
			const r = await setVerified(adminToken, account, !verified);
			setShown(r.verified);
		} catch (e) {
			setProblem(e instanceof ApiError ? e.message || d.admin.failed : d.admin.offline);
		} finally {
			setBusy(false);
		}
	}

	return (
		<div className="creator-profile">
			<div className="project-nav">
				<Link className="back" href={href(CREATORS)}>
					<Icon name="back" /> {d.creators.title}
				</Link>{' '}
				<TranslationBar sources={sources} />{' '}
			</div>
			<header className="creator-header">
				<Avatar account={account} />
				<div>
					<h1><CreatorName name={name} verified={verified} /></h1>{' '}
					<div className="byline">
						{login && login !== name && <span>@{login}</span>}{' '}
						{profile.website && <Out href={profile.website}>{hostOf(profile.website) ?? d.creators.website}</Out>}{' '}
						{profile.discord && <Out href={profile.discord}>{d.creators.discord}</Out>}{' '}
						{profile.x && <Out href={`https://x.com/${profile.x}`}>{`${d.creators.x} @${profile.x}`}</Out>}{' '}
						<span>{downloadCount(d, intl, downloads)}</span>{' '}
						{adminToken && (
							<button type="button" className="link" disabled={busy} onClick={toggle}>
								{verified ? d.creators.unverify : d.creators.verify}
							</button>
						)}
					</div>{' '}
					{profile.bio && <p>{profile.bio}</p>}{' '}
					{problem && <p role="status">{problem}</p>}
				</div>
			</header>{' '}
			{kinds.length > 0 && (
				<nav className="tabs" aria-label={name}>
					{kinds.map((k) => (
						<button key={k} type="button" aria-pressed={k === kind} onClick={() => setKind(k)}>
							{k === 'all' ? d.browse.all : d.tabs[k]}{' '}
						</button>
					))}
				</nav>
			)}
			{!projects.length && <p className="creator-no-projects">{d.creators.noProjects}</p>}
			{projects.length > 0 && <h2 className="sr-only">{d.browse.projects}</h2>}{' '}
			{projects.length > 0 && <div className="portfolio">
				{of[kind].map((p) => (
					<Card key={p.id} project={p} saved={saved.has(p.id)} onSave={() => toggleSaved(p.id)} />
				))}
			</div>}
		</div>
	);
}
