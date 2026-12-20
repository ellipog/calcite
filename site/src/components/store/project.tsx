'use client';

// A plugin's or port's page: what it is and where its code lives, its pictures and description, what each
// release runs on, and on the side how to install it and how far to trust each build.

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { fill } from '@/lib/i18n/store-en';
import { bundleUrl, type Project, type ProjectRelease } from '@/lib/store/catalogue';
import { INSTALL_COMMAND, tabPath } from '@/lib/store/config';
import { creatorPath, displayName, type Publisher } from '@/lib/store/creators';
import { listedCapabilities, loadedBadges, mcVersions, runsOn, type Capability, type ClientMod, type Entry } from '@/lib/store/directory';
import { count, date, size } from '@/lib/store/format';
import { hostOf, httpsUrl } from '@/lib/store/safe';
import { Banner, Emblem } from './art';
import { useStore } from './context';
import { Gallery } from './gallery';
import { Icon } from './icons';
import { AllTags, SaveButton, Select, StatusText } from './parts';
import { TrailerButton } from './player';
import { browseUrl, useSaved } from './prefs';
import { arrivedFrom, countView } from '@/lib/store/visits';

// Capabilities a WASM build gets only when the server owner grants them.
const GRANTED: ReadonlySet<Capability> = new Set(['registries', 'providers', 'dynamic_worlds', 'console', 'net_http', 'sockets', 'raw_packets', 'auth', 'modded_clients']);
const OWNER_GRANTED: ReadonlySet<Capability> = new Set(['session_op', 'management_rpc']);

/** An outside link from publisher text: https only, else just the text. */
function Out({ href, children }: { href: string | undefined; children: ReactNode }) {
	const url = httpsUrl(href);
	if (!url) return <>{children}</>;
	return (
		<a className="link" href={url} target="_blank" rel="noopener noreferrer nofollow">
			{children} &#8599;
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
			<div className="compat">
				<b>{d.page.minecraft}</b>
				<b>{d.page.calcite}</b>
				<b>{d.page.serverDependencies}</b>
				{entry.compatibility.map((c, n) => (
					<Row key={`${n}/${c.mc_version}/${c.server.calcite_version}`} cells={[c.mc_version, c.server.calcite_version, dependencies(c.server.dependencies)]} />
				))}
			</div>
		);
	}
	const client = (players: ClientMod, mc: string) => (
		<ul>
			<li>
				<Out href={port.project_page}>{players.mod}</Out> {players.mod_version}
			</li>
			<li>{fill(d.page.minecraftVersion, { v: mc })}</li>
			<li>
				{players.loader} {players.loader_version}
			</li>
			<li>{fill(d.page.dependencies, { list: dependencies(players.dependencies) })}</li>
		</ul>
	);
	return (
		<>
			{entry.compatibility.map(({ mc_version, protocol, server, players }, n) => (
				<div className="pair" key={`${n}/${mc_version}/${server.calcite_version}/${typeof players === 'string' ? players : `${players.loader}/${players.loader_version}`}`}>
					<section>
						<h3>{d.page.serverOwner}</h3>
						<ul>
							<li>
								{project.name} {release.version}
							</li>
							<li>{fill(d.page.calciteVersion, { v: server.calcite_version })}</li>
							<li>{fill(d.page.minecraftProtocol, { v: mc_version, p: protocol })}</li>
							<li>{fill(d.page.dependencies, { list: dependencies(server.dependencies) })}</li>
						</ul>
					</section>
					<section>
						<h3>{d.page.players}</h3>
						{players === 'no_client_install' ? <p>{d.page.noClientInstall}</p> : client(players, mc_version)}
					</section>
				</div>
			))}
		</>
	);
}

function Row({ cells }: { cells: string[] }) {
	return (
		<>
			{cells.map((c, i) => (
				<span key={i}>{c}</span>
			))}
		</>
	);
}

function Details({ entry }: { entry: Entry }) {
	const { d, intl } = useStore();
	return (
		<dl>
			<dt>{d.page.pluginApi}</dt>
			<dd>{entry.api_version}</dd>
			<dt>{d.page.size}</dt>
			<dd>{size(intl, d, entry.approval.size)}</dd>
			<dt>{d.page.signature}</dt>
			<dd>{entry.signature.algorithm}</dd>
			<dt>{d.page.sha256}</dt>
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
			</code>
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
	const { d } = useStore();
	const download = bundleUrl(release);
	return (
		<section className="install">
			<div className="release">
				<h2>{d.page.console}</h2>
				<Select label={d.page.version} value={release.version} onChange={onVersion} options={project.releases.map((r) => [r.version, `v${r.version}`])} />
			</div>
			<h3>{d.page.install}</h3>
			<Command cmd={INSTALL_COMMAND.install} arg={`${project.id}@${release.version}`} />
			{download && <a className="btn bundle-download" href={download} download><Icon name="download" /> {d.page.downloadBundle}</a>}
			<details className="update-all">
				<summary>
					{d.page.updateAll} <Icon name="down" size={14} />
				</summary>
				<Command cmd={INSTALL_COMMAND.update} arg={INSTALL_COMMAND.updateArgs} />
			</details>
			<p className="note">{d.page.preview}</p>
		</section>
	);
}

function Trust({ project, entry }: { project: Project; entry: Entry }) {
	const { d } = useStore();
	const builds = loadedBadges(entry);
	const [before, after] = d.page.trustNative.split('{id}');
	const [middle, end] = after.split('{setting}');
	return (
		<>
			<section>
				<h2>{d.page.trust}</h2>
				{builds.map((b) => (
					<div className="trust" key={b}>
						<h3>
							<Icon name="shield" size={18} />
							{d.badges[b]}
						</h3>
						<p>{d.page.means[b]}</p>
						<small>
							{runsOn(entry, b)
								.map((t) => d.targets[t])
								.join(' · ')}
						</small>
					</div>
				))}
				{builds.some((b) => b !== 'WASM Sandboxed') && (
					<p>
						{before}
						<code>{project.id}</code>
						{middle}
						<code>trusted-plugins</code>
						{end}
					</p>
				)}
				{entry.provenance_badge === 'Verified CI Build' && (
					<div className="trust">
						<h3>
							<Icon name="shield" size={18} />
							{d.badges['Verified CI Build']}
						</h3>
						<p>{d.page.means['Verified CI Build']}</p>
					</div>
				)}
			</section>
			<section>
				<h2>{d.page.capabilities}</h2>
				<ul>
					{listedCapabilities(entry).map((c) => (
						<li key={c}>
							{d.capabilities[c]}
							{OWNER_GRANTED.has(c) ? ` ${d.page.ownerGrant}` : GRANTED.has(c) ? ` ${d.page.grant}` : ''}
						</li>
					))}
				</ul>
			</section>
		</>
	);
}

export function ProjectPage({ project, publisher, description }: { project: Project; publisher: Publisher | null; description: ReactNode }) {
	const { d, intl, href } = useStore();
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
	const port = release.entry.port;
	const host = hostOf(port?.project_page);
	const trailer = listing.video && <TrailerButton name={project.name} src={listing.video.url} poster={listing.gallery[0]?.url} label={d.page.play} />;
	return (
		<article>
			<div className="project-nav">
				<Link
					className="back"
					href={href(tabPath(project.tab))}
					onClick={(e) => {
						const url = browseUrl(href(tabPath(project.tab)));
						if (!url || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
						e.preventDefault();
						router.push(url);
					}}
				>
					<Icon name="back" /> {d.tabs[project.tab]}
				</Link>
				<SaveButton project={project} saved={saved.has(project.id)} onToggle={() => toggleSaved(project.id)} text />
			</div>
			<div className="identity">
				<Emblem listing={listing} priority />
				<div>
					<h1 className={project.name.length > 32 ? 'long-name' : undefined}>{project.name}</h1>
					<div className="byline">
						<Link className="link" href={href(creatorPath(listing.publisher))}>
							{displayName(d, publisher)}
						</Link>
						{httpsUrl(directory.source) && <Out href={directory.source}>{d.page.source}</Out>}
						{httpsUrl(directory.homepage) && <Out href={directory.homepage}>{d.page.homepage}</Out>}
						{httpsUrl(directory.issues) && <Out href={directory.issues}>{d.page.issues}</Out>}
						{httpsUrl(listing.trailer) && <Out href={listing.trailer}>{d.page.trailer}</Out>}
						{port ? (
							<strong>
								<StatusText project={project} />
							</strong>
						) : (
							listing.license && <span>{listing.license}</span>
						)}
						<span>{fill(d.page.downloads, { n: count(intl, project.downloads) })}</span>
					</div>
				</div>
				{!listing.gallery.length && trailer}
				<div className="project-summary">
					<p>{directory.summary}</p>
					<AllTags project={project} />
				</div>
			</div>
			<div className="columns">
				<div className="about">
					<div className="intro">
						{!listing.gallery.length && <Banner listing={listing} />}
						<Gallery project={project}>{trailer}</Gallery>
						{description}
					</div>
					<section className="compatibility">
						<h2>
							{port ? d.page.requirements : d.page.compatibility} <small>v{release.version}</small>
						</h2>
						<Compatibility project={project} release={release} />
					</section>
					{port && (
						<section>
							<h2>{d.page.original}</h2>
							{host ? <Out href={port.project_page}>{fill(d.page.onHost, { name: port.upstream, host })}</Out> : port.upstream}
							<dl>
								<dt>{d.page.authors}</dt>
								<dd>{port.authors.join(', ')}</dd>
								<dt>{d.page.maintainers}</dt>
								<dd>{port.maintainers.join(', ')}</dd>
								<dt>{d.page.license}</dt>
								<dd>{port.license_or_permission}</dd>
							</dl>
						</section>
					)}
					{!!listing.commands?.length && (
						<section>
							<h2>{d.page.commands}</h2>
							{listing.commands.map((c) => (
								<code className="cmd" key={c}>
									{c}
								</code>
							))}
						</section>
					)}
					<section>
						<h2>{d.page.releases}</h2>
						{project.releases.map((r) => (
							<button type="button" key={r.version} className="version" aria-pressed={r === release} onClick={() => setVersion(r.version)}>
								<b>{r.version}</b>
								<span>{r.notes || mcVersions(r.entry).map((v) => fill(d.page.minecraftVersion, { v })).join(', ')}</span>
								{r.published && <time dateTime={r.published}>{date(intl, r.published)}</time>}
							</button>
						))}
						<details className="signature">
							<summary>
								{d.page.releaseDetails} <Icon name="down" />
							</summary>
							<Details entry={release.entry} />
						</details>
					</section>
				</div>
				<div className="technical">
					<Install project={project} release={release} onVersion={setVersion} />
					<Trust project={project} entry={release.entry} />
				</div>
			</div>
		</article>
	);
}
