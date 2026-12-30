const Creators = (() => {
	const projects = [...STORE.plugins, ...STORE.ports];
	const people = new Map(projects.map(p => [p.publisher.handle, p.publisher]));
	const owner = people.get('thimbletram');
	const mine = projects.filter(p => p.publisher === owner);
	const profile = person => `#/creators/${person.handle}`;
	const publicPage = p => `#/${p.port ? 'ports' : 'plugins'}/${p.id}`;
	const studio = p => `#/studio/${p.id}`;
	const total = list => list.reduce((n,p) => n + downloads[p.id], 0);
	const bios = {
		thimbletram:'We run the midnight ferry and the lost luggage counter.',
		creaseworks:'I make pop-up books and maintain Frostfolio and Napline Express.',
		fernclerk:'Keeper of the town calendar, the public benches and the hedge court.',
		kitewharf:'I chart whale migrations and tune the mountain vaults.',
	};
	const settings = () => JSON.parse(localStorage.creatorSettings || '{}');
	const drafts = () => JSON.parse(localStorage.creatorProjects || '[]');
	const releaseDraft = p => JSON.parse(localStorage.getItem(`release:${p.id}`) || 'null');

	function avatar(person) {
		let seed = [...person.handle].reduce((n,c) => 31*n+c.charCodeAt(0), 0) >>> 0;
		const hue = seed % 360;
		let blocks = '';
		for (let y=1; y<6; y++) for (let x=1; x<4; x++) {
			seed = (seed * 16807) % 2147483647;
			if (seed % 2) blocks += `<path d="M${x} ${y}h1v1h-1zM${6-x} ${y}h1v1h-1z"/>`;
		}
		return `<svg class="avatar" aria-hidden="true" viewBox="0 0 7 7" shape-rendering="crispEdges" fill="hsl(${hue},52%,44%)">
			<rect width="7" height="7" fill="hsl(${hue},51%,93%)"/>${blocks}</svg>`;
	}
	function byline(person) {
		return `<a class="creator-link" href="${profile(person)}">${avatar(person)}<span>${person.name}</span></a>`;
	}
	function projectByline(p) {
		const publisher = byline(p.publisher);
		const others = new Set(p.coCreators);
		others.delete(p.publisher.handle);
		const links = [...others].filter(handle => people.has(handle)).map(handle => byline(people.get(handle)));
		return links.length ? `<span>${publisher} (publisher)</span> ${links.join(' ')}` : publisher;
	}
	function studioLink() {
		return `<a class="studio-link btn" aria-label="Creator studio" href="#/studio">${avatar(owner)}<span>Creator studio</span></a>`;
	}
	function back(href, text) {
		return `<a class="back" href="${href}">${icon('back')} ${text}</a>`;
	}
	function socialLinks(discord = '', x = '') {
		const id = discord.match(/^(?:(?:https:\/\/)?discord\.com\/users\/)?(\d{17,20})\/?$/)?.[1];
		const handle = discord.replace(/^@/,'').toLowerCase();
		const username = x.replace(/^(?:(?:https:\/\/)?(?:www\.)?(?:x|twitter)\.com\/|@)/i,'').replace(/\/$/,'');
		const validDiscord = /^[a-z0-9_.]{2,32}$/.test(handle) && !handle.includes('..');
		const validX = /^[a-z0-9_]{1,15}$/.test(username);
		const contact = id ? link(`https://discord.com/users/${id}`,'Discord') : validDiscord ?
			`<button class="link" title="Copy Discord username" data-discord="${handle}">${icon('discord',16)} <span>${handle} &#10697;</span></button>` : '';
		return {discord:!!contact, x:validX, html:`${contact}${validX ? link(`https://x.com/${username}`,`X @${username}`) : ''}`};
	}
	function heading(person, list, info = settings()) {
		const bio = person === owner ? info.bio ?? bios[owner.handle] : bios[person.handle];
		return `<header class="creator-header">${avatar(person)}
			<div><div class="profile-name"><h1>${person.name}</h1><div class="contacts"><span>@${person.handle}</span>
				${person === owner ? socialLinks(info.discord,info.x).html : ''}</div></div>
				${bio ? `<p>${esc(bio)}</p>` : ''}</div>
			<div class="creator-stats"><strong>${total(list).toLocaleString('en-US')}</strong><small>Downloads</small></div>
		</header>`;
	}
	function directory() {
		return `<div class="creator-nav">${back('#/plugins','Store')}${studioLink()}</div>
			<h1>Creators</h1><div class="people">${[...people.values()].map(person => {
				const list = projects.filter(p => p.publisher === person);
				return `<a href="${profile(person)}">${avatar(person)}<div><h2>${person.name}</h2>
					<small>${list.length} project${list.length === 1 ? '' : 's'} &middot; ${count(total(list))} downloads</small></div>${icon('arrow',20)}</a>`;
			}).join('')}</div>`;
	}
	function collection(person, page) {
		const list = projects.filter(p => p.publisher === person).sort((a,b) => downloads[b.id]-downloads[a.id]);
		const groups = {all:list, plugins:list.filter(p => !p.port), ports:list.filter(p => p.port)};
		const filter = ['plugins','ports'].includes(page) && groups[page].length ? page : 'all';
		const labels = {all:'All projects', plugins:'Plugins', ports:'Mod Ports'};
		return `<div class="creator-nav">${back('#/creators','Creators')}<a class="link" href="#/plugins">Store</a>
			${person === owner ? studioLink() : ''}</div>
			${heading(person,list)}
			<nav class="tabs">${Object.entries(groups).filter(([key,items]) => items.length && (key !== 'all' || groups.plugins.length && groups.ports.length)).map(([key,items]) =>
				`<a href="${profile(person)}/${key}" ${groups[filter] === items || items.length === list.length && key !== 'all' ? 'aria-current="page"' : ''}>${labels[key]} <small>${items.length}</small></a>`).join('')}</nav>
			<div class="portfolio">${groups[filter].map(p => `<div class="portfolio-item">
				<a class="item" href="${publicPage(p)}">${Publisher.banner(p)}
					<div class="product-title"><h2>${p.name}</h2><small>${icon('download',14)}${count(downloads[p.id])}</small></div>
					<p>${esc(Publisher.get(p).summary)}</p></a>
				<small>${p.port ? 'Mod Port' : 'Plugin'} &middot; v${latest(p).version} &middot; ${age(latest(p))}</small>
				${Storefront.saveButton(p)}</div>`).join('')}</div>`;
	}
	function studioHeader(active) {
		return `<div class="creator-nav">${active ? back('#/studio','Creator studio') : back('#/plugins','Store')}
			${!active ? `<a href="#/studio/automation" class="link">Publishing &amp; MCP</a>
				<a href="#/studio/profile" class="link">Profile</a>` : ''}${byline(owner)}</div>
			<div class="studio-heading"><h1>${active === 'profile' ? 'Profile' : active ? 'New project' : 'Creator studio'}</h1>
			${active ? '' : '<a class="action" href="#/studio/new">+ New project</a>'}</div>`;
	}
	let scope = 'All';
	function projectRows() {
		const all = [...drafts(),...mine];
		const groups = {All:all, 'In review':all.filter(p => p.pending), Drafts:all.filter(p => !p.releases || releaseDraft(p))};
		if (!groups[scope].length) scope = 'All';
		return `<div class="project-bar" role="group" aria-label="Project status">${Object.entries(groups).filter(([,items]) => items.length).map(([key,items]) =>
			`<button data-scope="${key}" aria-pressed="${key===scope}">${key} <small>${items.length}</small></button>`).join('')}</div>
			<div class="project-row row-labels"><span>Project</span><span>${Analytics.heading()}</span><span>Trend</span><span>Release</span><span>Actions</span></div>
			${groups[scope].map(p => {
			const live = !!p.releases, draft = releaseDraft(p);
			return `<div class="project-row">
				<a class="row-project" href="${studio(p)}">${Publisher.banner(p)}<div><h3>${esc(p.name)}</h3>
				<small>${p.port ? 'Mod Port' : 'Plugin'}${live ? ` &middot; v${latest(p).version}` : ' &middot; Draft'}</small></div></a>
				${Analytics.row(p)}
				<a class="row-status" href="${studio(p)}/releases">
					${draft ? `<span>Draft v${esc(draft.version)}</span>` : ''}
					${p.pending ? `<span class="pending">v${p.pending.version} in review</span>` : !draft && live ? `Updated ${age(latest(p))}` : !draft ? 'Add release' : ''}</a>
				<div class="row-actions"><a class="btn" href="${studio(p)}">Manage</a>
				<button class="link" data-edit-row="${p.id}">Edit listing</button></div>
			</div>`;
		}).join('')}`;
	}
	function dashboard(performance) {
		return `${studioHeader('')}<nav class="tabs" aria-label="Creator studio">
			<a href="#/studio" ${performance ? '' : 'aria-current="page"'}>Projects</a>
			<a href="#/studio/performance" ${performance ? 'aria-current="page"' : ''}>Performance</a>
		</nav>${performance ? Analytics.panel(mine) : ''}
		<section class="studio-list" aria-label="Projects">${projectRows()}</section>`;
	}
	function profileForm() {
		const info = settings();
		return `${studioHeader('profile')}<div class="studio-columns profile-settings">
			<form data-studio="profile">
			<label>Bio <small class="requirement">Optional</small><textarea name="bio" maxlength="200">${esc(info.bio ?? bios[owner.handle])}</textarea></label>
			<fieldset><legend>Social links <small class="requirement">Optional</small></legend>
				<label>Discord<input name="discord" value="${esc(info.discord || '')}" placeholder="@username or discord.com/users/..." autocomplete="off"></label>
				<label>X<input name="x" value="${esc(info.x || '')}" placeholder="@username or https://x.com/..." autocomplete="off"></label>
			</fieldset>
			<div class="form-actions"><button class="action">Save profile</button><a class="link" href="#/studio">Cancel</a></div></form>
			<div class="studio-preview"><h2>Public profile</h2>${heading(owner,mine)}</div></div>`;
	}
	function newForm(p) {
		const data = p && Publisher.get(p);
		const options = STORE.CATEGORIES.map(c => `<option ${c === p?.category ? 'selected' : ''}>${c}</option>`);
		const title = p ? `<div class="creator-nav">${back(studio(p),esc(p.name))}<small>Local draft</small></div><h1>Edit project</h1>` : studioHeader('new');
		return `${title}<form data-studio="new" class="builder">
			<div class="builder-fields">
				<fieldset class="kind"><legend>Project type <small class="requirement">Required</small></legend>
				${[['Plugin','plug'],['Mod Port','cube']].map(([type,sprite],i) =>
					`<label><input type="radio" name="type" required value="${type}" ${!!p?.port === !!i ? 'checked' : ''}>${art({id:'kind',sprite,about:[]})}${type}</label>`).join('')}</fieldset>
				<label ${p?.port ? '' : 'hidden'}>Original mod <small class="requirement">Required</small><input type="url" name="upstream" value="${esc(p?.port?.project_page || '')}" placeholder="https://modrinth.com/mod/..."></label>
				<div class="field-pair">
				<label>Project name <small class="requirement">Required</small><input required name="name" maxlength="100" value="${esc(p?.name || '')}" placeholder="Teacup Transit"></label>
				<label>Category <small class="requirement">Required</small><select name="category" required><option value="">Choose category</option>${options.join('')}</select></label>
				</div>
				<label>Summary <small class="requirement">Required</small><small data-length></small><textarea required name="summary" maxlength="240" rows="2" placeholder="Travel between matching teacups while the tea is hot.">${esc(data?.summary || '')}</textarea></label>
				<label>Tags <small class="requirement">Optional</small><input name="tags" placeholder="Travel, waypoints, survival" value="${esc(p?.tags?.join(', ') || '')}"></label>
				<label>GitHub repository <small class="requirement">Optional</small><input name="repo" value="${esc(p?.source?.replace('https://github.com/','') || '')}" placeholder="owner/repository"></label>
			</div>
			<section class="builder-art">
				<div class="draft-heading"><h2>Store card</h2><button class="btn" type="button" data-artwork>Change artwork</button></div>
				<button type="button" class="draft-art" data-artwork aria-label="Edit banner and icon"></button>
				<h2 data-name></h2><p data-summary></p><small data-tags></small>
			</section>
			<footer><button class="action">${p ? 'Save changes' : 'Create draft'} ${icon('arrow')}</button>
			<a class="link" href="${p ? studio(p) : '#/studio'}">Cancel</a><span role="status"></span></footer>
		</form>`;
	}
	function releases(p) {
		const draft = releaseDraft(p);
		const choices = MC.map(({v}) => `<option ${draft?.mc === v ? 'selected' : ''}>${v}</option>`);
		return `<div class="studio-columns release-settings">
			<form data-studio="release"><h2>${draft ? 'Release draft' : 'New release'}</h2>
			<div class="field-pair">
			<label>Version <small class="requirement">Required</small><input required name="version" placeholder="1.0.0" value="${esc(draft?.version || '')}"></label>
			<label>Minecraft <small class="requirement">Required</small><select name="mc" required>${choices.join('')}</select></label></div>
			${p.source || draft?.tag ? `<label>Git tag <small class="requirement">Optional</small><input name="tag" placeholder="v1.0.0" value="${esc(draft?.tag || '')}"></label>` : ''}
			<label>Release notes <small class="requirement">Optional</small><textarea name="notes" placeholder="What changed in this version?">${esc(draft?.notes || '')}</textarea></label>
			<div class="form-actions"><button class="action">Save draft</button><span role="status"></span></div></form>
			<div class="history"><div class="draft-heading"><h2>Release history</h2>
				<a class="btn" href="#/studio/automation/${p.id}">Upload bundle ${icon('arrow')}</a></div>
				${draft ? `<div><b>v${esc(draft.version)}</b><small>Local draft</small><p>${esc(draft.notes)}</p></div>` : ''}
				${p.pending ? `<div><b>v${p.pending.version}</b><small>In review</small><p>${p.pending.note}</p></div>` : ''}
				${p.releases?.map(r => `<div><b>v${r.version}</b><small>${date(r.date)}</small><p>${esc(r.notes || '')}</p></div>`).join('') || ''}
				${!draft && !p.releases ? '<p>No releases</p>' : ''}</div></div>`;
	}
	function manage(p, page) {
		if (page === 'settings' && !p.releases) return newForm(p);
		const data = Publisher.get(p);
		const draft = releaseDraft(p), live = !!p.releases;
		const tabs = {listing:'Overview',releases:'Releases',preview:'Preview'};
		const head = `<div class="creator-nav">${back('#/studio','Creator studio')}
			${live ? `<a class="link" href="${publicPage(p)}">View in store ${icon('arrow')}</a>` : `<a class="link" href="${studio(p)}/settings">Project settings</a>`}</div>
			<div class="studio-heading">${art(p)}<div><h1>${esc(p.name)}</h1>
			<small>${p.port ? 'Mod Port' : 'Plugin'}${p.category ? ` / ${esc(p.category)}` : ''}${live ? '' : ' / Local draft'}</small></div>
			<div class="manage-actions"><button class="action" data-manage>Edit listing</button>
			${page !== 'releases' ? `<a class="btn" href="${studio(p)}/releases">${draft ? 'Edit release' : '+ New release'}</a>` : ''}</div></div>
			<nav class="tabs">${Object.entries(tabs).map(([key,label]) => `<a href="${studio(p)}/${key}"
				${key === (page || 'listing') ? 'aria-current="page"' : ''}>${label}</a>`).join('')}</nav>`;
		if (page === 'releases') return head + releases(p);
		if (page === 'preview') return `${head}<article class="studio-copy">
			${data.gallery.length ? '' : Publisher.banner(p)}${Publisher.gallery(p)}
			<p>${esc(data.summary)}</p><div class="rich"></div></article>`;
		return `${head}<div class="workbench">
			<section><div class="draft-heading"><h2>Store listing</h2><button class="link" data-manage="banner">Edit banner</button></div>
				<div class="listing-edit"><button data-manage="banner" aria-label="Change banner">${Publisher.banner(p)}</button>
					<div><p>${esc(data.summary)}</p><button class="link" data-manage="description">Edit text</button>
					<button class="media-strip" data-manage="gallery">
						${data.gallery.slice(0,3).map(file => `<img src="${esc(Publisher.url(file))}" alt="">`).join('')}
						<span>${data.gallery.length ? `Gallery (${data.gallery.length})` : '+ Add photos'}${data.trailer ? ' + video' : ''}</span>${icon('arrow')}</button></div></div>
			</section>
			<section class="version-summary"><div class="draft-heading"><h2>Releases</h2><a class="link" href="#/studio/automation/${p.id}">Upload bundle ${icon('arrow')}</a></div>
				${draft ? `<a href="${studio(p)}/releases">v${esc(draft.version)} <small>Local draft</small></a>` : ''}
				${p.pending ? `<a href="${studio(p)}/releases">v${p.pending.version}<small class="pending">In review</small></a><p>${esc(p.pending.note)}</p>` : ''}
				${live ? `<a href="${studio(p)}/releases">v${latest(p).version} <small>Live &middot; ${date(latest(p).date)}</small></a>
					<p>${esc(latest(p).notes || '')}</p>` : `<a class="link" href="${studio(p)}/releases">${draft ? 'Review release draft' : 'Prepare first release'}</a>`}
			</section>
			<section class="build-details">
				${live ? `<dl><dt>Minecraft</dt><dd>${mcVersions(latest(p)).join(', ')}</dd><dt>Calcite</dt><dd>${STORE.calciteVersions(latest(p)).join(', ')}</dd>
					<dt>Builds</dt><dd>${Object.keys(latest(p).targets).length} targets</dd><dt>Downloads</dt><dd>${downloads[p.id].toLocaleString('en-US')}</dd></dl>` :
					`<p>${(p.tags || []).map(esc).join(' &middot; ')}</p>`}
				${p.source ? link(esc(p.source),esc(p.source.replace('https://github.com/','').split('/tree/')[0])) : ''}
				${p.port?.project_page ? link(esc(p.port.project_page),'Original project') : ''}
			</section>
		</div>${live ? Analytics.panel([p]) : ''}`;
	}
	function bindForm(form,p) {
		const fields = form.elements, kind = form.dataset.studio;
		const read = () => Object.fromEntries([...new FormData(form)].filter(([,v]) => typeof v === 'string').map(([key,v]) => [key,v.trim()]));
		const entry = p || {id:`draft-${crypto.randomUUID()}`,about:[],sprite:'cube'};
		let media, suggested = '';
		const tags = value => [...new Set(value.split(',').map(t => t.trim()).filter(Boolean))];
		function previewArt() {
			form.querySelector('.draft-art').innerHTML = Publisher.banner(entry,media);
			Art.paint();
		}
		function previewFields() {
			fields.upstream.disabled = fields.type.value !== 'Mod Port';
			fields.upstream.required = !fields.upstream.disabled;
			fields.upstream.parentNode.hidden = fields.upstream.disabled;
			form.querySelector('[data-length]').textContent = `${fields.summary.value.length} / 240`;
			form.querySelector('[data-name]').textContent = fields.name.value || 'Untitled project';
			form.querySelector('[data-summary]').textContent = fields.summary.value;
			form.querySelector('[data-tags]').textContent = [fields.type.value,fields.category.value,...tags(fields.tags.value)].filter(Boolean).join(' / ');
		}
		if (kind === 'new') {
			media = {...Publisher.get(entry)};
			if (!media.gallery.length && !media.cover) {
				media.preset ||= 'Aurora';
			}
			previewFields();
			previewArt();
			for (const button of form.querySelectorAll('[data-artwork]')) button.onclick = () => {
				const project = {...entry,name:fields.name.value.trim() || 'Project artwork'};
				Listing.open(project,{...media,summary:fields.summary.value},'banner',result => {
					media = result;
					previewArt();
				},true);
			};
		}
		form.oninput = e => {
			e.target.setCustomValidity('');
			if (kind === 'profile') {
				main.querySelector('.creator-header').outerHTML = heading(owner,mine,read());
			}
			if (kind === 'new') {
				if (e.target === fields.repo && (!fields.name.value || fields.name.value === suggested)) {
					const repo = fields.repo.value.trim().replace(/\/$/, '').replace(/\.git$/,'').split('/');
					suggested = repo.length > 1 ? repo.at(-1).replace(/[-_]/g,' ').replace(/\b\w/g,c => c.toUpperCase()) : '';
					fields.name.value = suggested.slice(0,100);
				}
				previewFields();
			}
		};
		form.onsubmit = async e => {
			e.preventDefault();
			if (form.querySelector('.action').disabled) return;
			const values = read();
			function invalid(input, message) {
				input.setCustomValidity(message);
				input.reportValidity();
			}
			if (kind === 'profile') {
				const links = socialLinks(values.discord,values.x);
				if (values.discord && !links.discord) return invalid(fields.discord,'Enter a Discord username, user ID or profile URL.');
				if (values.x && !links.x) return invalid(fields.x,'Enter an X username or profile URL.');
				localStorage.creatorSettings = JSON.stringify(values);
				location.hash = profile(owner);
			} else if (kind === 'new') {
				if (!values.name) return invalid(fields.name,'Enter a name.');
				if (!values.summary) return invalid(fields.summary,'Enter a summary.');
				values.repo = values.repo.replace(/^https:\/\/github\.com\//i,'').replace(/\/$/,'').replace(/\.git$/,'');
				if (fields.repo.value.trim() && !/^[\w-]+\/[\w-][\w.-]*$/.test(values.repo)) return invalid(fields.repo,'Use owner/repository.');
				const port = fields.upstream.required;
				if (port && !values.upstream.startsWith('https://')) return invalid(fields.upstream,'Use an HTTPS link.');
				Object.assign(entry,{name:values.name, summary:values.summary, category:values.category, tags:tags(values.tags),
					source:values.repo ? `https://github.com/${values.repo}` : undefined, port:port && {project_page:values.upstream}});
				form.querySelector('.action').disabled = true;
				try {
					await Publisher.save({...media,summary:values.summary});
					localStorage.creatorProjects = JSON.stringify([entry,...drafts().filter(d => d.id !== entry.id)]);
				} catch {
					form.querySelector('[role=status]').textContent = 'Could not save the draft in this browser.';
					form.querySelector('.action').disabled = false;
					return;
				}
				scope = 'All';
				location.hash = studio(entry);
			} else {
				if (!/^\d+\.\d+\.\d+(-[\w.-]+)?$/.test(values.version)) return invalid(fields.version,'Use a version such as 1.0.0.');
				if (p.pending?.version === values.version || p.releases?.some(r => r.version === values.version)) return invalid(fields.version,'This version already exists.');
				localStorage.setItem(`release:${p.id}`,JSON.stringify(values));
				route();
				main.querySelector('[data-studio=release] [role=status]').textContent = 'Draft saved locally';
			}
		};
	}
	function show(section,id,page) {
		const person = people.get(id);
		const p = [...mine,...drafts()].find(entry => entry.id === id);
		if (section === 'studio' && ['automation','admin'].includes(id)) {
			return Automation.show(id === 'admin',id === 'automation' && [...drafts(),...mine].find(entry => entry.id === page),page === 'webhooks');
		}
		let html;
		if (section === 'creators') html = person ? collection(person,page) : directory();
		else if (id === 'new') html = newForm();
		else if (id === 'profile') html = profileForm();
		else html = p ? manage(p,page) : dashboard(id === 'performance');
		main.innerHTML = `<div class="creator-page">${html}</div>`;
		document.title = `${main.querySelector('h1').textContent} | calcite`;
		const form = main.querySelector('[data-studio]');
		if (form) bindForm(form,p);
		main.querySelector('.creator-page').onclick = async e => {
			const button = e.target.closest('[data-discord]');
			if (!button) return;
			try {
				await navigator.clipboard.writeText(button.dataset.discord);
				button.querySelector('span').textContent = 'Copied';
				setTimeout(() => button.querySelector('span').textContent = `${button.dataset.discord} \u29c9`,1400);
			} catch { button.querySelector('span').textContent = button.dataset.discord; }
		};
		const list = main.querySelector('.studio-list');
		const refreshRows = () => {
			if (!list) return;
			list.innerHTML = projectRows();
			Art.paint();
		};
		if (list) list.onclick = e => {
			const edit = e.target.closest('[data-edit-row]');
			if (edit) {
				const entry = [...drafts(),...mine].find(item => item.id === edit.dataset.editRow);
				Publisher.edit(entry,refreshRows);
				return;
			}
			const button = e.target.closest('[data-scope]');
			if (!button) return;
			scope = button.dataset.scope;
			refreshRows();
			list.querySelector('[aria-pressed=true]').focus({preventScroll:true});
		};
		Analytics.bind(p ? [p] : mine,refreshRows);
		for (const edit of main.querySelectorAll('[data-manage]')) edit.onclick = () => Publisher.edit(p,route,edit.dataset.manage);
		if (main.querySelector('.studio-copy')) {
			Publisher.render(main.querySelector('.rich'),Publisher.get(p));
			Publisher.bindGallery();
			const play = main.querySelector('[data-play]');
			if (play) play.onclick = e => { e.stopPropagation(); Publisher.play(p); };
		}
	}
	return { byline, projectByline, studioLink, show };
})();
