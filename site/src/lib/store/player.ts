// The trailer player's clock and speeds, kept apart from the dialog so they can be tested.

/** The speeds the player steps through, in order. */
export const RATES = [0.5, 0.75, 1, 1.25, 1.5, 2] as const;

/** The speed after `rate`, back to the first after the last. */
export function nextRate(rate: number): number {
	const at = RATES.indexOf(rate as (typeof RATES)[number]);
	return RATES[(at + 1) % RATES.length];
}

/** `seconds` as minutes and seconds, `m:ss`. */
export function clock(seconds: number): string {
	const t = Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0;
	return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
}

/** How far an arrow key seeks in a video `length` seconds long. */
export const seekStep = (length: number) => Math.min(5, length / 10);
