// A publisher's description. It goes through the site's Markdown reader, which knows no HTML and
// no images, and every piece comes out as React text: a tag written in it shows as its characters.
// Links go to https addresses only, in a new tab, with no referrer and no ranking credit; anything
// else stays plain text. Headings start a level under the page's sections and carry no IDs.

import { Fragment, type ReactNode } from 'react';
import { parse, type Block, type Inline } from '@/lib/markdown';
import { DESCRIPTION_MAX } from '@/lib/store/listing';
import { httpsUrl } from '@/lib/store/safe';

function inlines(list: Inline[]): ReactNode[] {
	return list.map((i, n) => {
		switch (i.t) {
			case 'text':
				return i.v;
			case 'code':
				return <code key={n}>{i.v}</code>;
			case 'strong':
				return <strong key={n}>{inlines(i.c)}</strong>;
			case 'em':
				return <em key={n}>{inlines(i.c)}</em>;
			case 'link': {
				const href = httpsUrl(i.href);
				return href ? (
					<a key={n} href={href} target="_blank" rel="noopener noreferrer nofollow">
						{inlines(i.c)}
					</a>
				) : (
					<span key={n}>{inlines(i.c)}</span>
				);
			}
		}
	});
}

function block(b: Block): ReactNode {
	switch (b.t) {
		case 'h': {
			const H = b.level <= 2 ? 'h3' : b.level === 3 ? 'h4' : 'h5';
			return <H>{inlines(b.c)}</H>;
		}
		case 'p':
			return <p>{inlines(b.c)}</p>;
		case 'list': {
			const L = b.ordered ? 'ol' : 'ul';
			return (
				<L>
					{b.items.map((item, k) => (
						<li key={k}>{blocks(item)}</li>
					))}
				</L>
			);
		}
		case 'table':
			return (
				<table>
					<thead>
						<tr>
							{b.head.map((cell, k) => (
								<th key={k}>{inlines(cell)} </th>
							))}
						</tr>
					</thead>
					<tbody>
						{b.rows.map((row, r) => (
							<tr key={r}>
								{row.map((cell, k) => (
									<td key={k}>{inlines(cell)} </td>
								))}
							</tr>
						))}
					</tbody>
				</table>
			);
		case 'code':
			return (
				<pre>
					<code>{b.v}</code>
				</pre>
			);
		case 'quote':
			return <blockquote>{blocks(b.c)}</blockquote>;
		case 'directive':
			return null;
	}
}

/** The blocks with a space after each, so their texts stay apart without the tags. */
const blocks = (list: Block[]): ReactNode[] => list.map((b, n) => <Fragment key={n}>{block(b)} </Fragment>);

export const richBlocks = (markdown: string): Block[] => parse(markdown.slice(0, DESCRIPTION_MAX));

export function RichBlocks({ list }: { list: Block[] }) {
	return <div className="rich">{blocks(list)}</div>;
}

export function Rich({ markdown }: { markdown: string }) {
	return <RichBlocks list={richBlocks(markdown)} />;
}
