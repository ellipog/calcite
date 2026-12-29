// All text returned here is untrusted. The view escapes it after choosing the excerpt.
export const replies = t => t.comments.filter(c => !c.hidden);
export const activity = t => replies(t).at(-1)?.time ?? t.time;
const words = text => text.toLowerCase().trim().split(/\s+/).filter(Boolean);

export function searchTopic(t, data, query) {
	const terms = words(query);
	const comments = replies(t);
	const label = [data.areas[t.area].name, t.kind, t.version, t.version && 'v' + t.version, data.users[t.author].name];
	const haystack = [t.title, t.text, ...label, ...comments.flatMap(c => [c.text, data.users[c.author].name])].join(' ').toLowerCase();
	if (!terms.every(word => haystack.includes(word))) return;
	const answer = comments.find(c => c.id === t.solution);
	const candidates = [t, ...comments];
	const scores = candidates.map(c => {
		const text = c.text.toLowerCase();
		return terms.filter(term => text.includes(term)).length;
	});
	const best = Math.max(...scores);
	const source = best ? candidates[scores.indexOf(best)] : (answer || t);
	const raw = source.text.replace(/\s+/g, ' ');
	const index = terms.map(term => raw.toLowerCase().indexOf(term)).filter(i => i >= 0).sort((a,b) => a - b)[0];
	const offset = index > 65 ? index - 38 : 0;
	const excerpt = (offset ? '…' : '') + raw.slice(offset, offset + 155) + (raw.length > offset + 155 ? '…' : '');
	return { t, excerpt: source === t && t.kind === 'Kommentar' && !offset ? '' : excerpt, source, best };
}

export function findTopics(data, area, group, query) {
	const tab = query.get('vis'), type = query.get('type'), version = query.get('versjon');
	const results = [];
	for (const t of data.threads) {
		if (t.hidden || (area && area !== t.area) || (group && data.areas[t.area].group !== group)) continue;
		if ((type && t.kind !== type) || (version && t.version !== version)) continue;
		if (tab === 'solved' && !t.solution) continue;
		if (tab === 'waiting' && replies(t).length) continue;
		if (tab === 'following' && !t.following) continue;
		if (tab === 'mine' && !t.mine) continue;
		const result = searchTopic(t, data, query.get('q') || '');
		if (result) results.push(result);
	}
	const score = ({t}) => {
		if (query.get('sort') === 'votes') return t.votes;
		if (query.get('sort') === 'answers') return replies(t).length;
		if (query.get('sort') === 'newest') return t.time;
		return activity(t);
	};
	return results.sort((a, b) => score(b) - score(a) || activity(b.t) - activity(a.t) || b.t.id - a.t.id);
}

export function similar(threads, area, title) {
	const tokenize = text => new Set((text.toLowerCase().match(/[\p{L}\d_]+/gu) || []).filter(w =>
		w.length >= 4 && !['hvor', 'hvordan', 'ikke', 'skal', 'hvilke', 'noen', 'eller', 'dette', 'blir', 'etter', 'alle', 'bruker'].includes(w)));
	const terms = tokenize(title);
	return threads.filter(t => !t.hidden && t.area === area).map(t => ({
		t, score: [...tokenize(t.title)].filter(w => terms.has(w)).length,
	})).filter(x => x.score > 0).sort((a,b) => b.score - a.score).slice(0, 3).map(x => x.t);
}
