export function normalizeSearch(text: string) {
	return text.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').normalize('NFC')
		.replace(/[^\p{L}\p{N}\p{M}]+/gu, ' ').trim();
}

export function searchText(title: string, aliases = '') {
	const name = normalizeSearch(title);
	const text = `${name} ${normalizeSearch(aliases)}`.trim();
	return { name, text, words: text.split(' '), compact: name.replaceAll(' ', '') };
}

// Stop at the first mismatch and try a deletion, insertion, substitution or transposition.
// At most two edits keeps this bounded even on long inputs.
function withinEdits(a: string, b: string, edits: number, i = 0, j = 0): boolean {
	if (Math.abs((a.length - i) - (b.length - j)) > edits) return false;
	while (i < a.length && a[i] === b[j]) { i++; j++; }
	if (i === a.length || j === b.length) return true;
	if (!edits) return false;
	return (a[i] === b[j + 1] && a[i + 1] === b[j] && withinEdits(a, b, edits - 1, i + 2, j + 2))
		|| withinEdits(a, b, edits - 1, i + 1, j + 1)
		|| withinEdits(a, b, edits - 1, i + 1, j)
		|| withinEdits(a, b, edits - 1, i, j + 1);
}

type SearchText = ReturnType<typeof searchText>;

export function searchScore(entry: SearchText, query: SearchText): number {
	if (!query.name || entry.name === query.name) return 0;
	if (entry.compact === query.compact) return 1;
	if (entry.name.startsWith(`${query.name} `)) return 2;
	if (entry.words.includes(query.name)) return 3;
	if (entry.name.includes(query.name)) return 4;
	if (entry.text.includes(query.name)) return 5;
	if (query.compact.length >= 4 && entry.compact.includes(query.compact)) return 6;
	let score = 7;
	for (const term of query.words) {
		if (entry.text.includes(term)) continue;
		if (term.length < 4) return Infinity;
		if (entry.words.some((word) => withinEdits(term, word, 1))) score += 10;
		else if (term.length >= 8 && entry.words.some((word) => withinEdits(term, word, 2))) score += 20;
		else return Infinity;
	}
	return score;
}
