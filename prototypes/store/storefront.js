const Storefront = (() => {
	const keywords = {
		pillowferry: ['Travel', 'Inns', 'Commands'],
		snailpress: ['Maps', 'Snails', 'Web'],
		puddleswap: ['Multiplayer', 'Commands', 'Travel'],
		hedgejury: ['Gardens', 'Anti-grief', 'Permissions'],
		mothmail: ['Mail', 'Lanterns', 'Multiplayer'],
		cloudcustoms: ['Loot', 'Events', 'Villagers'],
		hatsenate: ['Permissions', 'Voting', 'Roleplay'],
		whalefall: ['World generation', 'Sky whales', 'Seasons'],
		pulseplum: ['Farming', 'Healing', 'Survival'],
		stormsocket: ['Lighting', 'Weather', 'Web'],
		benchgossip: ['Roleplay', 'Furniture', 'Social'],
		moonballot: ['Voting', 'Streaming', 'Events'],
		quartzchoir: ['Vaults', 'Music', 'Multiplayer'],
		foldling: ['Models', 'Books', 'Developer tools'],
		frostfolio: ['Books', 'Weather', 'Collecting'],
		napline: ['Railways', 'Dreams', 'Travel'],
		sparetuesday: ['Calendar', 'Farming', 'Events'],
		brothclock: ['Cooking', 'Farming', 'Seasons'],
	};
	const placement = new URLSearchParams(location.search).get('event');
	const campaign = {
		title: 'Winter Plugin Jam', dates: 'Dec 1 - 14, 2026', art: 'media/ice.webp',
		entries: ['whalefall', 'cloudcustoms', 'benchgossip', 'pulseplum', 'foldling'],
	};
	const showEvent = () => !isPort() && ['jam', 'strip'].includes(placement);
	const tags = p => [...(keywords[p.id] || []),
		...(showEvent() && campaign.entries.includes(p.id) ? [campaign.title] : []),
		...new Set(latest(p).compatibility.map(c => c.players.loader || 'Vanilla client'))];
	const tagOptions = () => ({ tag: ['Tags', [...new Set(catalogue().flatMap(tags))].sort().map(t => [t, t])] });
	function labels(p, limit = Infinity) {
		const all = tags(p);
		if (limit === Infinity && all.length > 6) {
			return `<div class="keywords overflow-tags">${all.map(t => `<button data-tag="${esc(t)}">${esc(t)}</button>`).join('')}
				<button data-more aria-expanded="false" data-count="${all.length-5}">+${all.length-5} more</button></div>`;
		}
		const more = all.length > limit && (all.length !== limit+1 || all[limit] !== 'Vanilla client');
		return `<div class="keywords">${all.slice(0,limit).map(t => `<button data-tag="${esc(t)}">${esc(t)}</button>`).join('')}
			${more ? `<a href="${href(p)}" title="${esc(all.slice(limit).join(', '))}">+${all.length-limit}</a>` : ''}</div>`;
	}
	const charts = {
		plugins: {
			top: ['whalefall', 'pillowferry', 'snailpress', 'puddleswap', 'cloudcustoms'],
			picks: ['snailpress', 'cloudcustoms', 'benchgossip', 'pulseplum', 'hedgejury'],
		},
		ports: {
			top: ['frostfolio', 'napline', 'brothclock', 'sparetuesday'],
			picks: ['brothclock', 'frostfolio', 'sparetuesday'],
		},
	};
	const positions = { plugins: { top: 0, picks: 0 }, ports: { top: 0, picks: 0 } };
	let shelf = 'top';
	let density = localStorage.storeDensity || 'normal';
	const href = p => `#/${p.port ? 'ports' : 'plugins'}/${p.id}`;
	const saved = new Set((localStorage.storeBookmarks || '').split(',').filter(Boolean));
	const savedCount = () => catalogue().filter(p => saved.has(p.id)).length;
	function saveButton(p, text = false) {
		const active = saved.has(p.id);
		return `<button class="save${text ? ' btn' : ''}" data-save="${p.id}" aria-pressed="${active}"
			title="${active ? 'Remove from saved' : 'Save'}" aria-label="Save ${esc(p.name)}">
			${icon(active ? 'saved' : 'save',17)}${text ? active ? 'Saved' : 'Save' : ''}</button>`;
	}
	function toggleSaved(button) {
		const p = [...plugins,...ports].find(entry => entry.id === button.dataset.save);
		if (saved.has(p.id)) saved.delete(p.id);
		else saved.add(p.id);
		localStorage.storeBookmarks = [...saved].join(',');
		button.outerHTML = saveButton(p, button.classList.contains('btn'));
		const total = main.querySelector('[data-saved] small');
		if (total) total.textContent = savedCount();
		if (total && state.filters.saved) refresh();
		main.querySelector(`[data-save="${p.id}"]`)?.focus({preventScroll:true});
	}

	function promotion() {
		const panel = `<section id="featured" aria-label="Featured ${tab}">${featureHTML()}</section>`;
		if (!showEvent()) return panel;
		const jam = `<section class="campaign ${placement}" style="background-image:url(${campaign.art})">
			<div><h2>${campaign.title}</h2><time>${campaign.dates}</time>
			<button class="action" data-entries>Browse ${campaign.entries.length} entries ${icon('arrow',18)}</button></div>
		</section>`;
		return placement === 'strip' ? jam + panel : jam;
	}

	function card(p) {
		const draft = Publisher.get(p);
		return `<div class="product" data-project="${p.id}">
			<a href="${href(p)}" class="item">${Publisher.banner(p, draft)}
				<div class="product-title"><h2 title="${esc(p.name)}">${esc(p.name)}</h2><small title="Downloads">${icon('download', 14)}${count(downloads[p.id])}</small></div>
				${p.port ? `<strong class="official">${status(p)}</strong>` : ''}
				<p>${esc(draft.summary)}</p>
			</a>
			<div class="card-footer">${Creators.byline(p.publisher)}${labels(p,3)}</div>
			${saveButton(p)}
			<div class="listing-info"><b>v${latest(p).version}</b><time datetime="${latest(p).date}">${age(latest(p))}</time></div>
		</div>`;
	}
	function feature(p, i, active) {
		const draft = Publisher.get(p);
		const options = [draft.selected, ...draft.gallery.map((_,i) => i).filter(i => i !== draft.selected)].slice(0,4);
		const previews = options.length > 1 ? `<div class="peek">${options.map((n,j) =>
			`<button data-peek aria-label="Preview ${j+1}" aria-pressed="${!j}"><img loading="lazy" src="${esc(j ? Publisher.url(draft.gallery[n]) : Publisher.bannerSrc(draft))}" alt=""></button>`).join('')}</div>` : '';
		return `<div class="slide" ${i === active ? '' : 'inert'}>
			<div class="stage"><a class="open-feature" href="${href(p)}" aria-label="${esc(p.name)}">${Publisher.banner(p,draft)}</a>
				${previews}${draft.trailer ? Publisher.playButton(p) : ''}</div>
			<div class="pitch">
				<div><h2 title="${esc(p.name)}" ${p.name.length > 13 ? 'data-long' : ''}>${esc(p.name)}</h2><small>${Creators.byline(p.publisher)}${p.port ? ` &middot; ${status(p)}` : ''}</small></div>
				<p>${esc(Publisher.get(p).summary)}</p>
				${labels(p,3)}
				<a href="${href(p)}" class="open-feature action">View ${isPort() ? 'port' : 'plugin'} ${icon('arrow', 19)}</a>
			</div>
		</div>`;
	}
	function featureHTML() {
		const entries = charts[tab][shelf].map(id => catalogue().find(p => p.id === id));
		const active = positions[tab][shelf];
		return `<div class="slides">${entries.map((p,i) => feature(p, i, active)).join('')}</div>
			<div class="chart-switch">
				<button data-shelf="top" aria-pressed="${shelf === 'top'}">Top this month</button>
				<button data-shelf="picks" aria-pressed="${shelf === 'picks'}">Elliot’s picks</button>
			</div>
			<div class="queue">${entries.map((p,i) => `<button data-rank="${i}" aria-pressed="${active === i}">
				<small>${shelf === 'top' ? `0${i+1}` : '+'}</small>${art(p)}<span title="${esc(p.name)}">${esc(p.name)}</span>
			</button>`).join('')}</div>
			<div class="arrows">
				<button class="btn" data-delta="-1" aria-label="Previous feature">${icon('back',18)}</button>
				<span aria-live="polite">${active+1} / ${entries.length}</span>
				<button class="btn" data-delta="1" aria-label="Next feature">${icon('arrow',18)}</button>
			</div>`;
	}
	function gridIcon(n) {
		const edge = (22-(n-1)*2) / n;
		return `<svg aria-hidden="true" width="19" height="19" viewBox="0 0 22 22" fill="currentColor">${Array.from({length:n*n}, (_,i) =>
			`<rect x="${i%n*(edge+2)}" y="${Math.floor(i/n)*(edge+2)}" width="${edge}" height="${edge}"/>`).join('')}</svg>`;
	}
	function applied() {
		const entries = Object.entries(facets()).filter(([key]) => state.filters[key]?.length);
		const chips = entries.map(([key,[label,options]]) => {
			const value = state.filters[key][0];
			const title = options.find(([id]) => id === value)?.[1] || value;
			return `<button type="button" class="btn" data-clear="${key}" aria-label="Remove ${esc(label)}: ${esc(title)}">${esc(title)} <span aria-hidden="true">&times;</span></button>`;
		});
		return `${chips.join('')}${chips.length > 1 ? '<button class="link" data-reset>Clear filters</button>' : ''}`;
	}
	function heading() {
		return state.query.trim() ? 'Results' : state.filters.saved ? 'Saved' : 'Browse';
	}
	function home(list) {
		const fields = Object.entries(facets()).map(([key, [title, options]]) =>
			`<div><span>${title}</span>${select(key,title,[['','All'], ...options],state.filters[key]?.[0] || '')}</div>`).join('');
		const layouts = {list:'List',large:'Large grid',normal:'Standard grid',compact:'Compact grid'};
		return `<div class="shop" data-size="${density}">
			<div class="shop-nav">${tabs()}${search()}${Creators.studioLink()}</div>
			${promotion()}
			<div class="tools">
				<h1><span>${heading()}</span> <small id="total">${list.length}</small></h1>
				${filterButton()}
				<button class="btn saved-filter" data-saved aria-pressed="${!!state.filters.saved}">${icon('save',15)}Saved <small>${savedCount()}</small></button>
				${sort()}
				<div class="density" role="group" aria-label="Layout">
					<button title="List" aria-label="List" aria-pressed="${density === 'list'}" data-density="list"><svg width="19" height="19" viewBox="0 0 22 22" fill="currentColor" aria-hidden="true"><path d="M0 2h4v4H0zm7 0h15v4H7zM0 9h4v4H0zm7 0h15v4H7zM0 16h4v4H0zm7 0h15v4H7z"/></svg></button>
					${['large','normal','compact'].map((v,i) =>
					`<button title="${layouts[v]}" aria-label="${layouts[v]}" aria-pressed="${density === v}" data-density="${v}">${gridIcon(i+2)}</button>`).join('')}</div>
				<label class="layout-picker btn">${icon('grid',17)}${icon('down',12)}
					<select aria-label="Layout">${Object.entries(layouts).map(([key,label]) => `<option value="${key}" ${key === density ? 'selected' : ''}>${label}</option>`).join('')}</select>
				</label>
			</div>
			<div class="store-filters" id="store-filters" ${state.expanded ? 'data-open' : ''}>${fields}</div>
			<div class="applied">${applied()}</div>
			<div id="results" tabindex="-1" aria-label="Projects">${listing(list)}</div>
			<nav class="variants" aria-label="Store links">
				<a class="link" href="#/creators">Creators</a>${link(`${site}/profile`,'Profiler')}
				<details><summary>Prototypes</summary>
					<a class="link" href="/#/plugins">Standard</a><a class="link" href="/?event=jam#/plugins">Jam feature</a>
					<a class="link" href="/?event=strip#/plugins">Jam strip</a><a class="link" href="/b/">Gallery</a>
				</details>
			</nav>
		</div>`;
	}
	function move(n, instant = false) {
		const track = main.querySelector('.slides');
		if (!track?.clientWidth) return;
		const length = track.children.length;
		const next = (n + length) % length;
		const animate = !instant && !matchMedia('(prefers-reduced-motion:reduce)').matches;
		track.scrollTo({ left: next * track.clientWidth, behavior: animate ? 'smooth' : 'instant' });
		activate(next);
	}
	function activate(n) {
		positions[tab][shelf] = n;
		main.querySelectorAll('.slide').forEach((el,i) => el.inert = i !== n);
		main.querySelectorAll('[data-rank]').forEach((el,i) => el.setAttribute('aria-pressed', n === i));
		main.querySelector('.arrows span').textContent = `${n+1} / ${charts[tab][shelf].length}`;
	}
	function bind() {
		const search = main.querySelector('.shop input[type=search]');
		if (state.query.trim()) update(results());
		search.onkeydown = e => {
			if (e.key === 'Enter') {
				e.preventDefault();
				main.querySelector('#results').focus({preventScroll:true});
				main.querySelector('.tools').scrollIntoView();
			}
		};
		main.querySelector('.layout-picker select').onchange = e => setDensity(e.target.value);
		const track = main.querySelector('.slides');
		if (!track) return;
		move(positions[tab][shelf], true);
		track.onscrollend = () => {
			if (track.clientWidth && track.isConnected) activate(Math.round(track.scrollLeft / track.clientWidth));
		};
	}
	function setDensity(value) {
		density = localStorage.storeDensity = value;
		main.querySelector('.shop').dataset.size = density;
		main.querySelector('.layout-picker select').value = density;
		main.querySelectorAll('[data-density]').forEach(el => el.setAttribute('aria-pressed', el.dataset.density === density));
	}
	function update(list) {
		main.querySelector('[data-select=sort] option[value=auto]').textContent = state.query.trim() ? 'Best match' : 'Trending';
		main.querySelector('[data-saved]').setAttribute('aria-pressed', !!state.filters.saved);
		main.querySelector('.tools h1 span').textContent = heading();
		main.querySelector('.applied').innerHTML = applied();
		main.querySelector('#total').textContent = list.length;
		main.querySelector('.search output').textContent = state.query.trim() ? `${list.length} ${list.length === 1 ? 'match' : 'matches'}` : '';
	}
	function filterTag(tag) {
		state.filters.tag = [tag];
		if (project) {
			state.query = '';
			state.filters = {tag:[tag]};
			listScroll = 0;
			location.hash = `#/${tab}`;
		} else {
			document.querySelector('[data-select="tag"]').value = tag;
			refresh();
			main.querySelector('.tools').scrollIntoView({block:'nearest'});
		}
	}
	function preview(b) {
		const stage = b.closest('.stage');
		stage.querySelector('img.scene').src = b.querySelector('img').src;
		stage.classList.toggle('alternate', b !== stage.querySelector('[data-peek]'));
		stage.querySelectorAll('[data-peek]').forEach(item => item.setAttribute('aria-pressed', item === b));
	}
	document.addEventListener('pointerover', e => {
		const thumb = e.target.closest('[data-peek]');
		if (thumb && e.pointerType === 'mouse') preview(thumb);
	});
	document.addEventListener('click', e => {
		const b = e.target.closest('button');
		if (!b) return;
		const d = b.dataset;
		if (d.more != null) {
			const open = b.getAttribute('aria-expanded') !== 'true';
			b.setAttribute('aria-expanded', String(open));
			b.textContent = open ? 'Less' : `+${d.count} more`;
		}
		if (d.play) Publisher.play(catalogue().find(p => p.id === d.play));
		if (d.peek != null) preview(b);
		if (d.save) toggleSaved(b);
		if (d.saved != null) {
			if (state.filters.saved) delete state.filters.saved;
			else state.filters.saved = true;
			refresh();
		}
		if (b.hasAttribute('data-entries')) {
			state.query = main.querySelector('input[type=search]').value = '';
			state.filters = {};
			main.querySelectorAll('.store-filters select').forEach(el => el.value = '');
			filterTag(campaign.title);
			main.querySelector('.tools').scrollIntoView();
		}
		if (d.tag) filterTag(d.tag);
		if (d.rank != null) move(+d.rank);
		if (d.delta) move(positions[tab][shelf] + Number(d.delta));
		if (d.shelf && d.shelf !== shelf) {
			shelf = d.shelf;
			main.querySelector('#featured').innerHTML = featureHTML();
			bind();
			Art.paint();
		}
		if (d.density) setDensity(d.density);
		if (d.clear) {
			delete state.filters[d.clear];
			main.querySelector(`[data-select="${d.clear}"]`).value = '';
			refresh();
			(main.querySelector('.applied button') || main.querySelector('.filters')).focus({preventScroll:true});
		}
	});
	return { home, card, update, bind, tagOptions, tags, labels, saved, saveButton };
})();
