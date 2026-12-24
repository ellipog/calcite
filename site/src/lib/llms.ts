// The docs as plain text for language models (llmstxt.org), made from the same files as the pages:
// /llms.txt lists every page, and /llms-full.txt has the text of all of them. Both are in English.

import { resolve } from '@/components/markdown';
import { DEFAULT_RELEASE_LINE } from '@/lib/downloads';
import { docHref, groups, routes } from '@/lib/docs';
import { getServerDict } from '@/lib/i18n/server';
import { abs } from '@/lib/ld';
import { guideIndex, type Doc } from '@/lib/repo';
import { PLUGIN_DOCS, SITE } from '@/lib/site';

const head = () => `# Calcite\n\n> A server for Minecraft: Java Edition ${DEFAULT_RELEASE_LINE.version}, written in Calx. It runs on Windows, Linux and macOS.\n`;

const item = (title: string, path: string, about: string) => `- [${title}](${abs(path)}): ${about.replace(/\s+/g, ' ').trim()}`;

export function llmsIndex(): string {
	const d = getServerDict('en');
	const { benchmarks, plugins } = d.pages;
	const site = [
		item('Download', '/download', d.search.download.description.replace('{version}', DEFAULT_RELEASE_LINE.version)),
		item('Documentation', '/docs', guideIndex().description),
		item('Writing plugins', PLUGIN_DOCS, plugins.description),
		item(benchmarks.title, '/benchmarks', benchmarks.description),
		item('All the documentation in one file', '/llms-full.txt', 'The text of every page below.'),
		`- [Source code](${SITE.github}): The server, its tests and this documentation.`,
	];
	const docs = groups().map((g) => `## ${g.name}\n\n${g.pages.map((p) => item(p.title, docHref(p), p.description)).join('\n')}\n`);
	return [head(), `## Site\n\n${site.join('\n')}\n`, ...docs].join('\n');
}

/** A page's Markdown with full addresses in its links, and without the comments the site fills in. */
function text(doc: Doc, links: Record<string, string>): string {
	const body = doc.body
		.split(/(^ *```[\s\S]*?^ *```$)/m)
		.map((part, i) =>
			i % 2 === 1
				? part
				: part.replace(/^<!--.*-->\n*/gm, '').replace(/(!?)\[([^\]]*)\]\(([^)\s]+)\)/g, (_, image: string, name: string, href: string) => {
						if (image) return name;
						const to = resolve(href, doc.path, links);
						return `[${name}](${to.startsWith('/') ? abs(to) : to.startsWith('#') ? abs(docHref(doc)) + to : to})`;
					}),
		)
		.join('')
		.replace(/^# .+$/m, '')
		.trim();
	return `# ${doc.title}\n\n${abs(docHref(doc))}\n\n${doc.description}\n\n${body}\n`;
}

export function llmsFull(): string {
	const links = routes();
	return [head(), ...[guideIndex(), ...groups().flatMap((g) => g.pages)].map((p) => text(p, links))].join('\n');
}

/** Plain text that a cache keeps for an hour, as the pages it's made from change with a deploy. */
export function plainText(body: string): Response {
	return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=60, s-maxage=3600' } });
}
