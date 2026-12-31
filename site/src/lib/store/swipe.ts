/**
 * Where someone swiped a row to: the listing whose stop is nearest `left`, or null when the row is
 * at the active one's stop, which is where the page itself scrolls it.
 */
export function swipedTo(stops: number[], active: number, left: number): number | null {
	const off = stops.map((stop) => Math.abs(stop - left));
	return off[active] < 8 ? null : off.indexOf(Math.min(...off));
}
