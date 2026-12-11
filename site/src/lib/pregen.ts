// At 0,0 a square includes chunk centres at +/-8, +/-24, ... on both axes.
export const squareChunks = (radius: number) => (2 * Math.floor((radius + 8) / 16)) ** 2;
