export type Pattern = 'solid' | 'dither62' | 'dither38' | 'dither18' | 'dither8' | 'hatch' | 'outline';
export type LineStyle = 'solid' | 'dotted' | 'dashed' | 'dashdot';
export type DeltaMode = 'auto' | 'multiplier' | 'percent' | 'both' | 'diff' | 'none';
export type BetterDir = 'lower' | 'higher';
export type FrameStyle = 'solid' | 'dotted' | 'none';

export interface StatTile {
	label: string;
	value: string;
	note?: string;
}

export interface ReferenceLine {
	value: number;
	label?: string;
	axis?: 'x' | 'y';
}

export interface Annotation {
	x: number;
	y: number;
	text: string;
	align?: 'left' | 'center' | 'right';
}

export interface SeriesMeta {
	name: string;
	strong?: boolean;
	pattern?: Pattern;
}

// 1. Horizontal ranked bar chart
export interface BarRow {
	name: string;
	value: number;
	label?: string;
	note?: string;
	strong?: boolean;
	pattern?: Pattern;
	tone?: number;
	delta?: string;
}

export interface BarPanel {
	type: 'bar';
	title?: string;
	subtitle?: string;
	weight?: number;
	rows: BarRow[];
	unit?: string;
	decimals?: number;
	max?: number;
	sort?: 'asc' | 'desc' | 'none';
	nameWidth?: number;
	reference?: ReferenceLine | ReferenceLine[];
}

// 2. Grouped / before-vs-after horizontal comparison bars
export interface CompareRow {
	name: string;
	values: number[];
	labels?: string[];
	delta?: string;
	note?: string;
}

export interface ComparePanel {
	type: 'compare' | 'grouped-bar';
	title?: string;
	subtitle?: string;
	weight?: number;
	series: (string | SeriesMeta)[];
	rows: CompareRow[];
	unit?: string;
	decimals?: number;
	max?: number;
	better?: BetterDir;
	deltaMode?: DeltaMode;
	sort?: 'asc' | 'desc' | 'none';
	nameWidth?: number;
	reference?: ReferenceLine | ReferenceLine[];
}

// 3. Multi-series line / Bayer-gradient area chart
export interface LineSeries {
	name: string;
	points: [number, number][];
	/** Optional [x, low, high] spread band rendered in light Bayer dither behind the curve. */
	band?: [number, number, number][];
	strong?: boolean;
	style?: LineStyle;
	area?: boolean | number;
	markers?: boolean;
	endLabel?: string;
	endNote?: string;
}

export interface LinePanel {
	type: 'line';
	title?: string;
	subtitle?: string;
	weight?: number;
	series: LineSeries[];
	xMin?: number;
	xMax?: number;
	yMin?: number;
	yMax?: number;
	xTicks?: number[];
	yTicks?: number[];
	xScale?: 'linear' | 'even';
	yScale?: 'linear' | 'log';
	xLabels?: Record<string, string> | string[];
	xUnit?: string;
	yUnit?: string;
	xLabel?: string;
	yLabel?: string;
	yDecimals?: number;
	endWidth?: number;
	hideEndLabels?: boolean;
	plotHeight?: number;
	annotations?: Annotation[];
	reference?: ReferenceLine | ReferenceLine[];
}

// 4. Vertical single or grouped columns
export interface ColumnCategory {
	name: string;
	values: number[];
	labels?: string[];
	delta?: string;
}

export interface ColumnsPanel {
	type: 'columns';
	title?: string;
	subtitle?: string;
	weight?: number;
	series?: (string | SeriesMeta)[];
	categories: ColumnCategory[];
	unit?: string;
	decimals?: number;
	max?: number;
	yTicks?: number[];
	yScale?: 'linear' | 'log';
	better?: BetterDir;
	deltaMode?: DeltaMode;
	plotHeight?: number;
	reference?: ReferenceLine | ReferenceLine[];
}

// 5. Stacked horizontal breakdown bars (absolute or 100% share)
export interface BreakdownSegment {
	name: string;
	pattern?: Pattern;
}

export interface BreakdownRow {
	name: string;
	values: number[];
	totalLabel?: string;
	strong?: boolean;
	delta?: string;
	note?: string;
}

export interface BreakdownPanel {
	type: 'breakdown';
	title?: string;
	subtitle?: string;
	weight?: number;
	segments: (string | BreakdownSegment)[];
	rows: BreakdownRow[];
	unit?: string;
	decimals?: number;
	normalize?: boolean;
	max?: number;
	better?: BetterDir;
	deltaMode?: DeltaMode;
	nameWidth?: number;
	reference?: ReferenceLine | ReferenceLine[];
}

// 6. Horizontal min / median / p95 / max spread whiskers
export interface RangeRow {
	name: string;
	min: number;
	p50?: number;
	median?: number;
	q1?: number;
	q3?: number;
	p95?: number;
	max: number;
	strong?: boolean;
	label?: string;
	delta?: string;
	note?: string;
}

export interface RangePanel {
	type: 'range';
	title?: string;
	subtitle?: string;
	weight?: number;
	rows: RangeRow[];
	unit?: string;
	decimals?: number;
	min?: number;
	max?: number;
	xTicks?: number[];
	xLabel?: string;
	nameWidth?: number;
	legend?: { band?: string; median?: string };
	reference?: ReferenceLine | ReferenceLine[];
}

// 7. Diverging +/- change bars centered on zero
export interface DeltaRow {
	name: string;
	/** Signed change value (e.g. -42 for -42%, or +18.5). */
	value: number;
	label?: string;
	note?: string;
}

export interface DeltaPanel {
	type: 'delta';
	title?: string;
	subtitle?: string;
	weight?: number;
	rows: DeltaRow[];
	unit?: string;
	decimals?: number;
	better?: BetterDir;
	sort?: 'asc' | 'desc' | 'none';
	maxAbs?: number;
	nameWidth?: number;
}

// 8. Cumulative waterfall attribution chart
export interface WaterfallStep {
	name: string;
	/** Delta amount for regular steps, or absolute value when kind is 'start' | 'total'. */
	value: number;
	kind?: 'start' | 'delta' | 'total';
	label?: string;
}

export interface WaterfallPanel {
	type: 'waterfall';
	title?: string;
	subtitle?: string;
	weight?: number;
	steps: WaterfallStep[];
	unit?: string;
	decimals?: number;
	better?: BetterDir;
	max?: number;
	yTicks?: number[];
	plotHeight?: number;
	reference?: ReferenceLine | ReferenceLine[];
}

// 9. 2D scatter / tradeoff plot with optional before->after movement arrows
export interface ScatterPoint {
	x: number;
	y: number;
	label?: string;
	strong?: boolean;
	shape?: 'square' | 'hollow' | 'diamond';
}

export interface ScatterArrow {
	from: [number, number];
	to: [number, number];
	label?: string;
}

export interface ScatterPanel {
	type: 'scatter';
	title?: string;
	subtitle?: string;
	weight?: number;
	points: ScatterPoint[];
	arrows?: ScatterArrow[];
	xMin?: number;
	xMax?: number;
	yMin?: number;
	yMax?: number;
	xTicks?: number[];
	yTicks?: number[];
	xUnit?: string;
	yUnit?: string;
	xLabel?: string;
	yLabel?: string;
	plotHeight?: number;
	annotations?: Annotation[];
	reference?: ReferenceLine | ReferenceLine[];
}

// 10. 2D Bayer-dithered intensity heatmap
export interface HeatmapPanel {
	type: 'heatmap';
	title?: string;
	subtitle?: string;
	weight?: number;
	cols: string[];
	rows: { name: string; values: (number | null)[]; labels?: string[] }[];
	unit?: string;
	decimals?: number;
	/** Controls which end of the range maps to dense solid ink (default 'high'). */
	dense?: 'high' | 'low';
	min?: number;
	max?: number;
	nameWidth?: number;
	cellHeight?: number;
	legend?: { low?: string; high?: string };
}

// 11. Distribution histogram (raw samples or pre-binned counts)
export interface HistogramBucket {
	label: string;
	count: number;
	strong?: boolean;
}

export interface HistogramPanel {
	type: 'histogram';
	title?: string;
	subtitle?: string;
	weight?: number;
	/** Raw numeric samples to auto-bin, with automatic p50/p95/p99 calculation. */
	samples?: number[];
	bins?: number;
	/** Or pre-binned buckets. */
	buckets?: HistogramBucket[];
	unit?: string;
	decimals?: number;
	xLabel?: string;
	yLabel?: string;
	showPercentiles?: boolean;
	plotHeight?: number;
	reference?: ReferenceLine | ReferenceLine[];
}

// 12. Crisp Calcite-styled metrics table
export interface TableRow {
	cells: string[];
	strong?: boolean;
}

export interface TablePanel {
	type: 'table';
	title?: string;
	subtitle?: string;
	weight?: number;
	columns: string[];
	align?: ('left' | 'right' | 'center')[];
	rows: (string[] | TableRow)[];
}

export type PanelSpec =
	| BarPanel
	| ComparePanel
	| LinePanel
	| ColumnsPanel
	| BreakdownPanel
	| RangePanel
	| DeltaPanel
	| WaterfallPanel
	| ScatterPanel
	| HeatmapPanel
	| HistogramPanel
	| TablePanel;

export interface BaseSpec {
	title: string;
	subtitle?: string;
	footer?: string;
	stats?: StatTile[];
	width?: number;
	height?: number;
	mark?: boolean;
	invert?: boolean;
	frame?: FrameStyle;
	/** Custom ink/paper hex override (defaults to Calcite cobalt #1838D0 on paper #F8F8F5). */
	ink?: string;
	paper?: string;
}

export type ChartSpec =
	| (BaseSpec & PanelSpec & { panels?: undefined; rowsLayout?: undefined; layout?: undefined })
	| (BaseSpec & {
			type?: undefined;
			panels: PanelSpec[];
			layout?: 'row' | 'column' | 'grid';
			rowsLayout?: undefined;
	  })
	| (BaseSpec & {
			type?: undefined;
			panels?: undefined;
			layout?: undefined;
			/** Arbitrary grid of rows, each row containing 1..N panels side-by-side (honoring panel.weight). */
			rowsLayout: PanelSpec[][];
	  });

export interface Palette {
	ink: string;
	paper: string;
	deep: string;
	soft: string;
}
