'use client';

// The event an admin set for this tab (CAL-2311): its title and days, its art coming out of the ink
// beside them, and a button that filters the listings to its entries.

import { fill } from '@/lib/i18n/store-en';
import { dayRange } from '@/lib/store/format';
import type { StoreEvent } from '@/lib/store/listing';
import { useStore } from './context';

export function EventBanner({ event, entries, onTag }: { event: StoreEvent; entries: number; onTag: (tag: string) => void }) {
	const { d, locale, intl } = useStore();
	const title = event.title[locale] ?? event.title.en;
	return (
		<section className={`campaign ${event.placement}`}>
			{event.art && <span className="art" style={{ backgroundImage: `url(${JSON.stringify(event.art)})` }} />}
			<div>
				<h2>{title}</h2>
				<time dateTime={event.starts}>{dayRange(intl, event.starts, event.ends)}</time>
				{entries > 0 && (
					<button type="button" className="action" onClick={() => onTag(title)}>
						{entries === 1 ? d.event.browseOne : fill(d.event.browse, { n: entries })}
					</button>
				)}
			</div>
		</section>
	);
}
