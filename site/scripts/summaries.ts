// Says which plugins in the store have no summary in one of the site's languages, from their creator
// or from src/lib/store/summaries.ts, and which there are of a text the creator has changed since.
//
//   bun run summaries

import { LOCALES } from '../src/lib/i18n/config';
import { directory, readListings } from '../src/lib/store/api';
import { writtenIn } from '../src/lib/store/listing';
import { sourceOf, SUMMARIES, withSummaries } from '../src/lib/store/summaries';

const { listings } = await readListings(directory(process.env.CALCITE_DIRECTORY_URL || 'https://calcitemc.com'));
const problems: string[] = [];
for (const l of listings) {
	const english = sourceOf(l);
	const known = SUMMARIES[l.id];
	if (known && known.of !== english) problems.push(`${l.id}: the creator changed the summary to: ${english}`);
	const { translations } = withSummaries(l);
	const missing = LOCALES.filter((locale) => !translations?.[locale]?.summary && !writtenIn(locale, l.entry.summary));
	if (missing.length) problems.push(`${l.id}: no summary in ${missing.join(', ')}`);
}
const gone = Object.keys(SUMMARIES).filter((id) => !listings.some((l) => l.id === id));
if (gone.length) problems.push(`not in the store: ${gone.join(', ')}`);
console.log(problems.join('\n') || `All ${listings.length} plugins have a summary in every language.`);
process.exitCode = problems.length ? 1 : 0;
