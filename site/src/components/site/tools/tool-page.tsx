// What the pages of the tools share: the metadata, the title and the links to the other tools.

import type { Metadata } from 'next';
import Link from 'next/link';
import { localePath, type Locale } from '@/lib/i18n/config';
import { getToolsDict, type ToolId } from '@/lib/i18n/tools';
import { abs, JsonLd, STUDIO, trail } from '@/lib/ld';
import { meta } from '@/lib/meta';
import { TOOLS } from '@/lib/site';

export const TOOL_IDS = Object.keys(TOOLS) as ToolId[];

export function toolMeta(id: ToolId, locale: Locale): Metadata {
	const { full, description } = getToolsDict(locale)[id];
	return meta({ full, description, path: TOOLS[id], locale });
}

/** A link to each tool but `not`. */
export function ToolLinks({ locale, not }: { locale: Locale; not?: ToolId }) {
	const d = getToolsDict(locale);
	return TOOL_IDS.filter((id) => id !== not).map((id) => (
		<Link key={id} href={localePath(locale, TOOLS[id])} className="link">
			{d[id].title}
		</Link>
	));
}

export function ToolPage({ id, locale, children }: { id: ToolId; locale: Locale; children: React.ReactNode }) {
	const d = getToolsDict(locale)[id];
	return (
		<>
			<JsonLd
				things={[
					trail([[d.title, TOOLS[id]]], locale),
					{
						'@type': 'WebApplication',
						name: d.title,
						description: d.description,
						url: abs(localePath(locale, TOOLS[id])),
						applicationCategory: 'UtilitiesApplication',
						operatingSystem: 'Any',
						isAccessibleForFree: true,
						offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
						author: { '@id': STUDIO['@id'] },
					},
				]}
			/>
			<div className="wrap">
				<h1 className="pt-10 pb-8 font-display text-[clamp(30px,6vw,96px)] leading-none font-extrabold tracking-display [overflow-wrap:anywhere] lg:pt-16">{d.title}</h1>
				{children}
				<div className="mt-12 flex flex-wrap gap-x-8 gap-y-3 rule-t pt-8">
					<ToolLinks locale={locale} not={id} />
				</div>
			</div>
		</>
	);
}
