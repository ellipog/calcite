// The store's pixel icons, drawn on a 24-unit grid.

export const FIGURES = {
	play: 'M5 2L21 12L5 22Z',
	save: 'M5 2H19V22L12 17L5 22ZM7 4V18L12 14.5L17 18V4Z',
	saved: 'M5 2H19V22L12 17L5 22Z',
	search: 'M2 5H4V3H6V1H14V3H16V5H18V13H16V15H18V17H20V19H22V22H19V20H17V18H15V16H13V17H6V15H4V13H2ZM5 6V12H7V14H13V12H15V6H13V4H7V6Z',
	arrow: 'M2 11H17L10 4H14L22 12L14 20H10L17 13H2Z',
	back: 'M22 11H7L14 4H10L2 12L10 20H14L7 13H22Z',
	down: 'M3 7H6L12 13L18 7H21L12 16Z',
	download: 'M11 2H13V13L17 9H20L12 17L4 9H7L11 13ZM3 16H5V20H19V16H21V22H3Z',
	shield: 'M3 5L12 2L21 5V13L18 18L12 22L6 18L3 13ZM5 7V12L8 17L12 19L16 17L19 12V7L12 4ZM7 11L11 15L17 9L16 8L11 12L8 10Z',
	// A solid seal with a check cut out of it, beside a verified creator's name.
	verified: 'M8 1H16V3H19V5H21V8H23V16H21V19H19V21H16V23H8V21H5V19H3V16H1V8H3V5H5V3H8ZM6 9V13H8V15H10V17H12V15H14V13H16V11H18V7H16V9H14V11H12V13H10V11H8V9Z',
	grid: 'M3 3H10V10H3ZM14 3H21V10H14ZM3 14H10V21H3ZM14 14H21V21H14Z',
	filter: 'M2 6H6V4H9V6H22V8H9V10H6V8H2ZM2 16H15V14H18V16H22V18H18V20H15V18H2Z',
	// The video player's controls.
	start: 'M4 2H7V4H10V6H13V8H16V10H20V14H16V16H13V18H10V20H7V22H4Z',
	pause: 'M4 3H10V21H4ZM14 3H20V21H14Z',
	sound: 'M1 8H6V6H8V4H12V20H8V18H6V16H1ZM15 8H17V16H15ZM19 5H21V8H23V16H21V19H19V15H21V9H19Z',
	muted: 'M1 8H6V6H8V4H12V20H8V18H6V16H1ZM14 8H17V10H20V8H23V11H21V13H23V16H20V14H17V16H14V13H16V11H14Z',
	expand: 'M2 2H10V5H5V10H2ZM14 2H22V10H19V5H14ZM2 14H5V19H10V22H2ZM19 14H22V22H14V19H19Z',
	shrink: 'M7 2H10V10H2V7H7ZM14 2H17V7H22V10H14ZM2 14H10V22H7V17H2ZM14 14H22V17H17V22H14Z',
	// Two columns of dots to drag an entry by.
	handle: 'M7 3H10V6H7ZM14 3H17V6H14ZM7 10H10V13H7ZM14 10H17V13H14ZM7 17H10V20H7ZM14 17H17V20H14Z',
	close: 'M3 5L5 3L12 10L19 3L21 5L14 12L21 19L19 21L12 14L5 21L3 19L10 12Z',
} as const;

export type IconName = keyof typeof FIGURES;

export function Icon({ name, size = 16 }: { name: IconName; size?: number }) {
	return (
		<svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
			<path fillRule="evenodd" d={FIGURES[name]} />
		</svg>
	);
}

/** n by n squares, for the grid density buttons. */
export function GridIcon({ n }: { n: number }) {
	const edge = (22 - (n - 1) * 2) / n;
	return (
		<svg aria-hidden="true" width="19" height="19" viewBox="0 0 22 22" fill="currentColor">
			{Array.from({ length: n * n }, (_, i) => (
				<rect key={i} x={(i % n) * (edge + 2)} y={Math.floor(i / n) * (edge + 2)} width={edge} height={edge} />
			))}
		</svg>
	);
}

export function ListIcon() {
	return (
		<svg aria-hidden="true" width="19" height="19" viewBox="0 0 22 22" fill="currentColor">
			<path d="M0 2h4v4H0zm7 0h15v4H7zM0 9h4v4H0zm7 0h15v4H7zM0 16h4v4H0zm7 0h15v4H7z" />
		</svg>
	);
}
