import type { Metadata } from 'next';
import Link from 'next/link';
import { Downloads } from '@/components/site/downloads';
import { Band, PageHead, SectionHead } from '@/components/site/parts';
import { Setup } from '@/components/site/setup/setup';
import { Callout } from '@/components/ui/feedback';
import { DATA } from '@/lib/data';
import { TARGET_LIST, type Nightly, type TargetId } from '@/lib/downloads';
import { JsonLd, trail } from '@/lib/ld';
import { meta } from '@/lib/meta';
import { PAGES } from '@/lib/pages';
import { SITE } from '@/lib/site';

export const metadata: Metadata = meta(PAGES.download);

// What the nightly workflow (.github/workflows/nightly.yml) writes beside the archives: the commit
// built, when, with which Calx, the glibc the Linux builds need, and each archive's size and
// checksum. Read again at most once an hour. The archives' addresses never change, so the buttons
// give the newest build whatever this says, and without it.
export const revalidate = 3600;

async function nightly(): Promise<Nightly | null> {
	try {
		const r = await fetch(`${SITE.nightly}nightly.json`, { next: { revalidate: 3600 }, signal: AbortSignal.timeout(5000) });
		if (!r.ok) return null;
		return (await r.json()) as Nightly;
	} catch {
		return null;
	}
}

const day = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

export default async function Download() {
	const n = await nightly();
	const sizes: Partial<Record<TargetId, number>> = {};
	const available: TargetId[] | undefined = n ? [] : undefined;
	for (const t of TARGET_LIST) {
		const a = n?.assets.find((x) => x.name === t.file);
		if (a) {
			sizes[t.id] = a.size;
			available?.push(t.id);
		}
	}
	return (
		<>
			<JsonLd things={[trail([[PAGES.download.title, PAGES.download.path]])]} />
			<PageHead
				title="Download"
				lead={
					<p>
						There&apos;s no release of Calcite yet. Each night the newest commit whose tests passed is built for Windows, Linux and macOS, and those builds are here. To build it yourself instead, <Link href="/docs/start" className="link">Getting started</Link> says how.
					</p>
				}
			>
				<div className="mt-10 max-w-[72ch]">
					<Callout title="Development builds" strong>
						A nightly has passed Calcite&apos;s tests and nothing more. Back up a world before you open it with one. <Link href="/docs#what-works-today" className="link">What works today</Link> says what Calcite does so far.
					</Callout>
				</div>
			</PageHead>

			<section className="wrap mt-8">
				<Downloads nightly={n} />
				<p className="mt-6 max-w-[72ch] text-[15px] leading-normal">
					{n ? (
						<>
							Built from{' '}
							<a href={`${SITE.github}/commit/${n.commit}`} className="link font-mono text-sm">
								{n.commit.slice(0, 7)}
							</a>
							, committed on {day(n.committed)}, with Calx at{' '}
							<a href={`https://github.com/ellipog/calx/commit/${n.calx}`} className="link font-mono text-sm">
								{n.calx.slice(0, 7)}
							</a>
							.{' '}
						</>
					) : null}
					Every build&apos;s notes and checksums are on{' '}
					<a href={SITE.nightlyRelease} className="link">
						the release on GitHub
					</a>
					. Or{' '}
					<a href="#setup" className="link">
						set it up first
					</a>
					, and the download comes with its settings in it.
				</p>
			</section>

			<Band id="setup">
				<SectionHead
					split
					title="Set it up first"
					lead={
						<p>
							Pick how the server should run, and the download comes ready: server.properties, the whitelist and ops, Calcite&apos;s own settings and the icon, in the folder it unpacks to. It&apos;s all put together in your browser, so nothing you set is sent anywhere, except the names you look up, which go to Mojang.
						</p>
					}
				/>
				<Setup defaults={DATA.calciteProperties} sizes={sizes} available={available} />
			</Band>

			<Band>
				<SectionHead
					split
					title="The first start"
					lead={<p>Calcite keeps its files in the folder it&apos;s started in, as vanilla does, and the archive unpacks to a folder of its own, so it can start right there.</p>}
				/>
				<div className="grid grid-cols-1 gap-5 md:grid-cols-3">
					{[
						['Settings', 'It writes server.properties with every setting vanilla has, at its default, and eula.txt, and stops, as vanilla does. Set eula=true in eula.txt to agree to Minecraft’s EULA, and start it again. Then it writes calcite.properties with its own settings.'],
						["Vanilla's data", "It reads vanilla's data from Minecraft's client jar: the game's copy if a launcher has installed it, or else just the part of the jar that holds it, downloaded from Mojang and checked against its pinned hash."],
						['Players', 'The whitelist is on, as vanilla’s is by default. List the players in the setup above, or turn it off with white-list=false, or list each player in whitelist.json, then restart it.'],
					].map(([title, text]) => (
						<div key={title} className="grid content-start gap-2 rule p-5">
							<h3 className="font-display text-lg leading-tight font-bold">{title}</h3>
							<p className="text-[15px] leading-normal">{text}</p>
						</div>
					))}
				</div>
			</Band>

			<Band>
				<SectionHead
					split
					title="License"
					lead={
						<p>
							Calcite is open source under the MIT License. Anyone can run or offer it, commercial servers and hosting companies included. Each archive has LICENSE and NOTICE in it.
						</p>
					}
				/>
			</Band>

			<section className="mt-24 rule-t">
				<div className="wrap flex flex-wrap gap-x-8 gap-y-3 pt-8">
					<Link href="/docs/start" className="link">
						Getting started
					</Link>
					<a href={`${SITE.blob}LICENSE`} className="link">
						MIT License
					</a>
					<a href={SITE.nightlyRelease} className="link">
						The nightly on GitHub
					</a>
				</div>
			</section>
		</>
	);
}
