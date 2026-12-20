import { PHASE_META, type PhaseId } from '@/lib/profile-types';
import { INTL_LOCALE, type Locale } from './config';

type PhaseLabels = Record<PhaseId, { label: string; short: string }>;

const PHASES_NB: PhaseLabels = {
	entities: { label: 'Entiteter', short: 'Entiteter' },
	block_entities: { label: 'Blokkentiteter', short: 'Blokkent.' },
	chunks: { label: 'Tick for chunker', short: 'Chunker' },
	block_ticks: { label: 'Tick for blokker og væsker', short: 'Blokker' },
	block_events: { label: 'Blokkhendelser', short: 'Hendelser' },
	functions: { label: 'Funksjoner i datapacks', short: 'Funksjoner' },
	network: { label: 'Nettverk og pakker', short: 'Nettverk' },
	persistence: { label: 'Lagring og journal', short: 'Lagring' },
	scheduled: { label: 'Planlagte oppgaver', short: 'Oppgaver' },
	between: { label: 'Mellom tick', short: 'Mellom tick' },
	other: { label: 'Annet', short: 'Annet' },
};

export function profilePhases(locale: Locale): PhaseLabels {
	return locale === 'nb' ? PHASES_NB : PHASE_META;
}

const EN = {
	emptyTimeline: 'No per-tick timeline in this profile.',
	ticks: 'Ticks',
	mean: 'Mean',
	max: 'Max',
	overBudget: 'Over budget',
	allPhases: 'All phases',
	worstTick: 'Worst tick',
	resetZoom: 'Reset zoom',
	timeline: 'Tick timeline, {n} ticks. Arrow keys step through them, Enter zooms in, Escape zooms out.',
	over: 'over',
	save: 'save',
	tickCount: '{n} ticks',
	slowest: 'Slowest',
	ofBudget: 'of budget',
	meanOfThese: 'Mean of these',
	spike: 'spike',
	autosave: 'autosave',
	journal: 'journal',
	showPhase: 'Show one phase',
	collapse: 'Collapse',
	expand: 'Expand',
	scope: 'Scope',
	find: 'Find a frame',
	placeholder: 'find a frame',
	view: 'View',
	both: 'Both',
	flame: 'Flame',
	tree: 'Tree',
	noMatch: 'No frame matches.',
	frame: 'frame',
	frames: 'frames',
	msTick: 'ms a tick',
	ofTick: 'of the tick',
	ownTime: 'Own time',
	none: 'none',
	upTo: 'up to',
	ofScope: 'Of this scope',
	callsTick: 'Calls a tick',
	share: 'Share of tick',
	ofParent: 'Of parent',
	ownMs: 'Own ms',
	calls: 'Calls / tick',
	emptyMap: 'No chunk data in this profile.',
	dimension: 'Dimension',
	measure: 'Measure',
	tickTime: 'Tick time',
	entities: 'Entities',
	blockEntities: 'Block entities',
	shortBlockEntities: 'Block ent.',
	map: 'Chunk map of {dim}, X {minX} to {maxX}, Z {minZ} to {maxZ}. Arrow keys move the cursor.',
	scale: '1 cell = 1 chunk, north up',
	outside: '{n} more out of frame (listed)',
	selected: 'Chunk under the cursor',
	blocks: 'blocks',
	total: 'Total',
	inactive: 'Nothing ticked here.',
	copyTp: 'Copy /tp',
	copied: 'Copied',
};

const NB: typeof EN = {
	emptyTimeline: 'Denne profilen har ingen tidslinje for hver tick.',
	ticks: 'Tick',
	mean: 'Snitt',
	max: 'Maks.',
	overBudget: 'Over budsjett',
	allPhases: 'Alle faser',
	worstTick: 'Tregeste tick',
	resetZoom: 'Nullstill zoom',
	timeline: 'Tidslinje med {n} tick. Bla med piltastene, zoom inn med Enter og ut med Escape.',
	over: 'over',
	save: 'lagring',
	tickCount: '{n} tick',
	slowest: 'Tregest',
	ofBudget: 'av budsjettet',
	meanOfThese: 'Snitt for utvalget',
	spike: 'lag spike',
	autosave: 'autolagring',
	journal: 'journal',
	showPhase: 'Vis én fase',
	collapse: 'Slå sammen',
	expand: 'Utvid',
	scope: 'Virkeområde',
	find: 'Finn en kallramme',
	placeholder: 'finn en kallramme',
	view: 'Visning',
	both: 'Begge',
	flame: 'Flammegraf',
	tree: 'Kalltre',
	noMatch: 'Ingen kallrammer passer til søket.',
	frame: 'kallramme',
	frames: 'kallrammer',
	msTick: 'ms per tick',
	ofTick: 'av tick-tiden',
	ownTime: 'Egentid',
	none: 'ingen',
	upTo: 'opptil',
	ofScope: 'Av virkeområdet',
	callsTick: 'Kall per tick',
	share: 'Andel av tick-tiden',
	ofParent: 'Av overordnet kall',
	ownMs: 'Egentid i ms',
	calls: 'Kall per tick',
	emptyMap: 'Denne profilen har ingen chunkdata.',
	dimension: 'Dimensjon',
	measure: 'Måling',
	tickTime: 'Tick-tid',
	entities: 'Entiteter',
	blockEntities: 'Blokkentiteter',
	shortBlockEntities: 'Blokkent.',
	map: 'Chunkkart for {dim}, X fra {minX} til {maxX}, Z fra {minZ} til {maxZ}. Flytt markøren med piltastene.',
	scale: 'Én rute er én chunk, med nord opp',
	outside: '{n} til utenfor kartet (se listen)',
	selected: 'Chunken under markøren',
	blocks: 'blokker',
	total: 'Totalt',
	inactive: 'Ingenting fikk en tick her.',
	copyTp: 'Kopier /tp',
	copied: 'Kopiert',
};

// The charts redraw on every pointer move. Reuse the formatters across frames and tooltip updates.
function chartFormats(locale: Locale) {
	const intl = INTL_LOCALE[locale];
	const format = (digits: number, style: 'decimal' | 'percent' = 'decimal') =>
		new Intl.NumberFormat(intl, { style, minimumFractionDigits: digits, maximumFractionDigits: digits }).format;
	const numbers = [format(0), format(1), format(2)];
	const percentages = [format(0, 'percent'), format(1, 'percent')];
	return {
		label: locale === 'nb' ? NB : EN,
		number: (v: number, digits: 0 | 1 | 2 = 0) => numbers[digits](v),
		percent: (v: number, digits: 0 | 1 = 1) => percentages[digits](v / 100),
		axis: new Intl.NumberFormat(intl, { maximumFractionDigits: 6, useGrouping: false }).format,
	};
}

const formats = new Map<Locale, ReturnType<typeof chartFormats>>();

export function profileCharts(locale: Locale) {
	const cached = formats.get(locale);
	if (cached) return cached;
	const charts = chartFormats(locale);
	formats.set(locale, charts);
	return charts;
}
