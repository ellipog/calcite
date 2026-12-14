const Discovery = (() => {
	// Demo activity: previous week's downloads, then the last seven days, oldest first.
	const activity = {
		pillowferry: [740, 107, 92, 110, 108, 96, 104, 114],
		mothmail: [303, 48, 51, 40, 47, 41, 45, 55],
		pulseplum: [163, 20, 26, 24, 22, 29, 27, 480],
		puddleswap: [420, 63, 70, 78, 81, 85, 89, 95],
		cloudcustoms: [154, 32, 44, 59, 72, 97, 108, 117],
		hatsenate: [98, 14, 15, 20, 21, 26, 25, 32],
		stormsocket: [124, 18, 15, 21, 24, 19, 20, 18],
		snailpress: [390, 64, 70, 103, 124, 147, 150, 156],
		hedgejury: [307, 34, 41, 54, 58, 64, 75, 82],
		whalefall: [490, 98, 110, 126, 130, 141, 144, 158],
		moonballot: [73, 12, 10, 8, 9, 10, 8, 10],
		quartzchoir: [88, 13, 17, 22, 28, 33, 44, 42],
		benchgossip: [96, 17, 19, 32, 41, 54, 59, 62],
		foldling: [11, 1, 2, 3, 4, 8, 9, 10],
		frostfolio: [381, 61, 69, 71, 83, 92, 101, 110],
		brothclock: [125, 16, 24, 33, 50, 67, 71, 79],
		sparetuesday: [164, 32, 35, 32, 24, 22, 20, 21],
		napline: [297, 53, 58, 67, 66, 75, 79, 90],
	};
	function trend([previous, ...days]) {
		// Cap single-day outliers at twice the median, then give recent days more weight.
		const cap = Math.max(5, [...days].sort((a,b) => a-b)[3] * 2);
		const recent = days.reduce((sum,n,i) => sum + Math.min(n,cap) * (i+1), 0) / 4;
		// A small prior and bounded lift keep a handful of first downloads from dominating.
		const lift = Math.log((recent + 70) / (previous + 70));
		return Math.log1p(recent) + Math.max(-1, Math.min(1, lift));
	}
	const scores = new Map(Object.entries(activity).map(([id,week]) => [id,trend(week)]));
	const normalize = text => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
	function relevance(p, query) {
		const draft = Publisher.get(p);
		const names = [p.name,p.id].map(normalize);
		if (names.includes(query)) return 100;
		const fields = [
			[names, 8],
			[[p.publisher.name,p.publisher.handle,...(p.port?.authors || [])].map(normalize), 6],
			[[p.category,...Storefront.tags(p)].map(normalize), 5],
			[[normalize(draft.summary)], 2],
			[[normalize(draft.description.replace(/<[^>]+>|!\[[^\]]*\]\([^)]+\)/g,' '))], 1],
		];
		const terms = query.split(' ');
		let score = names.some(n => n.startsWith(query)) ? 20 : 0;
		for (const term of terms) {
			const field = fields.find(([values]) => values.some(v => v.includes(term)));
			if (!field) return 0;
			const [values,weight] = field;
			const exact = values.some(v => v.split(' ').includes(term));
			score += weight * (exact ? 2 : 1) / terms.length;
		}
		return score;
	}
	function rank(list, text, override) {
		const query = normalize(text);
		const matches = new Map();
		if (query) for (const p of list) matches.set(p,relevance(p,query));
		const compare = override || ((a,b) =>
			(matches.get(b) || 0) - (matches.get(a) || 0) ||
			(scores.get(b.id) || 0) - (scores.get(a.id) || 0) ||
			a.id.localeCompare(b.id));
		return list.filter(p => !query || matches.get(p)).sort(compare);
	}
	return { rank, activity };
})();
