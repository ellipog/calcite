import { read } from './repo';

// Milliseconds from the first forceload command to all loaded, save confirmation and exit.
// This live-server task has different endpoints from the bulk world generation runs.
type Run = [number, number, number];
export const samples: Record<string, Run[]> = JSON.parse(read('bench/results/basalt.json'));

export const basaltComparison = Object.entries(samples).map(([server, runs]) => ({
	server,
	times: [0, 1, 2].map((column) => {
		const sorted = runs.map((run) => run[column]).sort((a, b) => a - b);
		const mid = Math.floor(sorted.length / 2);
		return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
	}),
}));
