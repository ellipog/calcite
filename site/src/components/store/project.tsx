'use client';

// A plugin's or port's page: what it is and where its code lives, its pictures and description, what each
// release runs on, and on the side how to install it and how far to trust each build.

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react';
import { fill } from '@/lib/i18n/store-en';
import { bundleUrl, type Project, type ProjectRelease } from '@/lib/store/catalogue';
import { INSTALL_COMMAND, STORE_BASE, tabPath } from '@/lib/store/config';
import { creatorPath, displayName, type Publisher } from '@/lib/store/creators';
import { CAPABILITIES, listedCapabilities, loadedBadges, mcVersions, runsOn, type ClientMod, type Entry } from '@/lib/store/directory';
import { date, downloadCount, size } from '@/lib/store/format';
import type { Account } from '@/lib/store/listing';
import { hostOf, httpsUrl } from '@/lib/store/safe';
import { tagsOf } from '@/lib/store/search';
import { pageSources, translateProject, type ProjectText } from '@/lib/store/translation';
import { Emblem, Picture } from './art';
import { Avatar } from './avatar';
import { useStore } from './context';
import { PluginDiscussions } from './forum';
import { CreatorName } from './creator-name';
import { Gallery } from './gallery';
import { Icon } from './icons';
import { AllTags, SaveButton, Select, StatusText } from './parts';
import { TrailerButton } from './player';
import { browseUrl, useSaved } from './prefs';
import { RichBlocks } from './rich';
import { ReleaseHeading, useTranslated } from './translated';
import { arrivedFrom, countView } from '@/lib/store/visits';

/** An outside link from publisher text: https only, else just the text. */
function Out({ href, children }: { href: string | undefined; children: ReactNode }) {
	const url = httpsUrl(href);
	if (!url) return <>{children}</>;
	return (
		<a className="link" href={url} target="_blank" rel="noopener noreferrer nofollow">
			{children}
		</a>
	);
}

function useDependencies() {
	const { d, names } = useStore();
	return (deps: Record<string, string>) =>
		Object.entries(deps)
			.map(([id, v]) => `${names[id] ?? id} ${v}`)
			.join(', ') || d.page.none;
}

function Compatibility({ project, release }: { project: Project; release: ProjectRelease }) {
	const { d } = useStore();
	const dependencies = useDependencies();
	const { entry } = release;
	const port = entry.port;
	if (!port) {
		return (
			<table className="compat">
				<thead>
					<tr>
						<th scope="col">{d.page.minecraft} </th>
						<th scope="col">{d.page.calcite} </th>
						<th scope="col">{d.page.serverDependencies} </th>
					</tr>
				</thead>
				<tbody>
					{entry.compatibility.map((c, n) => (
						<tr key={`${n}/${c.mc_version}/${c.server.calcite_version}`}>
							<td>{c.mc_version} </td>
							<td>{c.server.calcite_version} </td>
							<td>{dependencies(c.server.dependencies)} </td>
						</tr>
					))}
				</tbody>
			</table>
		);
	}
	const client = (players: ClientMod, mc: string) => (
		<ul>
			<li>
				<Out href={port.project_page}>{players.mod}</Out> {players.mod_version}
			</li>{' '}
			<li>{fill(d.page.minecraftVersion, { v: mc })}</li>{' '}
			<li>
				{players.loader} {players.loader_version}
			</li>{' '}
			<li>{fill(d.page.dependencies, { list: dependencies(players.dependencies) })}</li>
		</ul>
	);
	return (
		<>
			{entry.compatibility.map(({ mc_version, protocol, server, players }, n) => (
				<div className="pair" key={`${n}/${mc_version}/${server.calcite_version}/${typeof players === 'string' ? players : `${players.loader}/${players.loader_version}`}`}>
					<section>
						<h3>{d.page.serverOwner}</h3>{' '}
						<ul>
							<li>
								{project.name} {release.version}
							</li>{' '}
							<li>{fill(d.page.calciteVersion, { v: server.calcite_version })}</li>{' '}
							<li>{fill(d.page.minecraftProtocol, { v: mc_version, p: protocol })}</li>{' '}
							<li>{fill(d.page.dependencies, { list: dependencies(server.dependencies) })}</li>
						</ul>
					</section>{' '}
					<section>
						<h3>{d.page.players}</h3>{' '}
						{players === 'no_client_install' ? <p>{d.page.noClientInstall}</p> : client(players, mc_version)}
					</section>{' '}
				</div>
			))}
		</>
	);
}

function Details({ entry }: { entry: Entry }) {
	const { d } = useStore();
	return (
		<dl>
			<dt>{d.page.pluginApi}</dt> <dd>{entry.api_version}</dd>{' '}
			<dt>{d.page.signature}</dt> <dd>{entry.signature.algorithm}</dd>{' '}
			<dt>{d.page.sha256}</dt>{' '}
			<dd>
				<code>{entry.approval.sha256}</code>
			</dd>
		</dl>
	);
}

function Command({ cmd, arg }: { cmd: string; arg: string }) {
	const { d } = useStore();
	const [state, setState] = useState<'copy' | 'copied' | 'copyFailed'>('copy');
	const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
	useEffect(() => () => clearTimeout(timer.current), []);
	return (
		<div className="command">
			<code>
				{cmd} <span>{arg}</span>
			</code>{' '}
			<button
				type="button"
				className="btn"
				aria-label={fill(d.page.copyNamed, { cmd })}
				onClick={async () => {
					try {
						await navigator.clipboard.writeText(`${cmd} ${arg}`);
						setState('copied');
					} catch {
						setState('copyFailed');
					}
					clearTimeout(timer.current);
					timer.current = setTimeout(() => setState('copy'), 1600);
				}}
			>
				{d.page[state]}
			</button>
		</div>
	);
}

function Install({ project, release, onVersion }: { project: Project; release: ProjectRelease; onVersion: (v: string) => void }) {
	const { d, href } = useStore();
	const download = bundleUrl(release);
	return (
		<section className="install">
			<div className="install-head">
				<h2>{d.page.install}</h2>{' '}
				<Select label={d.page.version} value={release.version} onChange={onVersion} options={project.releases.map((r) => [r.version, `v${r.version}`])} />
			</div>{' '}
			<h3>{d.page.console}</h3>{' '}
			<Command cmd={INSTALL_COMMAND.install} arg={`${project.id}@${release.version}`} />{' '}
			{download && (
				<a className="action" href={download} download>
					<Icon name="download" /> {d.page.downloadBundle}
				</a>
			)}{' '}
			<details>
				<summary>
					{d.page.updateAll} <Icon name="down" size={12} />
				</summary>
				<Command cmd={INSTALL_COMMAND.update} arg={INSTALL_COMMAND.updateArgs} />
			</details>{' '}
			<p>
				{d.page.older}{' '}
				<Link className="link" href={href('/docs/installing-plugins')}>
					{d.page.guide}
				</Link>
			</p>
		</section>
	);
}

/** What a server needs to run this release, and what the project is filed under. */
function Facts({ project, entry }: { project: Project; entry: Entry }) {
	const { d, intl } = useStore();
	const { listing } = project;
	const calcite = [...new Set(entry.compatibility.map((c) => c.server.calcite_version))];
	const targets = [...new Set(loadedBadges(entry).flatMap((b) => runsOn(entry, b)))];
	return (
		<dl className="project-facts">
			<dt>{d.page.minecraft}</dt> <dd>{mcVersions(entry).join(', ')}</dd>{' '}
			<dt>{d.page.calcite}</dt> <dd>{calcite.join(', ')}</dd>{' '}
			<dt>{d.browse.facets.target}</dt> <dd>{targets.map((t) => d.targets[t]).join(', ')}</dd>{' '}
			{listing.license && !entry.port && (
				<>
					<dt>{d.studio.fields.license}</dt> <dd>{listing.license}</dd>
				</>
			)}{' '}
			<dt>{d.page.size}</dt> <dd>{size(intl, d, entry.approval.size)}</dd>{' '}
			{tagsOf(project).length > 0 && (
				<>
					<dt>{d.browse.facets.tag}</dt>{' '}
					<dd>
						<AllTags project={project} />
					</dd>
				</>
			)}
		</dl>
	);
}

function Trust({ project, entry }: { project: Project; entry: Entry }) {
	const { d } = useStore();
	const builds = loadedBadges(entry);
	const [before, after] = d.page.trustNative.split('{id}');
	const [middle, end] = after.split('{setting}');
	return (
		<section>
			<h2>{d.page.trust}</h2>{' '}
			{builds.map((b) => (
				<div className="trust" key={b}>
					<h3>
						<Icon name="shield" size={20} />
						{d.badges[b]}
					</h3>{' '}
					<p>{d.page.means[b]}</p>{' '}
					{builds.length > 1 && <small>{runsOn(entry, b).map((t) => d.targets[t]).join(', ')}</small>}{' '}
				</div>
			))}
			{entry.provenance_badge === 'Verified CI Build' && (
				<div className="trust">
					<h3>
						<Icon name="shield" size={20} />
						{d.badges['Verified CI Build']}
					</h3>{' '}
					<p>{d.page.means['Verified CI Build']}</p>
				</div>
			)}{' '}
			{builds.some((b) => b !== 'WASM Sandboxed') && (
				<p className="native">
					{before}
					<code>{project.id}</code>
					{middle}
					<code>trusted-plugins</code>
					{end}
				</p>
			)}
		</section>
	);
}

function Capabilities({ entry }: { entry: Entry }) {
	const always = ['ore_settings', 'pause_hold', 'recovery_read', 'recovery_history', 'recovery_write', 'recovery_compensate'];
	const { d } = useStore();
	const listed = listedCapabilities(entry);
	if (!listed.length) return null;
	const notes = { asked: null, trusted: d.page.grant, owner: d.page.ownerGrant };
	return (
		<section>
			<h2>{d.page.capabilities}</h2>{' '}
			<ul className="capabilities">
				{listed.map((c) => {
					const note = always.includes(c) ? d.page.alwaysGrant : notes[CAPABILITIES[c]];
					return (
						<li key={c}>
							{d.capabilities[c] ?? <code>{c}</code>}
							{note && <small> {note}</small>}{' '}
						</li>
					);
				})}
			</ul>
		</section>
	);
}

export function ProjectPage({ project: written, publisher, coCreators = [], description }: {
	project: ProjectText;
	publisher: Publisher | null;
	coCreators?: Publisher[];
	description: ReactNode;
}) {
	const { d, forum, forumMode, locale, intl, href } = useStore();
	const { all, notes } = pageSources(written, locale);
	const [project, translation, progress] = useTranslated(written, all, translateProject);
	const router = useRouter();
	const [saved, toggleSaved] = useSaved();
	const [version, setVersion] = useState(project.releases[0].version);
	const viewed = useRef<string | null>(null);
	useEffect(() => {
		if (viewed.current === project.id) return;
		viewed.current = project.id;
		countView(project.id, arrivedFrom());
	}, [project.id]);
	const release = project.releases.find((r) => r.version === version) ?? project.releases[0];
	const { listing } = project;
	const { directory } = listing;
	const creatorLink = (account: Account, profile: Publisher | null) => (
		<Link className="creator" href={href(creatorPath(account))}>
			<Avatar account={account} /> <span><CreatorName name={displayName(d, profile)} verified={profile?.verified} /></span>
		</Link>
	);
	const publisherLink = creatorLink(listing.publisher, publisher);
	const port = release.entry.port;
	const host = hostOf(port?.project_page);
	const credit = (mod: ReactNode, authors: string) => d.page.originalBy.split(/(\{\w+\})/).map((s, i) => <Fragment key={i}>{s === '{name}' ? mod : s === '{authors}' ? authors : s}</Fragment>);
	const trailer = listing.video && <TrailerButton name={project.name} src={listing.video.url} poster={listing.gallery[0]?.url} label={d.page.play} />;
	return (
		<article className="project">
			<div className="project-nav">
				<Link
					className="back"
					href={href(STORE_BASE)}
					onClick={(e) => {
						const url = browseUrl(href(STORE_BASE));
						if (!url || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
						e.preventDefault();
						router.push(url);
					}}
				>
					<Icon name="back" /> {d.tabs.plugins}
				</Link>{' '}
				{translation}{' '}
				<SaveButton project={project} saved={saved.has(project.id)} onToggle={() => toggleSaved(project.id)} text />
			</div>{' '}
			<header className="identity">
				<Emblem listing={listing} priority />
				<div>
					<h1 className={project.name.length > 32 ? 'long-name' : undefined}>{project.name}</h1>{' '}
					<p>{directory.summary}</p>
				</div>{' '}
				<div className="byline">
					{coCreators.length ? <span className="publisher">{publisherLink} ({d.credits.publisher})</span> : publisherLink}{' '}
					{coCreators.map((c) => <Fragment key={creatorPath(c.account)}>{creatorLink(c.account, c)}{' '}</Fragment>)}
					<span>{downloadCount(d, intl, project.downloads)}</span>{' '}
					{forumMode !== 'off' && <a className="link" href="#discussions">{forum.discussions}</a>}{' '}
					{port && (
						<>
							<Link className="port-tag" href={href(tabPath('ports'))}>
								{d.port.tag}
							</Link>{' '}
							<strong>
								<StatusText project={project} />
							</strong>{' '}
							<span>{credit(host ? <Out href={port.project_page}>{port.upstream}</Out> : port.upstream, port.authors.join(', '))}</span>
						</>
					)}{' '}
					{httpsUrl(directory.source) && <Out href={directory.source}>{d.page.source}</Out>}{' '}
					{httpsUrl(directory.homepage) && <Out href={directory.homepage}>{d.page.homepage}</Out>}{' '}
					{httpsUrl(directory.issues) && <Out href={directory.issues}>{d.page.issues}</Out>}{' '}
					{httpsUrl(listing.trailer) && <Out href={listing.trailer}>{d.page.trailer}</Out>}
				</div>
			</header>{' '}
			<div className="columns">
				<div className="about">
					<div className="intro">
						{listing.gallery.length ? (
							<Gallery project={project}>{trailer}</Gallery>
						) : (
							<div className="shots">
								{trailer}
								<Picture listing={listing} large />
							</div>
						)}
						{project.blocks ? <RichBlocks list={project.blocks} /> : description}
					</div>{' '}
					{!!listing.commands?.length && (
						<section>
							<h2>{d.page.commands}</h2>{' '}
							<ul className="cmds">
								{listing.commands.map((c) => (
									<li key={c}>
										<code>{c}</code>{' '}
									</li>
								))}
							</ul>
						</section>
					)}{' '}
					<section>
						<h2>
							{port ? d.page.requirements : d.page.compatibility} <small>v{release.version}</small>
						</h2>{' '}
						<Compatibility project={project} release={release} />
					</section>{' '}
					{port && (
						<section>
							<h2>{d.page.original}</h2>{' '}
							{host ? <Out href={port.project_page}>{fill(d.page.onHost, { name: port.upstream, host })}</Out> : port.upstream}{' '}
							<dl>
								<dt>{d.page.authors}</dt> <dd>{port.authors.join(', ')}</dd>{' '}
								<dt>{d.page.maintainers}</dt> <dd>{port.maintainers.join(', ')}</dd>{' '}
								<dt>{d.page.license}</dt> <dd>{port.license_or_permission}</dd>
							</dl>
						</section>
					)}{' '}
					<section>
						<ReleaseHeading notes={notes} progress={progress} />{' '}
						{project.releases.map((r) => (
							<button type="button" key={r.version} className="version" aria-pressed={r === release} onClick={() => setVersion(r.version)}>
								<b>{r.version}</b>{' '}
								<span>{r.notes || mcVersions(r.entry).map((v) => fill(d.page.minecraftVersion, { v })).join(', ')}</span>{' '}
								{r.published && <time dateTime={r.published}>{date(intl, r.published)}</time>}{' '}
							</button>
						))}
						<details className="signature">
							<summary>
								{d.page.releaseDetails} <Icon name="down" size={12} />
							</summary>
							<Details entry={release.entry} />
						</details>
					</section>{' '}
					{forumMode !== 'off' && <PluginDiscussions key={project.id} plugin={project.id} versions={project.releases.map((r) => r.version)} selected={release.version} />}
				</div>{' '}
				<div className="technical">
					<Install project={project} release={release} onVersion={setVersion} />{' '}
					<Facts project={project} entry={release.entry} />{' '}
					<Trust project={project} entry={release.entry} />{' '}
					<Capabilities entry={release.entry} />
				</div>
			</div>
		</article>
	);
}
