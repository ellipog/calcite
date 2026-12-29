import { avatar, icon, landscape, emblem } from './art.js';

import { findTopics, replies, activity, similar } from './topics.mjs';

const $ = query => document.querySelector(query);
const main = $('#main'), dialog = $('#modal');
const groups = { plugins: 'Plugins', guider: 'Guider', utgivelser: 'Utgivelser' };
const tabLabels = { all: 'Alle', waiting: 'Ubesvarte', solved: 'Løste', following: 'Følger', mine: 'Mine' };
const sortLabels = { active: 'Siste aktivitet', newest: 'Nyeste først', answers: 'Flest svar', votes: 'Flest stemmer' };
let expanded, pendingRefresh = false;
const channel = 'BroadcastChannel' in window ? new BroadcastChannel('calcite-forum') : null;
let user = sessionStorage.getItem('account') || 'gustav';
let data, parts, query, area, selected, request = 0, timer;
const esc = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
function content(text) {
	return text.split(/\x60{3}(?:[a-z0-9_-]+)?\n([\s\S]*?)\n?\x60{3}/i).map((part, i) => i % 2 ?
		`<span class="codeblock">${action('copy-code', 'Kopier kode')}<code>${esc(part)}</code></span>` :
		esc(part).replace(/\x60([^\x60\n]+)\x60/g, '<code>$1</code>')).join('');
}
const name = id => data.users[id].name;
const pathOf = id => '/' + data.areas[id].group.toLowerCase() + '/' + id;
const visible = () => data.threads.filter(t => !t.hidden);
const threadOf = id => data.threads.find(t => t.id === id);
const who = (author, t) => `<b>${name(author)}</b>${author === data.areas[t.area].owner ? '<span class="role">Utvikler</span>' : author === 'liv' ? '<span class="role">Moderator</span>' : ''}`;
const version = t => t.version ? ` <span class="version">v${t.version}</span>` : '';
const signedIn = () => user !== 'guest';
const action = (key, label, cls = 'link', attrs = '') => `<button type="button" class="${cls}" data-action="${key}" ${attrs}>${label}</button>`;
const newTopic = () => action('new', icon('plus', 21) + 'Ny tråd', 'primary');
const back = (href, label) => `<a class="back" href="${href}">${icon('back')} ${label}</a>`;

function timeLabel(ts) {
	const min = Math.floor((Date.now() - ts) / 60000);
	return min < 1 ? 'Nå' : min < 60 ? min + ' min' : min < 1440 ? Math.floor(min / 60) + ' t' : Math.floor(min / 1440) + ' d';
}

function when(ts) {
	return `<time datetime="${new Date(ts).toISOString()}" title="${new Date(ts).toLocaleString('nb-NO')}">${timeLabel(ts)}</time>`;
}
function flash(text, error = false) {
	const el = $('#notice');
	el.hidden = false;
	el.textContent = text;
	el.classList.toggle('error', error);
	clearTimeout(timer);
	timer = setTimeout(() => el.hidden = true, error ? 6000 : 3000);
}
function problem(error) {
	const message = error instanceof TypeError ? 'Får ikke kontakt med den lokale serveren. Prøv igjen.' : error.message;
	if (dialog.open) $('.feedback').textContent = message;
	else flash(message, true);
}
async function api(body) {
	const response = await fetch('/api?user=' + user, body ? {
		method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
	} : {});
	const value = await response.json();
	if (!response.ok) throw new Error(value.error);
	return value;
}
function top() {
	const count = data.notices.filter(n => !n.read).length;
	const tab = (id, label) => `<a href="/${id}" ${parts[0] === id ? 'aria-current="page"' : ''}>${label}</a>`;
	$('#top').innerHTML = `<div class="wrap bar">
		<a class="brand" href="/forum"><img src="/mark.svg" width="31" height="31" alt="">calcite</a>
		<nav aria-label="Hovedmeny">${tab('forum', 'Forum')}${Object.entries(groups).map(([id, title]) => tab(id, title)).join('')}</nav>
		<div class="tools">
			<a href="/discord" aria-label="Discord-varsler" title="Simulerte Discord-varsler" class="discord">${icon('discord', 21)} <span>Discord</span></a>
			${user === 'liv' ? `<a href="/moderering" aria-label="Moderering" title="Moderering">${icon('flag', 20)}${data.reports.length || ''}</a>` : ''}
			<a href="/varsler" class="bell" aria-label="Varsler${count ? ', ' + count + ' uleste' : ''}" title="Varsler">${icon('bell', 22)}${count ? `<b>${count}</b>` : ''}</a>
			${action('account', (signedIn() ? avatar(user) + name(user) : icon('user') + 'Logg inn') + icon('down', 15), 'account', 'title="Bytt testbruker"')}
		</div></div>`;
}
function mobileAreas() {
	return `<label class="mobile-areas">${icon('all')}<select id="jump" aria-label="Velg kategori">
		${options([['/forum', 'Alle tråder'], ...Object.entries(groups).map(([id,name]) => ['/forum?gruppe=' + id, name]), ...Object.entries(data.areas).map(([id,a]) => [pathOf(id),a.name])],
			area ? pathOf(area) : query.has('gruppe') ? '/forum?gruppe=' + query.get('gruppe') : '/forum')}</select></label>`;
}
function sidebar() {
	function item(href, symbol, label, count, current) {
		return `<a href="${href}" ${current ? 'aria-current="page"' : ''}>${icon(symbol)}${label}<span>${count}</span></a>`;
	}
	const all = visible();
	const areas = category => Object.entries(data.areas).filter(([, a]) => a.group === category).map(([id, a]) =>
		item(pathOf(id), a.icon, a.name, all.filter(t => t.area === id).length, area === id)).join('');
	const group = (key, symbol) => item('/forum?gruppe=' + key, symbol, groups[key], all.filter(t => data.areas[t.area].group === groups[key]).length, query.get('gruppe') === key);
	return `<aside class="side">
		<section><h2>Kategorier</h2>
		${item('/forum', 'all', 'Alle tråder', all.length, parts[0] === 'forum' && !parts[1] && !query.has('gruppe'))}
		${group('plugins', 'plugins')}${areas('Forum')}${group('guider', 'book')}${group('utgivelser', 'release')}
		</section><section><h2>Plugins</h2>${areas('Plugins')}</section>
		<a class="side-note" href="/discord">${icon('discord', 25)}<div><b>Discord-varsler</b><p>Se hvordan nye tråder vises på Discord.</p></div>${icon('right', 15)}</a>
	</aside>`;
}
function listControls() {
	const tab = query.get('vis') || 'all';
	return `<div class="search">${icon('search', 22)}<input type="search" id="search" aria-label="Søk i tråder og svar" placeholder="Søk i tråder og svar …" maxlength="120" value="${esc(query.get('q') ?? '')}"><kbd>/</kbd></div>
	<div class="filters"><div class="tabs">${Object.entries(tabLabels).filter(([id]) => signedIn() || !['mine', 'following'].includes(id)).map(([id, title]) =>
		action('tab', title, '', `data-tab="${id}" aria-pressed="${tab === id}"`)).join('')}</div>
	${action('filters', icon('sliders', 17) + 'Filter' + '<span id="filterCount"></span>', 'filterButton', 'aria-expanded="false" aria-controls="options"')}</div>
	<div id="options" hidden>
	<label>Type<select id="kindFilter">${options([['','Alle typer'], ...data.kinds, 'Kommentar'], query.get('type'))}</select></label>
	<label>Sorter etter<select id="sortFilter">${options(Object.entries(sortLabels), query.get('sort'))}</select></label>
	${action('reset', 'Nullstill')}</div>
	<div id="resultCount" aria-live="polite"></div>
	${area ? '' : '<h2 class="sr-only">Diskusjoner</h2>'}<section aria-label="Tråder" id="list"></section>`;
}
function highlighted(value) {
	const terms = (query.get('q') || '').toLowerCase().trim().split(/\s+/).filter(Boolean);
	if (!terms.length) return esc(value);
	let out = '', rest = value;
	while (rest) {
		const lower = rest.toLowerCase();
		const match = terms.map(word => ({ word, at: lower.indexOf(word) })).filter(m => m.at >= 0).sort((a, b) => a.at - b.at)[0];
		if (!match) return out + esc(rest);
		const end = match.at + match.word.length;
		out += esc(rest.slice(0, match.at)) + '<mark>' + esc(rest.slice(match.at, end)) + '</mark>';
		rest = rest.slice(end);
	}
	return out;
}
function topicRow({ t, source, excerpt, best }) {
	const n = replies(t).length, open = expanded === t.id;
	const params = new URLSearchParams(query);
	if (area) params.set('trad', t.id);
	const hash = source !== t && best ? '#post-' + source.id : '';
	const href = (area ? pathOf(area) : '/forum/' + t.id) + (params.size ? '?' + params : '') + hash;
	const answered = source !== t;
	const label = open ? 'Lukk' : n ? n + ' svar' : 'Svar';
	const badge = t.solution ? '<span class="solved">' + icon('solved', 15) + 'Løst</span>' : '';
	return `<article class="topic" id="topic-${t.id}">
		<a class="thread-row" href="${esc(href)}">
			${avatar(t.author)}<div class="summary">
			<div class="meta"><strong>${data.areas[t.area].name}${version(t)}</strong><span>${t.kind}</span>${badge}
			${t.kind === 'Forslag' ? '<span>' + t.votes + ' stemme' + (t.votes === 1 ? '' : 'r') + '</span>' : ''}</div>
			<h3>${highlighted(t.title)}</h3>
			${excerpt && !open ? `<p class="excerpt">${answered ? '<b>' + name(source.author) + ' · </b>' : ''}${highlighted(excerpt)}</p>` : ''}
			</div></a>
		<div class="topic-foot">
			<span>${name(t.author)}</span><span class="sep">·</span><span>${n ? 'Siste svar ' : ''}${when(activity(t))}</span>
			${t.following ? '<span class="followed" title="Du følger tråden" aria-label="Du følger tråden" role="img">' + icon('follow', 14) + '</span>' : ''}
			${action('expand', icon('chat', 16) + label + icon('down', 13), 'expand', `data-id="${t.id}" aria-expanded="${open}" aria-controls="inline-${t.id}" aria-label="${label} · ${esc(t.title)}"`)}
		</div>
		<div class="inline" id="inline-${t.id}" ${open ? '' : 'hidden'}>${open ? quickView(t) : ''}</div></article>`;
}
function quickView(t) {
	return `<p>${content(t.text)}</p>
		${replies(t).map(c => `<div class="short-reply">${avatar(c.author)}<div><div class="by">${who(c.author, t)}${c.id === t.solution ? '<strong class="solved">Løsning</strong>' : ''} ${when(c.time)}</div><p>${content(c.text)}</p></div></div>`).join('')}
		${signedIn() ? `<form id="quick" data-thread="${t.id}">
			<textarea name="text" aria-label="Skriv et svar" placeholder="Svar som ${name(user)} …" maxlength="4000" required rows="2">${esc(sessionStorage.getItem(quickKey(t)) || '')}</textarea>
			<div class="between"><a href="/forum/${t.id}">Åpne hele tråden →</a><button class="primary">Send svar</button></div>
		</form>` : action('account', 'Logg inn for å svare')}`;
}
function updateList() {
	const list = findTopics(data, area, groups[query.get('gruppe')], query);
	const count = ['type','sort'].filter(k => query.has(k)).length;
	$('#filterCount').textContent = count ? '(' + count + ')' : '';
	$('#resultCount').textContent = query.get('q') || count ? list.length + ' treff' : '';
	$('#list').innerHTML = list.length ? list.map(topicRow).join('') :
		`<div class="empty"><h3>Ingen tråder å vise</h3><p>${query.get('vis') === 'following' ? 'Velg «Følg» i en tråd for å få beskjed om nye svar.' : 'Prøv et annet søk eller start en ny tråd.'}</p>${action('reset', 'Vis alle tråder')}</div>`;
}
function overview() {
	const group = groups[query.get('gruppe')];
	main.innerHTML = `<div class="hero">
		<canvas id="landscape" width="400" height="135" aria-hidden="true"></canvas>
		<div class="intro"><h1>${group || 'Forum'}</h1><p>Still spørsmål og del erfaringer med andre som bruker Calcite.</p>
		${newTopic()}</div></div>
		<div class="columns"><div>${mobileAreas()}${listControls()}</div>${sidebar()}</div>`;
	landscape();
	updateList();
}
function directory() {
	const title = groups[parts[0]];
	main.innerHTML = `<section class="directory">${back('/forum', 'Hele forumet')}<h1>${title}</h1>
		${Object.entries(data.areas).filter(([, a]) => a.group === title).map(([id, a]) =>
		`<a class="listing" href="${pathOf(id)}"><div class="emblem">${emblem(a.icon)}</div><div><h2>${a.name}</h2>
			<p>${esc(a.description)}</p><strong>${visible().filter(t => t.area === id).length} ${visible().filter(t => t.area === id).length === 1 ? 'tråd' : 'tråder'}</strong>
			</div>${icon('right', 20)}</a>`).join('')}</section>`;
}
const commentKey = () => 'comment-' + user + '-' + area;
function commentBox() {
	if (!signedIn()) return action('account', 'Logg inn for å kommentere', 'link login');
	return `<form id="comment">
		${avatar(user)}
		<textarea id="comment-body" rows="1" name="text" required maxlength="4000" aria-label="Skriv en kommentar" placeholder="Skriv en kommentar …">${esc(sessionStorage.getItem(commentKey()) || '')}</textarea>
		<button class="outline">Kommenter</button>
	</form>`;
}
function areaPage() {
	const a = data.areas[area];
	main.innerHTML = `<div class="crumbs">${back('/' + a.group.toLowerCase(), a.group === 'Forum' ? 'Hele forumet' : a.group)}
		${a.group !== 'Forum' ? '<a class="link" href="/forum">Hele forumet</a>' : ''}</div>
		<section class="project"><div class="emblem">${emblem(a.icon)}</div><div><h1>${a.name}</h1><p>${esc(a.description)}</p>
		${a.owner ? `<div class="by">${avatar(a.owner)} ${name(a.owner)} · Utvikler <select aria-label="Vis diskusjoner for pluginversjon" id="release">${options([['', 'Alle versjoner'], ...a.versions.map((v,i)=>[v,'v'+v+(i ? '' : ' · nyeste')])],query.get('versjon'))}</select></div>` : ''}</div></section>
		<div class="columns"><div><div class="between"><h2>Diskusjoner</h2>${newTopic()}</div>
		${commentBox()}${listControls()}</div>${sidebar()}</div>`;
	updateList();
}

function postView(t, post) {
	const first = t === post;
	const solution = t.solution === post.id;
	const solve = !first && t.kind === 'Spørsmål' && [t.author, data.areas[t.area].owner, 'liv'].includes(user);
	const reported = data.reports.some(r => r.post === post.id);
	const actions = [];
	if (!post.hidden && !t.hidden && signedIn()) {
		if (!first) actions.push(action('respond', icon('reply', 16) + 'Svar'));
		if (solve) actions.push(action('solve', solution ? 'Fjern løsning' : 'Merk som løsning'));
		if (user === post.author) actions.push(action('edit', 'Rediger'));
		else if (user !== 'liv') actions.push(reported ? '<span>Rapportert</span>' : action('report', 'Rapporter'));
	}
	if (user === 'liv') actions.push(action('moderate', post.hidden ? 'Vis igjen' : 'Skjul', 'link danger'));
	const parent = post.parent && replies(t).find(c => c.id === post.parent);
	if (!post.hidden) actions.push(action('permalink', icon('link', 16), 'link', 'aria-label="Kopier lenke til innlegget" title="Kopier lenke til innlegget"'));
	return `<article class="post ${solution ? 'best' : ''}" data-post="${post.id}" id="post-${post.id}">
		${avatar(post.author)}<div><div class="by">${who(post.author, t)}${solution ? '<strong class="solved">' + icon('solved') + 'Løsning</strong>' : ''}
		${post.hidden ? '<span class="danger">Skjult</span>' : ''}${when(post.time)}${post.edited ? '<small>Redigert</small>' : ''}</div>
		${parent ? `<a class="parent" href="#post-${parent.id}">${icon('reply', 15)}<b>${name(parent.author)}</b> ${esc(parent.text.slice(0, 96))}${parent.text.length > 96 ? '…' : ''}</a>` : ''}
		<p>${content(post.text)}</p><div class="actions">${actions.join('')}</div></div></article>`;
}
function threadPage(t) {
	const a = data.areas[t.area];
	const params = new URLSearchParams(query);
	params.delete('trad');
	const backLink = (area ? pathOf(t.area) : '/forum') + (params.size ? '?' + params : '');
	const count = replies(t).length;
	const answer = t.comments.find(c => c.id === t.solution);
	const author = t.author === user;
	const follow = action('follow', icon(t.following ? 'check' : 'follow') + (t.following ? 'Følger' : 'Følg'), 'outline', `aria-pressed="${t.following}"`);
	main.innerHTML = `<div class="crumbs">${back(esc(backLink), area ? a.name : params.size ? 'Tilbake til treffene' : 'Hele forumet')}
		<div class="row">${action('copy', icon('link') + 'Kopier lenke')}${!t.hidden ? follow : ''}</div></div>
	<div class="columns detail"><div>
		<div class="meta"><a href="${pathOf(t.area)}">${a.name}${version(t)}</a><span>${t.kind}</span>
		${t.solution ? '<a class="solved" href="#post-' + t.solution + '">' + icon('check') + 'Løst</a>' : ''}</div>
		<h1>${t.kind === 'Kommentar' ? 'Kommentar om ' + a.name : esc(t.title)}</h1>${postView(t, t)}
		${t.kind === 'Forslag' && !t.hidden ? action('vote', icon('up') + (t.voted ? 'Fjern stemmen' : 'Stem på forslaget') + ' · ' + t.votes, 'outline', `aria-pressed="${t.voted}"`) : ''}
		<h2>${count} svar</h2>
		${answer ? postView(t, answer) : ''}
		${t.comments.filter(c => c !== answer).map(c => postView(t, c)).join('')}
		${t.hidden ? '' : signedIn() ? `<form id="reply">
			<label for="reply-body">Svar som ${name(user)}</label>
			<div id="responding" hidden></div><textarea id="reply-body" name="text" rows="4" maxlength="4000" required placeholder="Skriv en kommentar …">${esc(sessionStorage.getItem(draftKey(t)) || '')}</textarea>
			<div class="between"><small>${author && t.kind === 'Spørsmål' ? 'Du kan merke et svar som løsning.' : 'Bruk `kode` for kommandoer og innstillinger.'}</small>
			<button class="primary">Send svar</button></div></form>` : action('account', 'Logg inn for å svare', 'primary')}
	</div>${sidebar()}</div>`;
	setParent(Number(sessionStorage.getItem('parent-' + draftKey(t))));
}
function setParent(id) {
	const holder = $('#responding');
	if (!holder) return;
	const parent = id && replies(selected).find(c => c.id === id);
	const key = 'parent-' + draftKey(selected);
	if (parent) sessionStorage.setItem(key, String(id));
	else sessionStorage.removeItem(key);
	holder.dataset.id = parent ? id : '';
	holder.hidden = !parent;
	holder.innerHTML = parent ? `<span>Svarer ${name(parent.author)} · ${esc(parent.text.slice(0, 85))}</span>${action('cancel-reply', icon('close'), 'link', 'aria-label="Fjern henvisning"')}` : '';
}
const quickKey = t => 'quick-' + user + '-' + t.id;
const draftKey = t => 'reply-' + user + '-' + t.id;
function discord() {
	const list = visible().sort((a, b) => b.time - a.time || b.id - a.id);
	main.innerHTML = `<div class="directory">${back('/forum', 'Hele forumet')}
	<h1>Discord-varsler</h1><p>Slik kan nye tråder se ut i #forumvarsler. Dette er en lokal forhåndsvisning. Ingen meldinger sendes til Discord.</p>
	<div class="channel">${list.map(t => `<article><img src="/mark.svg" alt="" width="36" height="36"><div><div class="by"><b>Calcite</b><span>APP</span>${when(t.time)}</div>
	<div class="embed"><small>${data.areas[t.area].name}${version(t)} · ${t.kind}</small>
	<h2>${esc(t.title)}</h2><a href="/forum/${t.id}">Åpne tråden i Calcite →</a></div></div></article>`).join('')}</div></div>`;
}
function notifications() {
	main.innerHTML = `<section class="directory">${back('/forum', 'Hele forumet')}<div class="between"><h1>Varsler</h1>
	${data.notices.some(n => !n.read) ? action('read', 'Merk alle som lest') : ''}</div>
	${data.notices.map(n => {
		const t = threadOf(n.thread), c = t.comments.find(c => c.id === n.comment);
		return `<a class="listing" href="/forum/${t.id}#post-${c.id}">${avatar(c.author)}<div>
		<div class="by">${n.read ? '' : '<strong>Nytt</strong>'}${name(c.author)} svarte i ${data.areas[t.area].name} ${when(c.time)}</div>
		<h2>${esc(t.title)}</h2><p>${esc(c.text.slice(0, 160))}</p></div>${icon('right')}</a>`;
	}).join('') || '<p>Du får et varsel når noen svarer i en tråd du følger.</p>'}
	${signedIn() ? '<a class="link" href="/forum?vis=following">Se tråder du følger</a>' : action('account', 'Logg inn')}
	</section>`;
}
function moderation() {
	const hidden = data.threads.filter(t => t.hidden || t.comments.some(c => c.hidden));
	main.innerHTML = `<section class="directory">${back('/forum', 'Hele forumet')}<h1>Moderering</h1><h2>Rapporter</h2>
	${data.reports.map(r => `<section class="report"><a href="/forum/${r.thread}#post-${r.post}">${esc(threadOf(r.thread).title)}</a>
	<p>${name(r.user)} · ${esc(r.reason)}</p>${action('dismiss', 'Avslutt saken', 'link', 'data-report="' + r.id + '"')}</section>`).join('') || '<p>Ingen ubehandlede rapporter.</p>'}
	<h2>Skjulte innlegg</h2>${hidden.map(t => `<a class="report" href="/forum/${t.id}">${esc(t.title)}</a>`).join('') || '<p>Ingen skjulte innlegg.</p>'}</section>`;
}

function render() {
	parts = location.pathname.split('/').filter(Boolean);
	parts[0] ||= 'forum';
	query = new URLSearchParams(location.search);
	if (!Object.hasOwn(groups, query.get('gruppe')) || parts[0] !== 'forum' || Object.hasOwn(data.areas, parts[1])) query.delete('gruppe');
	if (!Object.hasOwn(tabLabels,query.get('vis')) || (!signedIn() && ['mine','following'].includes(query.get('vis')))) query.delete('vis');
	if (![...data.kinds,'Kommentar'].includes(query.get('type'))) query.delete('type');
	if (!Object.hasOwn(sortLabels,query.get('sort'))) query.delete('sort');
	if (query.has('q')) query.set('q',query.get('q').slice(0,120));
	area = Object.hasOwn(data.areas, parts[1]) && pathOf(parts[1]) === '/' + parts.join('/') ? parts[1] : null;
	if (!data.areas[area]?.versions?.includes(query.get('versjon'))) query.delete('versjon');
	const id = area ? query.get('trad') : parts[0] === 'forum' ? parts[1] : null;
	selected = id && threadOf(Number(id));
	top();
	if (selected && (!area || area === selected.area)) threadPage(selected);
	else if (area && !id) areaPage();
	else if (parts.length === 1 && parts[0] === 'forum') overview();
	else if (parts.length === 1 && Object.hasOwn(groups, parts[0])) directory();
	else if (parts[0] === 'discord') discord();
	else if (parts[0] === 'varsler') notifications();
	else if (parts[0] === 'moderering' && user === 'liv') moderation();
	else main.innerHTML = '<div class="empty"><h1>Ikke tilgjengelig</h1><p>Siden finnes ikke eller er skjult for denne brukeren.</p><a class="link" href="/forum">Til forumet</a></div>';
	document.title = $('h1').textContent + ' · Calcite';
	highlightLinkedPost(false);
}

function options(items, chosen) {
	return items.map(item => {
		const [value, label] = Array.isArray(item) ? item : [item, item];
		return `<option value="${esc(value)}" ${value === chosen ? 'selected' : ''}>${esc(label)}</option>`;
	}).join('');
}
function modal(title, body) {
	dialog.innerHTML = `<div class="between"><h2 id="modal-title">${title}</h2>${action('close', icon('close', 23), 'close', 'aria-label="Lukk"')}</div>
		${body}<div class="feedback" role="alert"></div>`;
	dialog.showModal();
}
function accounts() {
	modal('Bytt testbruker', `<p>Bytt rolle for å prøve begge sider av en diskusjon. Valget gjelder denne fanen.</p>
	<div class="accounts">${Object.entries(data.users).map(([id, u]) =>
		action('switch', avatar(id) + `<b>${u.name}</b><span>${u.role}</span>${id === user ? icon('check') : ''}`, '', 'data-user="' + id + '"')).join('')}
	${action('switch', icon('user', 28) + '<b>Gjest</b><span>Kun lesing</span>' + (user === 'guest' ? icon('check') : ''), '', 'data-user="guest"')}</div>
	<small>Innloggingen er simulert. Eik er utvikler for alle tre plugins.</small>`);
}
const composerKey = () => 'new-' + user + '-' + (area || query.get('gruppe') || 'forum');
function composer() {
	const draft = JSON.parse(sessionStorage.getItem(composerKey()) || '{}');
	const group = groups[query.get('gruppe')];
	const items = Object.entries(data.areas).filter(([, a]) => !group || group === a.group);
	const target = draft.area || area || (group ? items[0][0] : 'generelt');
	modal('Ny tråd', `<form id="create">
	<div class="fields"><label>Tema<select name="area">${options(items.map(([id, a]) => [id, a.name]), target)}</select></label>
	<label>Type<select name="kind">${options(data.kinds, draft.kind || query.get('type'))}</select></label>
	<label id="versionLabel">Pluginversjon<select name="version"></select></label></div>
	<label>Tittel<input name="title" maxlength="110" required autofocus placeholder="Hva vil du diskutere?" value="${esc(draft.title || '')}"></label>
	<label>Innlegg<textarea name="text" rows="6" maxlength="4000" required placeholder="Beskriv spørsmålet eller ideen din …">${esc(draft.text || '')}</textarea></label>
	<div class="similar" hidden></div>
	<div class="between"><small>Utkastet lagres i denne fanen for ${name(user)}.</small><button class="primary">Opprett tråd</button></div>
	</form>`);
	const form = $('#create');
	function versions(chosen) {
		const items = data.areas[form.elements.area.value].versions;
		$('#versionLabel').hidden = !items;
		form.elements.version.innerHTML = items ? options([...items, ['', 'Alle versjoner']], chosen) : '';
	}
	versions(draft.version ?? query.get('versjon'));
	form.elements.area.onchange = () => { versions(); save(); };
	function save() { sessionStorage.setItem(composerKey(), JSON.stringify(Object.fromEntries(new FormData(form)))); }
	function related() {
		const matches = similar(data.threads, form.elements.area.value, form.elements.title.value);
		const panel = $('.similar');
		panel.hidden = !matches.length;
		panel.innerHTML = '<b>Lignende tråder</b>' + matches.map(t =>
			`<a href="/forum/${t.id}" target="_blank" rel="noopener">${t.solution ? '✓ ' : ''}${esc(t.title)} ↗</a>`).join('');
	}
	related();
	form.oninput = () => { save(); related(); };
	form.onchange = save;
}
function changePost(key, comment) {
	const edit = key === 'edit';
	const post = comment ? selected.comments.find(c => c.id === comment) : selected;
	modal(edit ? 'Rediger innlegg' : 'Rapporter innlegg', `<form id="${key}" data-comment="${comment}">
	<label>${edit ? 'Tekst' : 'Hva vil du melde fra om?'}<textarea name="${edit ? 'text' : 'reason'}" rows="5" maxlength="${edit ? 4000 : 300}" required autofocus>${edit ? esc(post.text) : ''}</textarea></label>
	<div class="between"><small>${edit ? (post.id === selected.solution ? 'Når du lagrer, fjernes markeringen som løsning.' : 'Innlegget merkes som redigert.') : 'Bare testmoderatoren ser rapporten din.'}</small>
	<button class="primary">${edit ? 'Lagre' : 'Send rapport'}</button></div></form>`);
}
function filter(key, value) {
	if (value) query.set(key, value);
	else query.delete(key);
	history.replaceState(null, '', location.pathname + (query.size ? '?' + query : ''));
	updateList();
}
function mutating(on) {
	for (const element of document.querySelectorAll('button,form input,form textarea,form select')) element.disabled = on;
}
let busy = false;
function submission(body, inline) {
	const key = body.action === 'create' ? composerKey() : body.action === 'comment' ? commentKey() :
		body.action === 'reply' ? (inline ? quickKey : draftKey)({ id: body.thread }) : null;
	if (!key) return;
	const pending = 'sending-' + key;
	const previous = JSON.parse(sessionStorage.getItem(pending) || 'null');
	const snapshot = JSON.stringify(body);
	body.nonce = previous?.snapshot === snapshot ? previous.nonce : crypto.randomUUID();
	sessionStorage.setItem(pending, JSON.stringify({ snapshot, nonce: body.nonce }));
	return () => {
		sessionStorage.removeItem(key);
		sessionStorage.removeItem(pending);
		sessionStorage.removeItem('parent-' + key);
	};
}
async function change(body, inline = false) {
	if (busy) return;
	busy = true;
	request++;
	mutating(true);
	try {
		const done = submission(body, inline);
		const next = await api(body);
		done?.();
		if (dialog.open) dialog.close();
		channel?.postMessage('updated');
		pendingRefresh = false;
		if (body.action === 'create') {
			sessionStorage.setItem('flash', 'Tråden er opprettet.');
			location.assign(area === body.area ? pathOf(area) + '?trad=' + next.result : '/forum/' + next.result);
			return;
		}
		data = next;
		if (body.action === 'comment') history.replaceState(null, '', pathOf(area) + (body.version ? '?versjon=' + body.version : ''));
		if (inline && !findTopics(data, area, groups[query.get('gruppe')], query).some(x => x.t.id === body.thread)) {
			sessionStorage.setItem('flash', 'Svaret er lagt til.');
			location.assign('/forum/' + body.thread + '#post-' + next.result);
			return;
		}
		const oldY = window.scrollY;
		render();
		const goTo = body.action === 'reply' ? next.result : body.comment;
		const target = inline ? $('#inline-' + body.thread) : goTo ? $('#post-' + goTo) :
			body.action === 'comment' ? $('#topic-' + next.result) : null;
		if (target) target.scrollIntoView({ block: 'nearest' });
		else window.scrollTo(0, oldY);
		const messages = {
			comment: 'Kommentaren vises også i forumet.', reply: 'Svaret er lagt til.', report: 'Rapporten er sendt til testmoderatoren.', edit: 'Endringene er lagret.',
			follow: selected?.following ? 'Du får varsel om nye svar.' : 'Du følger ikke lenger tråden.',
			vote: selected?.voted ? 'Stemmen er registrert.' : 'Stemmen er fjernet.',
			solve: selected?.solution ? 'Løsningen er merket.' : 'Markeringen er fjernet.',
			moderate: 'Visningen er oppdatert.', dismiss: 'Saken er avsluttet.', read: 'Varslene er lest.',
		};
		flash(messages[body.action]);
	} catch (error) { problem(error); }
	finally { busy = false; mutating(false); }
}
document.addEventListener('submit', event => {
	event.preventDefault();
	const form = event.target;
	const body = { action: form.id, ...Object.fromEntries(new FormData(form)) };
	for (const input of form.querySelectorAll('[required]')) {
		if (!input.value.trim()) {
			input.focus();
			problem(new Error('Skriv inn tekst før du sender.'));
			return;
		}
	}
	if (form.id === 'quick') {
		body.action = 'reply';
		body.thread = Number(form.dataset.thread);
	} else if (form.id === 'comment') { body.area = area; body.version = query.get('versjon') || ''; }
	else if (form.id !== 'create') body.thread = selected.id;
	if (form.dataset.comment) body.comment = Number(form.dataset.comment);
	if (form.id === 'edit') body.original = (body.comment ? selected.comments.find(c => c.id === body.comment) : selected).text;
	if (form.id === 'reply') body.parent = Number($('#responding').dataset.id);
	change(body, form.id === 'quick');
});
document.addEventListener('click', async event => {
	const button = event.target.closest('[data-action]');
	if (!button || busy) return;
	const key = button.dataset.action;
	const post = Number(button.closest('[data-post]')?.dataset.post);
	const comment = post && post !== selected?.id ? post : 0;
	switch (key) {
		case 'close': return dialog.close();
		case 'account': if (data) accounts(); else location.reload(); return;
		case 'filters': {
			const details = $('#options');
			details.hidden = !details.hidden;
			button.setAttribute('aria-expanded', !details.hidden);
			return;
		}
		case 'expand': {
			const id = Number(button.dataset.id);
			const y = button.getBoundingClientRect().top;
			expanded = expanded === id ? null : id;
			updateList();
			const next = $('[data-id="' + id + '"]');
			next.focus({ preventScroll: true });
			window.scrollBy(0, next.getBoundingClientRect().top - y);
			if (expanded) $('#inline-' + id).scrollIntoView({ block:'nearest' });
			return;
		}
		case 'respond': case 'cancel-reply':
			setParent(key === 'respond' ? comment : 0);
			$('#reply-body').focus();
			$('#reply').scrollIntoView({ block: 'nearest' });
			return;
		case 'switch':
			sessionStorage.setItem('account', button.dataset.user);
			if (parts[0] === 'moderering' && button.dataset.user !== 'liv') location.assign('/forum');
			else location.reload();
			return;
		case 'tab':
			for (const el of document.querySelectorAll('[data-tab]')) el.setAttribute('aria-pressed', el === button);
			return filter('vis', button.dataset.tab === 'all' ? null : button.dataset.tab);
		case 'reset':
			for (const key of ['q', 'vis', 'type', 'versjon', 'sort']) query.delete(key);
			history.replaceState(null, '', location.pathname + (query.size ? '?' + query : ''));
			render();
			return;
		case 'copy-code': {
			const code = button.nextElementSibling.textContent;
			try { await navigator.clipboard.writeText(code); flash('Koden er kopiert.'); }
			catch { modal('Kopier kode', `<textarea aria-label="Kode" readonly>${esc(code)}</textarea>`); $('dialog textarea').select(); }
			return;
		}
		case 'copy': case 'permalink': {
			const link = location.origin + '/forum/' + selected.id + (key === 'permalink' ? '#post-' + post : '');
			try { await navigator.clipboard.writeText(link); flash('Lenken er kopiert.'); }
			catch { modal('Kopier lenke', `<input readonly aria-label="Lenke" value="${link}">`); $('dialog input').select(); }
			return;
		}
		case 'retry': return location.reload();
	}
	if (!signedIn()) return accounts();
	switch (key) {
		case 'new': return composer();
		case 'edit': case 'report': return changePost(key, comment);
		case 'dismiss': return change({ action: key, report: Number(button.dataset.report) });
		case 'read':
			return change({ action: key, through: data.notices[0]?.comment });
		case 'follow': case 'solve': case 'vote': case 'moderate': {
			const shown = comment ? selected.comments.find(c => c.id === comment) : selected;
			const enabled = { follow: !selected.following, vote: !selected.voted, solve: selected.solution !== post, moderate: !shown.hidden };
			return change({ action: key, thread: selected.id, comment, enabled: enabled[key] });
		}
	}
});
document.addEventListener('input', event => {
	if (event.target.form?.id === 'quick') sessionStorage.setItem(quickKey({ id: event.target.form.dataset.thread }), event.target.value);
	if (event.target.id === 'search') filter('q', event.target.value);
	if (event.target.id === 'reply-body') sessionStorage.setItem(draftKey(selected), event.target.value);
	if (event.target.id === 'comment-body') sessionStorage.setItem(commentKey(), event.target.value);
});
document.addEventListener('change', event => {
	const { id, value } = event.target;
	if (id === 'jump') location.assign(value);
	if (id === 'kindFilter') filter('type', value);
	if (id === 'release') filter('versjon', value);
	if (id === 'sortFilter') filter('sort', value === 'active' ? null : value);
});
document.addEventListener('keydown', event => {
	if ((event.ctrlKey || event.metaKey) && event.key === 'Enter' && event.target.form && !event.isComposing) {
		event.preventDefault();
		if (!busy) event.target.form.requestSubmit();
	}
	if (event.key === '/' && !dialog.open && !event.target.matches('textarea,input,select') && $('#search')) {
		event.preventDefault();
		$('#search').focus();
	}
});

function editing() {
	return dialog.open || document.activeElement?.matches('input,textarea,select') || !!window.getSelection()?.toString();
}
function highlightLinkedPost(scroll) {
	document.querySelector('.linked-post')?.classList.remove('linked-post');
	if (!location.hash.startsWith('#post-')) return;
	const post = document.getElementById(location.hash.slice(1));
	if (!post) return;
	post.classList.add('linked-post');
	if (scroll) post.scrollIntoView({ block: 'center' });
}
window.addEventListener('hashchange', () => highlightLinkedPost(true));

async function load(initial) {
	if (busy) return;
	if (!initial && editing()) { pendingRefresh = true; return; }
	const token = ++request;
	try {
		let current = await api();
		if (token !== request) return;
		if (!initial && editing()) { pendingRefresh = true; return; }
		const direct = location.pathname.match(/^\/forum\/(\d+)\/?$/);
		const id = Number(direct?.[1] || new URLSearchParams(location.search).get('trad'));
		const open = current.threads.find(t => t.id === id);
		const expected = open && '/' + current.areas[open.area].group.toLowerCase() + '/' + open.area;
		if ((direct || location.pathname === expected) && current.notices.some(n => !n.read && n.thread === id)) {
			current = await api({ action: 'read', thread: id, through: current.notices[0].comment });
			channel?.postMessage('updated');
		}
		if (token !== request) return;
		if (!initial && editing()) { pendingRefresh = true; return; }
		pendingRefresh = false;
		if (!initial && JSON.stringify(current) === JSON.stringify(data)) return;
		const showOptions = $('#options')?.hidden === false;
		data = current;
		render();
		if (showOptions && $('#options')) $('[data-action=filters]').click();
		if (initial) {
			highlightLinkedPost(true);
			const message = sessionStorage.getItem('flash');
			if (message) { sessionStorage.removeItem('flash'); flash(message); }
		}
	} catch (error) {
		if (initial) main.innerHTML = '<div class="empty"><h1>Fikk ikke hentet forumet</h1>' + action('retry', 'Prøv igjen') + '</div>';
		problem(error);
	}
}
if (channel) channel.onmessage = () => {
	if (document.hidden || busy) pendingRefresh = true;
	else load(false);
};
window.addEventListener('pageshow', e => {
	if (!e.persisted) return;
	if (user !== (sessionStorage.getItem('account') || 'gustav')) location.reload();
	else load(false);
});
window.addEventListener('focus', () => { if (data) load(false); });
document.addEventListener('visibilitychange', () => { if (pendingRefresh && !document.hidden) load(false); });
document.addEventListener('focusout', () => {
	if (pendingRefresh) setTimeout(() => { if (pendingRefresh && !busy && !editing()) load(false); }, 250);
});
setInterval(() => {
	if (document.hidden) return;
	for (const el of document.querySelectorAll('time[datetime]')) el.textContent = timeLabel(Date.parse(el.dateTime));
}, 30000);
load(true);
