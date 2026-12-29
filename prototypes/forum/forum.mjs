import { areas, kinds, users } from './data.mjs';

export class InputError extends Error {}
function check(ok, message) {
	if (!ok) throw new InputError(message);
}
function field(value, max, name) {
	check(typeof value === 'string' && value.trim().length > 0 && value.trim().length <= max, `Fyll ut ${name} med 1–${max} tegn.`);
	return value.trim();
}
function setMember(list, user, enabled) {
	const index = list.indexOf(user);
	if (enabled && index === -1) list.push(user);
	if (!enabled && index !== -1) list.splice(index, 1);
}

export function view(state, user) {
	const mod = user === 'liv';
	const shown = new Set();
	const threads = state.threads.filter(t => mod || !t.hidden).map(t => {
		const { followers, votes, comments, nonce, ...data } = t;
		const visible = comments.filter(c => mod || !c.hidden).map(({ nonce, ...comment }) => {
			if (!t.hidden && !comment.hidden) shown.add(comment.id);
			return comment;
		});
		return {
			...data, mine: t.author === user || visible.some(c => c.author === user && !c.hidden),
			following: followers.includes(user), voted: votes.includes(user), votes: votes.length,
			title: t.title ?? (t.text.length > 100 ? t.text.slice(0, 99) + '…' : t.text),
			comments: visible,
		};
	});
	return {
		users, areas, kinds, threads,
		notices: state.notices.filter(n => n.user === user && shown.has(n.comment)),
		reports: mod ? state.reports : state.reports.filter(r => r.user === user),
	};
}

// Keep the submission ID with the post, so even a lost HTTP response and a restart
// can't turn a retry into another post or notification.
function submitted(state, user, req) {
	if (req.nonce === undefined) return; // Forms still open from the first prototype.
	check(typeof req.nonce === 'string' && /^[a-z0-9-]{12,80}$/i.test(req.nonce), 'Ugyldig innleggs-ID.');
	const matches = item => item.author === user && item.nonce === req.nonce;
	for (const t of state.threads) {
		const previous = matches(t) ? t : t.comments.find(matches);
		if (previous) return previous.id;
	}
}

// The caller applies each change to a private copy before saving it.
export function apply(state, user, req, now = Date.now()) {
	check(Object.hasOwn(users, user), 'Velg en testbruker for å skrive.');
	const mod = user === 'liv';
	if (['create', 'comment', 'reply'].includes(req.action)) {
		const existing = submitted(state, user, req);
		if (existing) return existing;
	}
	if (req.action === 'create' || req.action === 'comment') {
		const quick = req.action === 'comment';
		check(typeof req.area === 'string' && Object.hasOwn(areas, req.area) && (quick || kinds.includes(req.kind)), 'Velg et gyldig tema og en type.');
		const version = req.version ?? '';
		check(version === '' || areas[req.area].versions?.includes(version), 'Velg en gyldig pluginversjon.');
		const title = quick ? null : field(req.title, 110, 'tittelen');
		const text = field(req.text, 4000, 'innlegget');
		const thread = {
			id: ++state.serial, author: user, area: req.area, kind: quick ? 'Kommentar' : req.kind, version, time: now,
			title, text, nonce: req.nonce, followers: [user], votes: [], comments: [],
		};
		state.threads.unshift(thread);
		return thread.id;
	}
	if (req.action === 'read') {
		for (const n of state.notices) {
			if (n.user === user && (!req.thread || n.thread === req.thread) && (req.through == null || n.comment <= req.through)) n.read = true;
		}
		return;
	}
	if (req.action === 'dismiss') {
		check(mod, 'Bare moderatorer kan avslutte saker.');
		state.reports = state.reports.filter(r => r.id !== req.report);
		return;
	}
	const t = state.threads.find(item => item.id === req.thread);
	check(t && (!t.hidden || mod), 'Tråden er ikke tilgjengelig.');
	const post = req.comment ? t.comments.find(c => c.id === req.comment) : t;
	check(post && (!post.hidden || mod), 'Innlegget er ikke tilgjengelig.');
	check(req.enabled === undefined || typeof req.enabled === 'boolean', 'Ugyldig valg.');
	if (req.action === 'moderate') {
		check(mod, 'Bare moderatorer kan skjule innlegg.');
		post.hidden = req.enabled ?? !post.hidden;
		if (post.hidden && post.id === t.solution) delete t.solution;
		if (post.hidden) state.reports = state.reports.filter(r => r.post !== post.id && (t !== post || r.thread !== t.id));
		return;
	}
	check(!t.hidden && !post.hidden, 'Innlegget er skjult.');
	switch (req.action) {
		case 'reply': {
			const target = req.parent && t.comments.find(c => c.id === req.parent && !c.hidden);
			check(!req.parent || target, 'Svaret er ikke lenger tilgjengelig. Fjern henvisningen for å svare i tråden.');
			const text = field(req.text, 4000, 'svaret');
			const c = { id: ++state.serial, time: now, author: user, text, nonce: req.nonce };
			const recipients = new Set(t.followers);
			if (target) {
				c.parent = target.id;
				recipients.add(target.author);
			}
			t.comments.push(c);
			for (const recipient of recipients) {
				if (recipient !== user) state.notices.unshift({ user: recipient, thread: t.id, comment: c.id, read: false });
			}
			return c.id;
		}
		case 'follow':
			setMember(t.followers, user, req.enabled ?? !t.followers.includes(user));
			break;
		case 'vote':
			check(t.kind === 'Forslag', 'Du kan bare stemme på forslag.');
			setMember(t.votes, user, req.enabled ?? !t.votes.includes(user));
			break;
		case 'solve':
			check(post !== t && t.kind === 'Spørsmål', 'Velg et svar på et spørsmål.');
			check(t.author === user || areas[t.area].owner === user || mod, 'Du kan ikke velge løsning her.');
			if (req.enabled ?? t.solution !== post.id) t.solution = post.id;
			else if (t.solution === post.id) delete t.solution;
			break;
		case 'edit':
			check(post.author === user, 'Du kan bare redigere egne innlegg.');
			check(req.original === post.text, 'Innlegget er endret i en annen fane. Kopier teksten din og last inn siden på nytt.');
			if (typeof req.text === 'string' && post.text === req.text.trim()) break;
			post.text = field(req.text, 4000, 'teksten');
			post.edited = now;
			if (t.solution === post.id) delete t.solution;
			break;
		case 'report':
			check(user !== post.author && !mod, 'Du kan ikke rapportere dette innlegget.');
			check(!state.reports.some(r => r.post === post.id && r.user === user), 'Du har allerede rapportert innlegget.');
			state.reports.push({ id: ++state.serial, thread: t.id, post: post.id, user, reason: field(req.reason, 300, 'årsaken') });
			break;
		default: throw new InputError('Ukjent handling.');
	}
}
