const Automation = (() => {
	const base = 'http://127.0.0.1:8461';
	const types = {
		'project.created':'Project created', 'project.updated':'Listing changed',
		'release.created':'First release', 'release.updated':'Release updated',
		'review.requested':'Approval required', 'review.approved':'Approved', 'review.rejected':'Rejected',
	};
	const required = '<small class="requirement">Required</small>';
	const optional = '<small class="requirement">Optional</small>';
	const keys = new Map();
	let lastProject = '';
	async function request(role,name,args = {}) {
		const res = await fetch(`${base}/${role}`,{
			method:'POST', headers:{'Content-Type':'application/json',Authorization:`Bearer ${keys.get(role)}`},
			body:JSON.stringify({name,arguments:args}),
		});
		if (res.status === 401) throw Error('Wrong key for this view.');
		const value = await res.json();
		if (!res.ok) throw Error(value.error || 'Request failed.');
		return value;
	}
	function connect(role) {
		if (location.origin !== 'http://127.0.0.1:8460') {
			const target = role === 'admin' ? 'admin' : 'automation';
			return `<div class="connect"><a class="btn" href="http://127.0.0.1:8460/#/studio/${target}">Open local ${role === 'admin' ? 'reviews' : 'publishing'} ${icon('arrow')}</a>
				<span>Browser drafts stay on this address.</span></div>`;
		}
		return `<form class="connect"><label>${role === 'admin' ? 'Admin' : 'Creator'} key ${required}
			<input type="file" required name="key" accept=".key"></label>
			<button class="action">Connect</button></form>`;
	}
	function releases(items,admin) {
		return items.map(r => `<details class="submission">
			<summary><b>${esc(r.listing.name)} v${esc(r.version)}</b> <small>${esc(r.state)}</small></summary>
			<small>${r.creator ? `${esc(r.creator)} / ` : ''}${esc(r.submitted)} UTC</small>
			<p>${esc(r.listing.summary)}</p>
			${r.listing.kind === 'port' ? `<dl><dt>Original mod</dt><dd>${esc(r.listing.upstream)}</dd>
				<dt>Authors</dt><dd>${esc(r.listing.authors)}</dd><dt>Permission</dt><dd>${esc(r.listing.license)}</dd></dl>` : ''}
			${r.notes ? `<h3>Release notes</h3><p>${esc(r.notes)}</p>` : ''}
			${r.feedback ? `<h3>Review feedback</h3><p>${esc(r.feedback)}</p>` : ''}
			<details><summary>Bundle details <small>${r.size.toLocaleString()} bytes</small></summary><pre>${esc(r.manifest)}</pre><small>SHA-256: ${esc(r.sha256)}</small></details>
			${admin && r.state === 'pending' ? `<form data-review="${esc(r.sha256)}">
				<label>Feedback ${optional}<textarea name="feedback" maxlength="4096"></textarea></label>
				<div class="form-actions"><button class="action" value="approved">Approve</button><button class="btn" value="rejected">Reject</button></div>
			</form>` : ''}</details>`).join('') || '<small>No releases</small>';
	}
	function activity(items,reviews) {
		const names = new Map(reviews.map(r => [r.project,r.listing.name]));
		return `<section><h2>Activity</h2>${items.map(e => `<div class="activity-row">
			<b>${esc(types[e.type])}</b> ${esc(names.get(e.project) || e.project)} ${e.data.version ? `v${esc(e.data.version)}` : ''}
			<small>${esc(e.creator)} / ${esc(e.created)} UTC</small></div>`).join('') || '<small>No events</small>'}</section>`;
	}
	function adminPanel({reviews,events,hooks,deliveries},webhooks) {
		const pending = reviews.filter(r => r.state === 'pending');
		const navigation = `<nav class="tabs" aria-label="Marketplace admin">
			<a href="#/studio/admin" ${webhooks ? '' : 'aria-current="page"'}>Reviews <small>${pending.length}</small></a>
			<a href="#/studio/admin/webhooks" ${webhooks ? 'aria-current="page"' : ''}>Webhooks</a></nav>`;
		if (!webhooks) return `${navigation}<div class="studio-columns">
			<section><h2>Awaiting approval</h2>${pending.length ? releases(pending,true) : '<small>No pending reviews</small>'}</section>
			<section><h2>Recent decisions</h2>${releases(reviews.filter(r => r.state !== 'pending'),false)}</section></div>`;
		return `${navigation}<div class="studio-columns"><div><section><h2>Destinations</h2>
			${hooks.map(h => `<div class="activity-row"><b>${esc(h.name)}</b>
				<button class="link" data-hook="${h.id}">${h.enabled ? 'Pause' : 'Resume'}</button>
				<small>${h.filters.map(t => types[t]).join(', ')}</small></div>`).join('')}
			<details class="add-hook" ${hooks.length ? '' : 'open'}><summary>Add webhook</summary><form data-hook-form><label>Name ${required}<input name="name" required maxlength="80" placeholder="Release notifications"></label>
				<label>Destination ${required}<input name="url" required type="url" pattern="https://.+" placeholder="https://example.org/notify" autocomplete="off"></label>
				<fieldset><legend>Events ${required}</legend>${Object.entries(types).map(([key,title]) =>
					`<label><input name="filters" type="checkbox" value="${key}" ${key.startsWith('review.') && key !== 'review.requested' ? '' : 'checked'}> ${title}</label>`).join('')}</fieldset>
				<button class="action">Save webhook</button>
			</form></details></section><section><h2>Deliveries</h2>${deliveries.map(d => `<div class="activity-row">
				<b>${esc(d.hook)}</b> ${esc(types[d.type])}
				<small>${d.status === 0 ? 'Connection failed' : d.status ?? 'Queued'} / ${d.attempts} ${d.attempts === 1 ? 'attempt' : 'attempts'}</small>
				${d.due === null && !(d.status >= 200 && d.status < 300) ? `<button data-retry="${d.event}" data-id="${d.hookId}" class="link">Retry</button>` : ''}</div>`).join('') || '<small>No deliveries</small>'}</section></div>
			${activity(events,reviews)}</div>`;
	}
	function creatorPanel(projects,items,draft,selected) {
		const current = projects.find(p => p.project === selected);
		const linked = draft && (draft.id === selected || localStorage.getItem(`published:${draft.id}`) === selected);
		const releaseDraft = linked && JSON.parse(localStorage.getItem(`release:${draft.id}`) || 'null');
		const listing = current || (draft ? {
			name:draft.name, kind:draft.port ? 'port' : 'plugin', upstream:draft.port?.project_page,
			repository:draft.source?.split('/tree/')[0], tags:draft.tags, category:draft.category,
			summary:Publisher.get(draft).summary, description:Publisher.get(draft).description,
		} : {});
		const text = (key,title,needed = false,hint = '') => `<label>${title} ${needed ? required : optional}
			<input name="${key}" ${needed ? 'required' : ''} value="${esc(listing[key] || '')}" placeholder="${hint}"></label>`;
		return `<div class="publishing-form"><section><h2>Project</h2>
			<select aria-label="Select project" data-project><option value="">${draft ? `Import ${esc(draft.name)}` : 'New project'}</option>
			${projects.map(p => `<option value="${esc(p.project)}" ${p === current ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select>
			${current ? '<details class="edit-published"><summary>Edit listing</summary>' : ''}
			<form data-listing>
			${current ? '' :
				`<label>Project type ${required}<select name="kind" required><option value="plugin">Plugin</option><option value="port" ${listing.kind === 'port' ? 'selected' : ''}>Mod Port</option></select></label>
				<label>Manifest ID ${required}<input required name="project" pattern="[a-z][a-z0-9_\\-]{0,63}" placeholder="plugin.toml id"></label>`}
			${text('name','Project name',true)}
			<label>Summary ${required}<textarea name="summary" maxlength="240" required>${esc(listing.summary || '')}</textarea></label>
			<label>Description ${optional}<textarea name="description" maxlength="65536">${esc(listing.description || '')}</textarea></label>
			${text('category','Category')}${text('repository','GitHub repository',false,'https://github.com/owner/repository')}
			<label>Tags ${optional}<input name="tags" value="${esc(listing.tags?.join(', ') || '')}"></label>
			<fieldset data-port>${text('upstream','Original mod',true,'https://modrinth.com/mod/...')}${text('authors','Original authors',true)}${text('license','License or permission',true)}</fieldset>
			<button class="action">${current ? 'Save listing' : 'Create project'}</button></form>${current ? '</details>' : ''}</section>
			${current ? `<section><h2>Upload release</h2><form data-release>
				<label>Bundle ${required}<input name="bundle" type="file" accept=".calcite" required></label>
				<label>Release notes ${optional}<textarea name="notes" maxlength="8192">${esc(releaseDraft?.notes || '')}</textarea></label>
				<button class="action">Submit for review</button></form></section>` : ''}</div>
			<div><section><h2>${current ? 'Review history' : 'Recent submissions'}</h2>
				${releases(items.filter(r => !current || r.project === current.project),false)}
			</section></div>`;
	}
	function show(admin,draft,webhooks) {
		const role = admin ? 'admin' : 'studio';
		const title = admin ? 'Marketplace admin' : 'Publishing & MCP';
		document.title = `${title} | calcite`;
		main.innerHTML = `<div class="creator-page automation"><div class="creator-nav">
			<a class="back" href="#/studio${draft ? `/${draft.id}` : ''}">${icon('back')} ${draft ? esc(draft.name) : 'Creator studio'}</a>
			<a class="link" href="#/studio/${admin ? 'automation' : 'admin'}">${admin ? 'Publishing & MCP' : 'Admin'}</a></div>
			<div class="studio-heading"><h1>${title}</h1><div data-session></div></div>
			<p role="status"></p><div data-work></div>
			${admin ? '' : `<div class="endpoint"><code>${base}/mcp</code><button class="link" data-copy-url>Copy endpoint</button></div>`}</div>`;
		scrollTo(0,0);
		const root = main.querySelector('.automation'), work = root.querySelector('[data-work]');
		const feedback = root.querySelector('[role=status]'), session = root.querySelector('[data-session]');
		let selected = draft ? localStorage.getItem(`published:${draft.id}`) || draft.id : lastProject, projects = [], reviews = [];
		const api = (method,args) => request(role,method,args);
		function renderProject() {
			if (!projects.some(p => p.project === selected)) selected = '';
			work.innerHTML = `<div class="studio-columns">${creatorPanel(projects,reviews,draft,selected)}</div>`;
			const form = work.querySelector('[data-listing]'), port = form.querySelector('[data-port]');
			const update = () => {
				port.hidden = port.disabled = (form.elements.kind?.value || projects.find(p => p.project === selected)?.kind) !== 'port';
			};
			form.onchange = update;
			update();
			lastProject = selected;
		}
		async function refresh() {
			if (!keys.has(role)) {
				session.innerHTML = '';
				work.innerHTML = connect(role);
				return;
			}
			session.innerHTML = '<button class="link" data-refresh>Refresh</button> <button class="btn" data-logout>Disconnect</button>';
			if (admin) {
				const data = await api('overview');
				reviews = data.reviews;
				work.innerHTML = adminPanel(data,webhooks);
			} else {
				[projects,reviews] = await Promise.all([api('list_projects'),api('list_releases')]);
				renderProject();
			}
		}
		async function run(action) {
			if (root.hasAttribute('aria-busy')) return;
			root.setAttribute('aria-busy','true');
			feedback.textContent = '';
			feedback.removeAttribute('data-success');
			try { await action(); }
			catch (error) {
				feedback.textContent = error instanceof TypeError ? 'Cannot reach the local marketplace.' : error.message;
				feedback.scrollIntoView({block:'nearest'});
			} finally { root.removeAttribute('aria-busy'); }
		}
		root.onchange = e => {
			if (!e.target.matches('[data-project]')) return;
			if (root.hasAttribute('aria-busy')) {
				e.target.value = selected;
				return;
			}
			selected = e.target.value;
			feedback.textContent = '';
			renderProject();
			work.querySelector('[data-project]').focus({preventScroll:true});
		};
		root.onclick = e => {
			const b = e.target.closest('button');
			if (!b || b.form) return;
			run(async () => {
				const d = b.dataset;
				if ('copyUrl' in d) {
					await navigator.clipboard.writeText(`${base}/mcp`);
					b.textContent = 'Copied';
					return;
				}
				if ('logout' in d) {
					keys.delete(role);
					if (!admin) lastProject = '';
					selected = draft ? localStorage.getItem(`published:${draft.id}`) || draft.id : '';
				}
				if (d.hook) await api('toggle_hook',{id:+d.hook});
				if (d.retry) await api('retry',{id:+d.id,event:+d.retry});
				await refresh();
			});
		};
		root.onsubmit = e => {
			e.preventDefault();
			const form = e.target, data = new FormData(form), values = Object.fromEntries(data);
			run(async () => {
				const revision = projects.find(p => p.project === selected)?.revision;
				let message = '';
				if (form.matches('.connect')) {
					if (values.key.size !== 64) throw Error('Select the local .key file.');
					keys.set(role,await values.key.text());
				} else if (form.hasAttribute('data-listing')) {
					values.tags = values.tags.split(',').map(v => v.trim()).filter(Boolean);
					values.repository = values.repository.trim() || null;
					const record = selected ? await api('update_project',{...values,project:selected,revision}) : await api('create_project',values);
					if (!selected && draft) localStorage.setItem(`published:${draft.id}`,record.project);
					message = selected ? 'Listing saved' : 'Project created';
					selected = record.project;
				} else if (form.hasAttribute('data-release')) {
					if (values.bundle.size > 16*1024*1024) throw Error('Bundle exceeds 16 MiB.');
					const reader = new FileReader();
					const bundle = await new Promise((resolve,reject) => {
						reader.onload = () => resolve(reader.result.split(',')[1]);
						reader.onerror = () => reject(reader.error);
						reader.readAsDataURL(values.bundle);
					});
					const release = await api('upload_release',{project:selected,revision,bundle,notes:values.notes});
					message = release.state === 'pending' ? `v${release.version} submitted for review` : `v${release.version} already ${release.state}`;
				} else if (form.hasAttribute('data-review')) {
					const {project,version,sha256} = reviews.find(r => r.sha256 === form.dataset.review);
					await api('decide',{project,version,sha256,feedback:values.feedback,state:e.submitter.value});
					message = `v${version} ${e.submitter.value}`;
				} else {
					if (!data.has('filters')) throw Error('Select at least one event.');
					await api('add_hook',{...values,filters:data.getAll('filters')});
					message = 'Webhook saved';
				}
				try { await refresh(); }
				catch (error) {
					if (form.matches('.connect')) {
						keys.delete(role);
						session.replaceChildren();
					}
					throw error;
				}
				if (message) {
					feedback.dataset.success = '';
					feedback.textContent = message;
					feedback.scrollIntoView({block:'nearest'});
				}
			});
		};
		run(refresh);
	}
	return {show};
})();
