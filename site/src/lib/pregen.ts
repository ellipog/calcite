// At 0,0 a square includes chunk centres at +/-8, +/-24, ... on both axes.
export const squareChunks = (radius: number) => (2 * Math.floor((radius + 8) / 16)) ** 2;

/** The farthest a world border goes, which `pregen worldborder` takes as its radius. */
export const MAX_RADIUS = 29_999_984;

/** The bytes a square of `chunks` takes: each chunk, and the ones made in part around the area,
 *  counted by the chunks along its edge (DATA.pregenDisk). */
export const diskBytes = (chunks: number, per: { chunk: number; edge: number }) => chunks * per.chunk + 4 * Math.sqrt(chunks) * per.edge;

/** Seconds in the largest unit that fits, up to days. */
export function duration(seconds: number, intl: string) {
	const [unit, size] = seconds >= 172_800 ? ['day', 86_400] as const : seconds >= 3600 ? ['hour', 3600] as const : seconds >= 60 ? ['minute', 60] as const : ['second', 1] as const;
	return (seconds / size).toLocaleString(intl, { style: 'unit', unit, maximumFractionDigits: 1 });
}

/** Bytes in the largest unit that fits, from megabytes to petabytes. */
export function diskSize(bytes: number, intl: string) {
	const [unit, size] = bytes >= 1e15 ? ['petabyte', 1e15] as const : bytes >= 1e12 ? ['terabyte', 1e12] as const : bytes >= 1e9 ? ['gigabyte', 1e9] as const : ['megabyte', 1e6] as const;
	return (bytes / size).toLocaleString(intl, { style: 'unit', unit, maximumFractionDigits: 1 });
}
