const { plugins, ports, MC, TARGETS, BADGES, CAPS, latest, badgesOf, mcVersions, date, size, nameOf, esc } = STORE;
const main = document.querySelector('main');
const layout = document.body.dataset.layout;
const gallery = layout === 'b', storefront = layout === 'store';
const layouts = { store: 'Plugin store', b: 'Gallery' };
const site = 'https://calcitemc.com';
const dark = matchMedia('(prefers-color-scheme: dark)');
const downloads = {
	pillowferry: 24512, snailpress: 18327, puddleswap: 14854, hedgejury: 11800, mothmail: 9600, cloudcustoms: 7302,
	hatsenate: 6503, whalefall: 6050, pulseplum: 5221, stormsocket: 3800, benchgossip: 3012,
	quartzchoir: 2339, moonballot: 1800, foldling: 500, frostfolio: 10671, sparetuesday: 5100, napline: 6728, brothclock: 3934,
};
const figures = {
	play: 'M5 2L21 12L5 22Z',
	save: 'M5 2H19V22L12 17L5 22ZM7 4V18L12 14.5L17 18V4Z',
	saved: 'M5 2H19V22L12 17L5 22Z',
	search: 'M2 5H4V3H6V1H14V3H16V5H18V13H16V15H18V17H20V19H22V22H19V20H17V18H15V16H13V17H6V15H4V13H2ZM5 6V12H7V14H13V12H15V6H13V4H7V6Z',
	arrow: 'M2 11H17L10 4H14L22 12L14 20H10L17 13H2Z',
	back: 'M22 11H7L14 4H10L2 12L10 20H14L7 13H22Z',
	down: 'M3 7H6L12 13L18 7H21L12 16Z',
	download: 'M11 2H13V13L17 9H20L12 17L4 9H7L11 13ZM3 16H5V20H19V16H21V22H3Z',
	time: 'M7 2H17V4H20V7H22V17H20V20H17V22H7V20H4V17H2V7H4V4H7ZM7 4V6H5V8H4V16H6V18H8V20H16V18H18V16H20V8H18V6H16V4ZM11 6H13V11H17V13H11Z',
	shield: 'M3 5L12 2L21 5V13L18 18L12 22L6 18L3 13ZM5 7V12L8 17L12 19L16 17L19 12V7L12 4ZM7 11L11 15L17 9L16 8L11 12L8 10Z',
	tag: 'M2 3H13L23 13L13 23L2 12ZM4 5V11L13 20L20 13L12 5ZM7 7H10V10H7Z',
	grid: 'M3 3H10V10H3ZM14 3H21V10H14ZM3 14H10V21H3ZM14 14H21V21H14Z',
	filter: 'M2 6H6V4H9V6H22V8H9V10H6V8H2ZM2 16H15V14H18V16H22V18H18V20H15V18H2Z',
	theme: 'M7 2H17V4H20V7H22V17H20V20H17V22H7V20H4V17H2V7H4V4H7ZM12 4V20H16V18H18V16H20V8H18V6H16V4Z',
	discord: 'M20.32 4.37a19.8 19.8 0 0 0-4.89-1.52l-.69 1.29a18.5 18.5 0 0 0-5.48 0l-.7-1.29a19.7 19.7 0 0 0-4.89 1.52C.53 9.05-.32 13.58.1 18.11a19.8 19.8 0 0 0 6.08 3.03l1.23-2.02a12 12 0 0 1-1.96-1l.45-.36a14.4 14.4 0 0 0 12.2 0l.45.36a12 12 0 0 1-1.96 1l1.23 2.02a19.8 19.8 0 0 0 6.08-3.03c.5-5.18-.84-9.68-3.58-13.74ZM8 15.33a2.16 2.42 0 1 0 0-4.84 2.16 2.42 0 1 0 0 4.84Zm8 0a2.16 2.42 0 1 0 0-4.84 2.16 2.42 0 1 0 0 4.84Z',
};
const icon = (name, n = 16) => `<svg aria-hidden="true" width="${n}" height="${n}" viewBox="0 0 24 24" fill="currentColor"><path fill-rule="evenodd" d="${figures[name]}"/></svg>`;
const art = (p, wide = false) => Publisher.art(p, wide);
const link = (href, text) => `<a class="link" href="${href}" target="_blank" rel="noopener">${text} &#8599;</a>`;
const count = n => n >= 1000 ? `${+(n/1000).toFixed(1)}k` : n;
const age = r => {
	const days = (Date.parse(STORE.today) - Date.parse(r.date)) / 86400000;
	return `${days} day${days === 1 ? '' : 's'} ago`;
};
const state = { query: '', sort: storefront ? 'auto' : 'popular', filters: {}, expanded: false };
let tab, project, release, lastTab, listScroll = 0;
const isPort = () => tab === 'ports';
const catalogue = () => isPort() ? ports : plugins;
const filterCount = () => Object.values(state.filters).flat().length;
const paths = () => Object.entries(layouts).map(([key, name]) =>
	`<a href="/${key === 'store' ? '' : key+'/'}${location.hash}" title="${name}" ${key === layout ? 'aria-current="page"' : ''}>${key === 'store' ? 'Store' : key.toUpperCase()}</a>`).join('');

function theme(value) {
	document.documentElement.dataset.theme = value;
	Art.paint();
}
theme(document.documentElement.dataset.theme || localStorage.storeTheme || (dark.matches ? 'dark' : 'light'));
function header() {
	const nav = { Docs: '/docs', Benchmarks: '/benchmarks', Plugins: '', Download: '/download' };
	document.querySelector('#site').innerHTML = `
		<a class="brand" href="${site}/"><canvas aria-hidden="true" class="mark" width="24" height="24"></canvas>calcite</a>
		${storefront ? '' : `<nav class="switch" aria-label="Prototypes">${paths()}</nav>`}
		<nav id="nav" aria-label="Site">
			${Object.entries(nav).map(([text, url]) => `<a ${url ? `href="${site}${url}"` : 'href="#/plugins" aria-current="page"'}><span>${text}</span></a>`).join('')}
			<a class="btn" href="https://github.com/ellipog/calcite">GitHub &#8599;</a>
		</nav>
		<a class="btn discord" href="${site}/discord" aria-label="Discord">${icon('discord', 18)}<span>Discord</span></a>
		<button class="btn" id="theme" title="Switch theme" aria-label="Switch theme">${icon('theme', 17)}</button>
		<button class="btn" id="menu" aria-controls="nav" aria-expanded="false">menu</button>`;
}
function tabs() {
	return `<nav class="tabs" aria-label="Directory sections">
		<a href="#/plugins" ${isPort() ? '' : 'aria-current="page"'}>Plugins <small>${plugins.length}</small></a>
		<a href="#/ports" ${isPort() ? 'aria-current="page"' : ''}>Mod Ports <small>${ports.length}</small></a>
	</nav>`;
}
function search() {
	return `<label class="search">${icon('search', 22)}<input aria-label="Search" type="search" placeholder="Search ${isPort() ? 'mod ports' : 'plugins'}" value="${esc(state.query)}">${storefront ? '<output aria-live="polite"></output>' : ''}<kbd>/</kbd></label>`;
}
function select(key, label, pairs, current) {
	return `<label class="select"><select aria-label="${label}" data-select="${key}">${pairs.map(([v, t]) =>
		`<option value="${v}" ${current === v ? 'selected' : ''}>${t}</option>`).join('')}</select>${icon('down', 14)}</label>`;
}
function sort() {
	const options = [['popular', 'Most downloaded'], ['updated', 'Recently updated'], ['name', 'Name (A-Z)']];
	if (storefront) options.unshift(['auto', state.query.trim() ? 'Best match' : 'Trending']);
	return select('sort', 'Sort by', options, state.sort);
}
function facets() {
	return {
		category: ['Category', [...new Set(catalogue().map(p => p.category))].sort().map(v => [v, v])],
		...(storefront ? Storefront.tagOptions() : {}),
		mc: ['Minecraft version', MC.map(m => [m.v, m.v])],
		trust: ['Trust', Object.keys(BADGES).map(v => [v, v])],
		target: ['Platform', TARGETS.map(t => [t.key, t.label])],
	};
}
function match(p) {
	const r = latest(p), { category = [], mc = [], trust = [], target = [] } = state.filters;
	const q = state.query.trim().toLowerCase();
	const tags = storefront ? Storefront.tags(p) : [];
	if (storefront && state.filters.saved && !Storefront.saved.has(p.id)) return false;
	if (!storefront && q && ![p.name, Publisher.get(p).summary, p.publisher.name, p.category, ...(p.port?.authors || [])].join(' ').toLowerCase().includes(q)) return false;
	if (state.filters.tag?.length && !state.filters.tag.every(t => tags.includes(t))) return false;
	if (category.length && !category.includes(p.category)) return false;
	if (mc.length && !mcVersions(r).some(v => mc.includes(v))) return false;
	// Native builds take priority on a matching platform. WASM is the fallback.
	const builds = target.length ? target.map(t => r.targets[t] || r.targets['plugin.wasm']) : Object.values(r.targets);
	return builds.some(b => b && (!trust.length || trust.includes(b)));
}
function results() {
	const by = {
		popular: (a, b) => downloads[b.id] - downloads[a.id],
		updated: (a, b) => latest(b).date.localeCompare(latest(a).date),
		name: (a, b) => a.name.localeCompare(b.name),
	};
	const list = catalogue().filter(match);
	return storefront ? Discovery.rank(list,state.query,by[state.sort]) : list.sort(by[state.sort]);
}
function filters() {
	return `<div class="facets" ${state.expanded ? 'data-open' : ''}>
		<div class="filter-title"><h2>Filters</h2><button class="link" data-reset ${filterCount() ? '' : 'hidden'}>Clear</button></div>
		${Object.entries(facets()).map(([key, [title, choices]]) => `<details open><summary>${title}${icon('down',14)}</summary>
			${choices.map(([v, name]) => `<label><input type="checkbox" name="${key}" value="${v}" ${state.filters[key]?.includes(v) ? 'checked' : ''}>${name}</label>`).join('')}
		</details>`).join('')}
	</div>`;
}
function filterButton() {
	if (storefront) return `<button class="btn filters" aria-expanded="${state.expanded}" aria-controls="store-filters">${icon('filter')}Filters</button>`;
	return `<button class="btn filters" aria-expanded="${state.expanded}">${icon('filter')}Filters${filterCount() ? ` (${filterCount()})` : ''}</button>`;
}
function status(p) {
	return p.port ? p.port.status === 'confirmed_official' ? 'Confirmed official' : 'Unofficial' : '';
}
function meta(p, r) {
	const list = p.port ? [status(p), ...new Set(r.compatibility.map(c => c.players.loader || 'No client install'))] : badgesOf(r);
	return `<div class="meta"><span>${icon('tag')}${p.category}</span>${list.map((v, i) => `<span>${i === 0 || !p.port ? icon('shield') : ''}${v}</span>`).join('')}</div>`;
}
function item(p) {
	const r = latest(p), dl = count(downloads[p.id]);
	const summary = esc(Publisher.get(p).summary);
	const start = `<a class="item" href="#/${tab}/${p.id}">`;
	if (storefront) return Storefront.card(p);
	if (gallery) return `${start}${Publisher.banner(p)}<div class="card-info">
		<div class="name"><h2>${p.name}</h2>${icon('arrow', 22)}</div>
		<p>${summary}</p>
		<div class="card-data"><span>${status(p) || p.category}</span><span>${icon('download')}${dl}</span></div>
	</div></a>`;
	return `${start}${art(p)}<div class="item-info">
		<div class="name"><h2>${p.name}</h2><span>by ${p.publisher.name}</span></div>
		<p>${summary}</p>${meta(p, r)}
	</div><div class="stats"><span title="${downloads[p.id]} downloads">${icon('download')}${dl}</span>
		<time datetime="${r.date}">${icon('time')}${age(r)}</time></div>${icon('arrow', 21)}</a>`;
}
function empty() {
	if (storefront && state.filters.saved && !catalogue().some(p => Storefront.saved.has(p.id))) {
		return `<div class="empty"><h2>No saved ${isPort() ? 'Mod Ports' : 'plugins'}</h2><button class="btn" data-reset="all">Browse all</button></div>`;
	}
	return `<div class="empty"><h2>No ${isPort() ? 'ports' : 'plugins'} found</h2><button class="btn" data-reset="all">Clear search and filters</button></div>`;
}
function listing(list) {
	return list.length ? list.map(item).join('') : empty();
}
function browse() {
	const list = results();
	if (storefront) return Storefront.home(list);
	const head = `<div class="page-head"><h1>Plugin store</h1>${search()}</div>`;
	if (gallery) {
		const fields = Object.entries(facets()).map(([key, [title, choices]]) =>
			select(key, title, [['', title], ...choices], state.filters[key]?.[0] || '')).join('');
		return `${head}<div class="bar">${tabs()}${filterButton()}${sort()}</div>
			<div class="fields" ${state.expanded ? 'data-open' : ''}>${fields}
			<button class="link" data-reset ${filterCount() ? '' : 'hidden'}>Clear</button></div>
			<div id="results" aria-live="polite">${listing(list)}</div>`;
	}
	return `${head}<div class="bar">${tabs()}${filterButton()}${sort()}</div>
		<div class="directory">${filters()}<div id="results" aria-live="polite">${listing(list)}</div></div>`;
}

function rows(p, r) {
	const dependencies = deps => Object.entries(deps).map(([id, v]) => `${nameOf(id)} ${v}`).join(', ') || 'None';
	if (!p.port) return `<div class="compat"><b>Minecraft</b><b>Calcite</b><b>Server dependencies</b>
		${r.compatibility.map(c => `<span>${c.mc_version}</span><span>${c.server.calcite_version}</span><span>${dependencies(c.server.dependencies)}</span>`).join('')}</div>`;
	return r.compatibility.map(({ mc_version, protocol, server, players }) => `
		<div class="pair">
			<section><h3>Server owner</h3><ul><li>${p.name} ${r.version}</li><li>Calcite ${server.calcite_version}</li>
				<li>Minecraft ${mc_version} (protocol ${protocol})</li><li>Dependencies: ${dependencies(server.dependencies)}</li></ul></section>
			<section><h3>Players</h3>${players === 'no_client_install' ? '<p>No client install</p>' : `<ul>
				<li>${p.port.project_page ? link(p.port.project_page, players.mod) : esc(players.mod)} ${players.mod_version}</li><li>Minecraft ${mc_version}</li>
				<li>${players.loader} ${players.loader_version}</li><li>Dependencies: ${dependencies(players.dependencies)}</li></ul>`}</section>
		</div>`).join('');
}
function consoleCommand(cmd, arg) {
	return `<div class="command"><code>${cmd} <span>${arg}</span></code><button class="btn" data-copy="${cmd} ${arg}" aria-label="Copy ${cmd} command">copy</button></div>`;
}
function install(p, r) {
	return `<section class="install">
		<div class="release"><h2>Server console</h2>${select('version', 'Plugin version', p.releases.map(x => [x.version, `v${x.version}`]), r.version)}</div>
		<h3>Install</h3>${consoleCommand('/plugin install', `${p.id}@${r.version}`)}
		<details class="update-all"><summary>Update all plugins ${icon('down',14)}</summary>${consoleCommand('/update', '--plugins')}</details>
		<p class="note">Preview only. Installs and updates aren’t live.</p>
	</section>`;
}
function trust(p, r) {
	const builds = badgesOf(r);
	return `<section><h2>Trust</h2>${builds.map(b => `<div class="trust"><h3>${icon('shield', 18)}${b}</h3>
		<p>${BADGES[b].means}</p><small>${TARGETS.filter(t => r.targets[t.key] === b).map(t => t.label).join(' &middot; ')}</small></div>`).join('')}
		${builds.some(b => b !== 'WASM Sandboxed') ? `<p>To load native code, add <code>${p.id}</code> to <code>trusted-plugins</code> only if you trust this binary.</p>` : ''}
		${p.submission === 'byo_ci' ? `<div class="trust"><h3>${icon('shield',18)}Verified CI Build</h3><p>The directory verified the source commit and build workflow.</p></div>` : ''}
	</section><section><h2>Capabilities</h2><ul>${p.capabilities.map(k =>
		`<li>${CAPS[k].label}${CAPS[k].grant && r.targets['plugin.wasm'] ? ' (grant required for WASM)' : ''}</li>`).join('')}</ul></section>`;
}
function example(p) {
	if (!gallery || !p.chat?.length) return '';
	return `<div class="example">${p.chat.map(([kind, ...parts]) => {
		const line = parts.length === 1 ? parts[0] : `${parts.slice(0, -1).join(' ')}: ${parts.at(-1)}`;
		return `<code class="${kind === 'cmd' ? 'cmd-line' : ''}">${esc(line)}</code>`;
	}).join('')}</div>`;
}
function compatibility(p,r) {
	return `<h2>${p.port ? 'Requirements' : 'Compatibility'} <small>v${r.version}</small></h2>${rows(p,r)}`;
}
function releaseDetails(r) {
	return `<dl><dt>Plugin API</dt><dd>${r.api_version}</dd><dt>Size</dt><dd>${size(r.size)}</dd>
		<dt>Directory signature</dt><dd>Ed25519</dd><dt>SHA-256</dt><dd><code>${r.sha256}</code></dd></dl>`;
}
function detail(p) {
	const r = p.releases.find(x => x.version === release) || latest(p), port = p.port;
	const credits = port ? `<section><h2>Original project</h2>${port.project_page ? link(port.project_page, `${port.upstream} on ${port.host}`) : esc(port.upstream)}
		<dl><dt>Authors</dt><dd>${port.authors.join(', ')}</dd><dt>Port maintainers</dt><dd>${port.maintainers.map(name =>
			storefront && name === p.publisher.name ? Creators.byline(p.publisher) : esc(name)).join(', ')}</dd>
		<dt>License or permission</dt><dd>${port.license_or_permission}</dd></dl></section>` : '';
	const data = Publisher.get(p);
	return `<article><div class="project-nav"><a class="back" href="#/${tab}">${icon('back')} ${port ? 'Mod Ports' : 'Plugins'}</a>
		<button class="link" data-edit>Edit preview</button></div>
		<div class="identity">${art(p)}
			<div><h1 ${p.name.length > 32 ? 'class="long-name"' : ''}>${esc(p.name)}</h1><div class="byline">
				${storefront ? Creators.byline(p.publisher) : `by ${p.publisher.name}`} ${p.source ? link(p.source, 'Source') : ''} ${port ? `<strong>${status(p)}</strong>` : p.license}
				${storefront ? `<span>${count(downloads[p.id])} downloads</span>` : ''}</div></div>
			${storefront ? `<div class="project-actions">${Storefront.saveButton(p, true)}</div>
				<div class="project-summary"><p>${esc(data.summary)}</p>${Storefront.labels(p)}</div>` : ''}
		</div>
		<div class="columns"><div class="about">
			<div class="intro">${!data.gallery.length && storefront ? Publisher.banner(p,data) : ''}${Publisher.gallery(p,data)}<div class="rich"></div>${!storefront && data.description ? example(p) : ''}</div>
			<section class="compatibility">${compatibility(p,r)}</section>
			${credits}
			${p.commands?.length ? `<section><h2>Commands</h2>${p.commands.map(c => `<code class="cmd">${esc(c)}</code>`).join('')}</section>` : ''}
			<section><h2>Releases</h2>${p.releases.map(x => `<button class="version" data-version="${x.version}" aria-pressed="${r === x}">
				<b>${x.version}</b><span>${x.notes || mcVersions(x).map(v => `Minecraft ${v}`).join(', ')}</span><time>${date(x.date)}</time></button>`).join('')}
				<details class="signature"><summary>Release details ${icon('down')}</summary>${releaseDetails(r)}</details>
			</section>
		</div><div class="technical">${install(p, r)}${trust(p, r)}</div></div>
	</article>`;
}
function paintPage() {
	const prose = main.querySelector('.rich');
	if (prose) {
		Publisher.render(prose, Publisher.get(project));
		Publisher.bindGallery();
	}
	Art.paint();
}
function route() {
	if (main.querySelector('.builder')) Publisher.releaseUnused();
	const [, section, id, page] = location.hash.split('/');
	if (storefront && ['creators','studio'].includes(section)) {
		project = null;
		Creators.show(section, id, page);
		Art.paint();
		window.scrollTo(0,0);
		return;
	}
	tab = section === 'ports' ? 'ports' : 'plugins';
	if (lastTab !== tab) {
		state.query = '';
		state.filters = {};
		state.expanded = false;
		listScroll = 0;
	}
	lastTab = tab;
	release = '';
	project = catalogue().find(p => p.id === id);
	main.innerHTML = project ? detail(project) : browse();
	const switcher = document.querySelector('.switch');
	if (switcher) switcher.innerHTML = paths();
	if (storefront && !project) Storefront.bind();
	document.title = `${project ? `${project.name} | ` : ''}${layouts[layout]} | calcite`;
	paintPage();
	window.scrollTo(0, id ? 0 : listScroll);
}
function refresh() {
	const list = results();
	document.querySelector('#results').innerHTML = listing(list);
	const clear = document.querySelector('[data-reset=""]');
	if (clear) clear.hidden = !filterCount();
	const toggle = document.querySelector('.filters');
	if (toggle && !storefront) toggle.outerHTML = filterButton();
	if (storefront) Storefront.update(list);
	paintPage();
}
function chooseVersion(value) {
	const r = project.releases.find(item => item.version === value);
	if (!r || release === value) return;
	release = value;
	const article = main.querySelector('article');
	const technical = article.querySelector('.technical');
	const selecting = document.activeElement.matches('[data-select=version]');
	const expanded = technical.querySelector('.update-all').open;
	article.querySelector('.compatibility').innerHTML = compatibility(project,r);
	article.querySelector('.signature dl').outerHTML = releaseDetails(r);
	article.querySelectorAll('[data-version]').forEach(b => b.setAttribute('aria-pressed',b.dataset.version === value));
	technical.innerHTML = install(project,r) + trust(project,r);
	technical.querySelector('.update-all').open = expanded;
	if (selecting) technical.querySelector('[data-select=version]').focus({preventScroll:true});
}
function refreshDetail() {
	document.querySelector('article').outerHTML = detail(project);
	paintPage();
}
header();
// Mount once, after local drafts load, so a late read cannot replace a form in use.
Publisher.ready.then(() => {
	route();
	addEventListener('hashchange',event => {
		if (!storefront || Listing.canLeave(event)) route();
	});
});
document.addEventListener('input', e => {
	if (e.target.type !== 'search') return;
	state.query = e.target.value;
	refresh();
});
document.addEventListener('change', e => {
	const el = e.target, key = el.dataset.select;
	if (key === 'version') return chooseVersion(el.value);
	if (key === 'sort') state.sort = el.value;
	else if (key) state.filters[key] = el.value ? [el.value] : [];
	else if (el.type === 'checkbox' && el.closest('.facets')) {
		if (storefront && el.checked) main.querySelectorAll(`input[name="${el.name}"]`).forEach(other => other.checked = other === el);
		state.filters[el.name] = [...main.querySelectorAll(`input[name="${el.name}"]:checked`)].map(x => x.value);
	}
	else return;
	refresh();
});
document.addEventListener('click', async e => {
	const el = e.target.closest('button, a');
	if (!el) return;
	if (el.hasAttribute('data-edit')) {
		Publisher.edit(project,refreshDetail);
	} else if (el.id === 'theme') {
		localStorage.storeTheme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
		theme(localStorage.storeTheme);
	} else if (el.id === 'menu') {
		const open = document.querySelector('#nav').toggleAttribute('data-open');
		el.setAttribute('aria-expanded', String(open));
		el.textContent = open ? 'close' : 'menu';
	} else if (el.matches('#nav [aria-current]') && document.querySelector('#nav[data-open]')) document.querySelector('#menu').click();
	else if (el.closest('.shop') && el.matches('a')) listScroll = scrollY;
	else if (el.matches('.filters')) {
		state.expanded = !state.expanded;
		el.setAttribute('aria-expanded', String(state.expanded));
		main.querySelector('.facets,.fields,.store-filters').toggleAttribute('data-open', state.expanded);
	} else if (el.hasAttribute('data-reset')) {
		state.filters = storefront && state.filters.saved && el.dataset.reset !== 'all' ? {saved:true} : {};
		if (el.dataset.reset === 'all') {
			state.query = '';
			main.querySelector('input[type=search]').value = '';
		}
		main.querySelectorAll('input[type=checkbox]').forEach(x => x.checked = false);
		main.querySelectorAll('.fields select,.store-filters select').forEach(x => x.value = '');
		refresh();
	} else if (el.dataset.version) chooseVersion(el.dataset.version);
	else if (el.dataset.copy) {
		try { await navigator.clipboard.writeText(el.dataset.copy); el.textContent = 'copied'; }
		catch { el.textContent = 'copy failed'; }
		setTimeout(() => el.textContent = 'copy', 1600);
	}
});
addEventListener('keydown', e => {
	if (document.querySelector('dialog[open]')) return;
	if (e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey && !e.target.matches('input, select')) {
		const field = main.querySelector('input[type=search]');
		if (field) { e.preventDefault(); field.focus(); }
	}
	if (e.key === 'Escape' && document.querySelector('#nav[data-open]')) document.querySelector('#menu').click();
});
