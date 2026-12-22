// When uploaded pixel art is drawn with hard edges.

interface Size {
	width: number;
	height: number;
}

/**
 * Whether an image `art.pixels` pixels of its own wide is drawn with hard edges in `box`, in CSS
 * pixels, on a screen with `ratio` of its own pixels to each of those: when one of the art's pixels
 * covers at least one of the screen's. `cover` crops it to the box, else all of it fits inside.
 * Smaller than that, hard edges would drop some of the art's pixels.
 */
export function isSharp(art: Size & { pixels: number }, box: Size, cover: boolean, ratio: number): boolean {
	const scale = (cover ? Math.max : Math.min)(box.width / art.width, box.height / art.height);
	return scale * art.width * ratio >= art.pixels;
}

/** The longest side of a small image the directory takes as pixel art, as its PIXEL_ART_SIDE. */
export const PIXEL_ART_SIDE = 256;

/**
 * The own width of an image file that isn't uploaded yet, or null. Only small PNGs, which the
 * directory takes as pixel art when they have few colors: it looks closer once it has the file.
 */
export const pendingPixels = (type: string, width: number, height: number): number | null =>
	type === 'image/png' && width > 0 && Math.max(width, height) <= PIXEL_ART_SIDE ? width : null;
