const Publisher = (() => {
	// Public project gallery images for local examples, not part of any plugin bundle.
	const photos = {
		pillowferry: ['cabin1', 'cabin3', 'cabin2', 'cabin4'],
		mothmail: ['cabin6', 'dark'],
		pulseplum: ['cabin5', 'cherry'],
		puddleswap: ['portal', 'ruins', 'dark'],
		cloudcustoms: ['sunset', 'mountain'],
		snailpress: ['atlas-c', 'atlas-a', 'atlas-b', 'atlas-d'],
		hedgejury: ['forest', 'farm'],
		whalefall: ['golden', 'cherry', 'ice', 'lava', 'sky'],
		quartzchoir: ['mountain', 'lava'],
		frostfolio: ['ice', 'mountain', 'sky', 'cherry'],
		brothclock: ['cabin8', 'cabin9'],
		sparetuesday: ['farm', 'cabin3'],
		napline: ['dark', 'atlas-a', 'mountain'],
	};
	const extras = {
		whalefall: ['desert', 'bog'], benchgossip: ['seated', 'sitting', 'seat'],
		cloudcustoms: ['airdrop', 'landed'], brothclock: ['chefs', 'trade'],
	};
	const trailers = { benchgossip: 'sit.webm' };
	const drafts = new Map();
	const urls = new Map();
	const accepted = 'image/png,image/jpeg,image/webp,image/gif,image/avif';
	const database = new Promise((resolve, reject) => {
		const request = indexedDB.open('calcite-store-previews', 1);
		request.onupgradeneeded = () => request.result.createObjectStore('drafts', { keyPath: 'id' });
		request.onsuccess = () => resolve(request.result);
		request.onerror = () => reject(request.error);
	});
	const ready = database.then(db => new Promise((resolve, reject) => {
		const request = db.transaction('drafts').objectStore('drafts').getAll();
		request.onsuccess = () => {
			for (const draft of request.result) drafts.set(draft.id, draft);
			resolve(drafts.size);
		};
		request.onerror = () => reject(request.error);
	})).catch(() => {});

	function sample(p) {
		const additional = storefront ? extras[p.id] || [] : [];
		const gallery = [...(photos[p.id] || []), ...additional];
		return {
			id: p.id, summary: p.summary, description: p.about.join('\n\n'),
			trailer: storefront && trailers[p.id] ? `../media/${trailers[p.id]}` : null,
			images: {}, gallery: gallery.map(file => `../media/${file}.webp`), selected: 0,
		};
	}
	function get(p) {
		const saved = drafts.get(p.id);
		if (!saved) return sample(p);
		return saved.gallery ? saved : { ...saved, gallery: sample(p).gallery, selected: saved.cover ? -1 : 0 };
	}
	function url(file) {
		if (!(file instanceof Blob)) return file;
		if (!urls.has(file)) urls.set(file, URL.createObjectURL(file));
		return urls.get(file);
	}
	function releaseUnused() {
		const inUse = new Set([...drafts.values()].flatMap(d => [d.icon, d.cover, d.trailer, ...(d.gallery || []), ...Object.values(d.images || {})]));
		for (const [file, path] of urls) if (!inUse.has(file)) {
			URL.revokeObjectURL(path);
			urls.delete(file);
		}
	}
	const designs = { hatsenate:'Summit', stormsocket:'Cobalt', moonballot:'Aurora', foldling:'Mesa' };
	const design = draft => Art.presets.includes(draft.preset) ? draft.preset : designs[draft.id] || 'Pines';
	const builtIn = draft => draft.selected === -2 || (storefront && !draft.gallery.length && !draft.cover);
	const bannerSrc = draft => builtIn(draft) ? Art.backdrop(design(draft)) : url(draft.gallery[draft.selected] || draft.cover);
	function art(p, wide, draft = get(p)) {
		const src = wide ? bannerSrc(draft) : url(draft.icon);
		const cls = wide ? 'scene' : 'emblem';
		if (src) return `<img class="${cls}" alt="" src="${STORE.esc(src)}">`;
		if (!wide && p.releases && STORE.SPRITES[p.sprite]) return STORE.spriteSVG(p.sprite, 48, false, cls);
		return `<canvas aria-hidden="true" class="${cls}" width="${wide ? 240 : 48}" height="${wide ? 92 : 48}" data-art="${p.sprite}"></canvas>`;
	}
	function banner(p, draft = get(p)) {
		const preset = builtIn(draft);
		const overlay = preset || (draft.gallery[draft.selected] && draft.showLogo !== false);
		const position = Math.min(100,Math.max(0,Number(draft.position ?? 50)));
		return `<span class="banner${preset ? ' built-in' : ''}" style="--focus:${position}%">${art(p, true, draft)}${overlay ? art(p, false, draft) : ''}</span>`;
	}
	function playButton(p) {
		return `<button type="button" class="play" data-play="${p.id}" aria-label="Play ${esc(p.name)} video">${icon('play',16)}Video</button>`;
	}
	function play(p, draft = get(p)) {
		openTrailer(p.name,url(draft.trailer));
	}
	function gallery(p, draft = get(p)) {
		const files = draft.gallery;
		const play = storefront && draft.trailer ? playButton(p) : '';
		if (!files.length) return play;
		const frames = files.map((file, i) => `<button data-zoom="${i}" aria-label="Enlarge screenshot ${i+1}">
			<img ${i ? 'loading="lazy"' : ''} src="${STORE.esc(url(file))}" alt="${esc(p.name)} screenshot ${i+1}"></button>`).join('');
		const thumbs = files.map((file, i) => `<button data-frame="${i}" aria-label="Screenshot ${i+1}" aria-pressed="${!i}">
			<img loading="lazy" src="${STORE.esc(url(file))}" alt=""></button>`).join('');
		return `<div class="shots" aria-label="${esc(p.name)} gallery">
			<div class="frames">${frames}</div>${play}
			${storefront && files.length > 1 ? `<span class="frame-count">1 / ${files.length}</span>` : ''}
			${files.length > 1 ? `<div class="thumbs"><button class="btn" data-step="-1" aria-label="Previous screenshot">${icon('back')}</button>
				<div>${thumbs}</div><button class="btn" data-step="1" aria-label="Next screenshot">${icon('arrow')}</button></div>` : ''}
		</div>`;
	}
	function bindGallery(shots = document.querySelector('article .shots')) {
		if (!shots || shots.dataset.ready) return;
		shots.dataset.ready = 'true';
		const track = shots.querySelector('.frames');
		const frames = [...track.querySelectorAll('img')];
		const thumbs = [...shots.querySelectorAll('[data-frame]')];
		const position = () => Math.round(track.scrollLeft / track.clientWidth);
		const wrap = i => (i + frames.length) % frames.length;
		function show(i) {
			track.scrollTo({ left: wrap(i)*track.clientWidth, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
		}
		track.onscroll = () => {
			const current = position();
			const count = shots.querySelector('.frame-count');
			if (count) count.textContent = `${current+1} / ${frames.length}`;
			thumbs.forEach((t, i) => t.setAttribute('aria-pressed', String(i === current)));
			const thumb = thumbs[current];
			if (thumb) thumb.parentNode.scrollLeft = thumb.offsetLeft + (thumb.offsetWidth - thumb.parentNode.clientWidth)/2;
		};
		function enlarge(i) {
			const viewer = document.createElement('dialog');
			viewer.className = 'viewer';
			viewer.innerHTML = `<img alt=""><footer><button class="btn" data-prev>Previous</button><span></span><button class="btn" data-next>Next</button><button class="btn" data-exit>Close</button></footer>`;
			function update(n) {
				i = wrap(n);
				viewer.querySelector('img').src = frames[i].src;
				viewer.querySelector('img').alt = frames[i].alt;
				viewer.querySelector('span').textContent = `${i+1} / ${frames.length}`;
			}
			update(i);
			viewer.querySelector('[data-exit]').onclick = () => viewer.close();
			viewer.querySelector('[data-next]').onclick = () => update(i+1);
			viewer.querySelector('[data-prev]').onclick = () => update(i-1);
			viewer.onkeydown = e => {
				if (e.key === 'ArrowRight') update(i+1);
				if (e.key === 'ArrowLeft') update(i-1);
			};
			viewer.onclose = () => { show(i); viewer.remove(); };
			document.body.append(viewer);
			viewer.showModal();
		}
		shots.onclick = e => {
			const button = e.target.closest('button');
			if (!button) return;
			const { zoom, frame, step } = button.dataset;
			if (zoom != null) enlarge(+zoom);
			else if (frame != null || step != null) show(frame != null ? +frame : position()+Number(step));
		};
	}

	// Only publisher prose goes through this renderer. Store controls and trust metadata stay outside it.
	function render(target, draft) {
		const html = marked.parse(draft.description, { gfm: true });
		const content = DOMPurify.sanitize(html, {
			RETURN_DOM_FRAGMENT: true,
			ALLOWED_TAGS: ('p br hr a img figure figcaption h1 h2 h3 h4 h5 h6 strong b em i del s u mark small sub sup ' +
				'ul ol li input dl dt dd code pre blockquote kbd samp details summary div span table thead tbody tfoot tr th td').split(' '),
			ALLOWED_ATTR: 'href src alt title width height align colspan rowspan open start type checked disabled'.split(' '),
			ALLOW_DATA_ATTR: false, ALLOW_ARIA_ATTR: false,
		});
		for (const el of content.querySelectorAll('input')) {
			if (el.type !== 'checkbox') el.remove();
			else el.disabled = true;
		}
		for (const el of content.querySelectorAll('a')) {
			if (!['http:', 'https:', 'mailto:'].includes(el.protocol)) el.removeAttribute('href');
			el.target = '_blank';
			el.rel = 'noopener noreferrer';
		}
		for (const img of content.querySelectorAll('img')) {
			const src = img.getAttribute('src') || '';
			img.referrerPolicy = 'no-referrer';
			if (Object.hasOwn(draft.images, src)) img.src = url(draft.images[src]);
			else if (!/^(https:\/\/|\.\.\/media\/[\w.-]+$)/i.test(src)) img.replaceWith(img.alt);
		}
		target.replaceChildren(content);
	}

	async function save(draft) {
		const db = await database;
		return new Promise((resolve, reject) => {
			const tx = db.transaction('drafts', 'readwrite');
			tx.objectStore('drafts').put(draft);
			tx.oncomplete = () => { drafts.set(draft.id, draft); resolve(); };
			tx.onabort = () => reject(tx.error);
		});
	}
	function edit(p, onSave, section) {
		if (storefront) return Listing.open(p,get(p),section,async draft => {
			await save(draft);
			onSave();
			const notice = document.createElement('div');
			notice.className = 'listing-notice';
			notice.setAttribute('role','status');
			main.prepend(notice);
			notice.textContent = 'Listing saved locally';
			setTimeout(() => notice.remove(),2600);
		});
		const dialog = document.createElement('dialog');
		dialog.setAttribute('aria-labelledby', 'edit-heading');
		const upload = (name, text, multiple = false) => `<label class="btn upload">${text}
			<input type="file" name="${name}" aria-label="${text}" accept="${name === 'trailer' ? 'video/webm,video/mp4' : accepted}" ${multiple ? 'multiple' : ''}></label>`;
		dialog.innerHTML = `<form class="editor">
			<header><h2 id="edit-heading">Edit ${esc(p.name)}</h2><button type="button" class="btn" data-close>Close</button></header>
			<div class="workspace">
				<div class="editor-fields">
					<div class="insert"><h3>Gallery</h3>${upload('gallery', 'Add photos', true)}</div>
					<div class="edit-shots"></div>
					<div class="insert"><h3>Banner</h3><small>2:1</small></div>
					<div class="media-fields">
						<div><div id="icon-preview"></div>${upload('icon', 'Change icon')}</div>
						<div><div id="cover-preview"></div>${upload('cover', 'Upload banner')}</div>
					</div>
					<label class="banner-source">Source<select name="source"></select></label>
					<label>Summary <small>Required</small><input name="summary" required></label>
					<label for="description">Description</label>
					<textarea name="description" id="description" placeholder="Markdown or HTML (optional)"></textarea>
					<div class="insert">${upload('inline', 'Insert images', true)}<small>Markdown + HTML</small></div>
				</div>
				<div class="editor-preview"><h3>Preview</h3><div class="preview-photos"></div><div class="rich"></div></div>
			</div>
			<footer><button class="link" type="button" data-restore>Restore sample</button><span role="status"></span>
				<button class="btn apply" type="submit">Apply locally</button></footer>
		</form>`;
		document.body.append(dialog);
		const form = dialog.querySelector('form'), { summary, description } = form.elements;
		const feedback = dialog.querySelector('[role=status]');
		let draft, pending = 0;
		function preview() {
			draft.description = description.value;
			render(dialog.querySelector('.rich'), draft);
		}
		function media() {
			dialog.querySelector('#icon-preview').innerHTML = art(p, false, draft);
			dialog.querySelector('#cover-preview').innerHTML = banner(p, draft);
			const photos = dialog.querySelector('.preview-photos');
			photos.innerHTML = gallery(p, draft);
			bindGallery(photos.querySelector('.shots'));
			photos.querySelectorAll('button').forEach(button => button.type = 'button');
			dialog.querySelector('.edit-shots').innerHTML = draft.gallery.map((file, i) => `
				<div><button type="button" data-pick="${i}" aria-pressed="${draft.selected === i}" title="Use photo ${i+1} as banner">
					<img src="${STORE.esc(url(file))}" alt="Photo ${i+1}"></button>
					<button type="button" data-remove="${i}" aria-label="Remove photo ${i+1}">&times;</button></div>`).join('');
			const source = form.elements.source;
			source.innerHTML = (draft.selected === -2 ? `<option value="-2">${design(draft)} + logo</option>` : '') +
				(draft.cover ? '<option value="-1">Uploaded banner</option>' : '') +
				draft.gallery.map((_, i) => `<option value="${i}">Photo ${i+1} + logo</option>`).join('');
			source.value = builtIn(draft) ? '-2' : String(draft.selected);
			source.parentNode.hidden = !source.options.length;
			Art.paint();
		}
		dialog.querySelector('.edit-shots').onclick = e => {
			const b = e.target.closest('button');
			if (!b) return;
			if (b.dataset.pick != null) draft.selected = +b.dataset.pick;
			else {
				const i = +b.dataset.remove;
				draft.gallery.splice(i, 1);
				if (i < draft.selected) draft.selected--;
				else if (i === draft.selected) draft.selected = !draft.gallery.length && draft.cover ? -1 : 0;
			}
			media();
		};
		function populate(value) {
			draft = { ...value, gallery: [...value.gallery], images: { ...value.images } };
			summary.value = draft.summary;
			description.value = draft.description;
			media();
			preview();
			feedback.textContent = '';
		}
		async function add(files, field) {
			const current = draft;
			feedback.textContent = '';
			pending++;
			form.querySelector('.apply').disabled = true;
			try {
				for (const file of files) {
					if (!accepted.split(',').includes(file.type)) throw new Error();
					const img = new Image();
					img.src = url(file);
					await img.decode();
					if (current !== draft || !dialog.open) return;
					if (field === 'inline') {
						let i = 1;
						const ext = file.type.split('/')[1];
						while (Object.hasOwn(draft.images, `image-${i}.${ext}`)) i++;
						const name = `image-${i}.${ext}`;
						draft.images[name] = file;
						const alt = file.name.replace(/\.[^.]+$/, '').replace(/[\[\]\\]/g, '');
						description.setRangeText(`\n\n![${alt}](${name})\n\n`, description.selectionStart, description.selectionEnd, 'end');
						description.focus();
						preview();
					} else if (field === 'gallery') {
						draft.gallery.push(file);
					} else {
						draft[field] = file;
						if (field === 'cover') draft.selected = -1;
						media();
					}
				}
			} catch {
				feedback.textContent = field === 'trailer' ? 'Choose a playable MP4 or WebM video.' : 'Choose a PNG, JPEG, GIF, WebP or AVIF image.';
			} finally {
				if (field === 'gallery' && current === draft && dialog.open) media();
				form.querySelector('.apply').disabled = --pending > 0;
			}
		}
		form.onchange = e => {
			if (e.target.name === 'source') {
				draft.selected = +e.target.value;
				media();
				return;
			}
			if (e.target.type !== 'file') return;
			add([...e.target.files], e.target.name);
			e.target.value = '';
		};
		description.oninput = preview;
		description.onpaste = e => {
			if (e.clipboardData.files.length) {
				e.preventDefault();
				add([...e.clipboardData.files], 'inline');
			}
		};
		description.ondragover = e => { if (e.dataTransfer.types.includes('Files')) e.preventDefault(); };
		description.ondrop = e => {
			if (!e.dataTransfer.files.length) return;
			e.preventDefault();
			add([...e.dataTransfer.files], 'inline');
		};
		dialog.querySelector('[data-close]').onclick = () => dialog.close();
		dialog.querySelector('[data-restore]').onclick = () => populate(sample(p));
		form.onsubmit = async e => {
			e.preventDefault();
			if (pending) return;
			draft.summary = summary.value.trim();
			draft.description = description.value.trim();
			if (!draft.summary) {
				feedback.textContent = 'Enter a summary.';
				return;
			}
			const images = Object.fromEntries(Object.entries(draft.images).filter(([key]) => draft.description.includes(key)));
			try { await save({ ...draft, images }); }
			catch { feedback.textContent = 'Could not save in this browser.'; return; }
			dialog.close();
			onSave();
		};
		dialog.onclose = () => {
			dialog.remove();
			releaseUnused();
		};
		dialog.showModal();
		populate(get(p));
	}
	return { ready, get, save, accepted, releaseUnused, art, render, edit, banner, bannerSrc, gallery, bindGallery, play, playButton, url, design, builtIn, sample };
})();
