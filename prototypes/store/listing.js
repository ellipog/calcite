const Listing = (() => {
	const {art,banner,design,builtIn,url} = Publisher;
	const sections = {banner:'Banner',gallery:'Gallery',description:'Text',preview:'Preview'};
	const copy = value => ({...value,gallery:[...value.gallery],images:{...value.images}});
	const source = d => builtIn(d) ? 'design' : d.selected < 0 ? 'upload' : 'photo';
	const current = d => ({design:design(d),upload:'Custom image',photo:`Photo ${d.selected+1}`})[source(d)];
	let guard;

	function upload(field,label) {
		const accept = field === 'trailer' ? 'video/webm,video/mp4' : Publisher.accepted;
		return `<label class="btn upload">${label}<input type="file" name="${field}" aria-label="${label}"
			accept="${accept}" ${['gallery','inline'].includes(field) ? 'multiple' : ''}></label>`;
	}
	async function validate(file,field) {
		if (field === 'trailer') {
			const video = document.createElement('video');
			if (!video.canPlayType(file.type)) throw Error();
			await new Promise((resolve,reject) => {
				video.onloadeddata = resolve;
				video.onerror = reject;
				video.src = url(file);
			});
		} else {
			if (!Publisher.accepted.split(',').includes(file.type)) throw Error();
			const img = new Image();
			img.src = url(file);
			await img.decode();
		}
	}

	function open(project,value,initial,commit,artworkOnly = false) {
		let draft = copy(value), section = initial || 'banner';
		let dirty = false, busy = false, undo, selected = 0;
		const dialog = document.createElement('dialog');
		dialog.className = 'listing-desk';
		dialog.setAttribute('aria-labelledby','edit-heading');
		dialog.style.setProperty('--screen',`url(${Art.editorDither()})`);
		dialog.innerHTML = `<header>
			<h2 id="edit-heading" tabindex="-1" autofocus>${esc(project.name)}</h2>
			${artworkOnly ? '' : `<nav aria-label="Edit listing">${Object.entries(sections).map(([id,label]) =>
				`<button data-section="${id}">${label}</button>`).join('')}</nav>`}
			<button class="btn" data-close>Close</button>
		</header>
		<div class="desk-body">
			<section data-pane="banner">
				<div class="proof">
					<div class="desk-line"><h3>Store banner <small>2:1</small></h3>${upload('cover','Upload banner')}</div>
					<div class="banner-proof" data-drop="cover" role="img"></div>
					<div class="crop" hidden><label>Position <input type="range" min="0" max="100" name="position"></label>
						<button class="link" data-center>Center</button></div>
					<div class="project-icon"></div>
				</div>
				<div class="library" data-options></div>
			</section>
			<section data-pane="gallery" hidden>
				<div class="gallery-proof">
					<div class="desk-line"><h3 data-current-photo></h3><small data-count></small></div>
					<div class="selected-photo"></div>
					<div class="gallery-controls"></div>
				</div>
				<div class="gallery-files">
					<div class="desk-line"><h3>Gallery</h3>${upload('gallery','Add photos')}</div>
					<div class="photo-wall"></div>
					<div class="trailer-row"></div>
				</div>
			</section>
			<section data-pane="description" hidden>
				<div class="copy-fields">
					<label>Summary <small>Required</small><small data-length></small>
						<textarea name="summary" rows="2" maxlength="240" required></textarea></label>
					<div class="desk-line"><label for="listing-description">Description <small>Optional</small></label>${upload('inline','Insert image')}</div>
					<textarea id="listing-description" name="description" placeholder="Markdown or HTML"></textarea>
				</div>
				<div class="copy-proof"><h3>Preview</h3><p></p><div class="rich"></div></div>
			</section>
			<section data-pane="preview" hidden></section>
		</div>
		<footer><div class="desk-status"><span role="status"></span><button data-undo class="link" hidden>Undo</button></div>
			<button class="link" data-reset-edit>Revert</button>
			<button class="action" data-save-edit>${artworkOnly ? 'Use artwork' : 'Save changes'}</button>
		</footer>`;
		const find = selector => dialog.querySelector(selector);
		const summary = find('[name=summary]'), description = find('[name=description]');
		const feedback = find('[role=status]'), body = find('.desk-body');
		const frame = find('.banner-proof'), position = find('[name=position]');
		function reposition(point) {
			position.value = point;
			draft.position = +position.value;
			frame.querySelector('.banner').style.setProperty('--focus',`${draft.position}%`);
			changed();
		}
		// Map pointer distance to the part of the image outside the 2:1 viewport.
		frame.onpointerdown = e => {
			if (!e.isPrimary || e.button !== 0 || !frame.hasAttribute('data-crop')) return;
			const image = frame.querySelector('.scene');
			const ratio = image.naturalWidth/image.naturalHeight;
			const horizontal = ratio > 2;
			const extra = horizontal ? image.clientHeight*ratio-image.clientWidth : image.clientWidth/ratio-image.clientHeight;
			if (extra <= 0) return;
			const start = +position.value;
			frame.setPointerCapture(e.pointerId);
			frame.onpointermove = move => {
				const delta = horizontal ? move.clientX-e.clientX : move.clientY-e.clientY;
				reposition(start - 100*delta/extra);
			};
			frame.onlostpointercapture = () => { frame.onpointermove = null; };
		};
		function status(message,restore) {
			feedback.textContent = message || (dirty ? 'Unsaved changes' : artworkOnly ? '' : 'Local preview');
			undo = restore;
			find('[data-undo]').hidden = !restore;
			find('[data-reset-edit]').disabled = !dirty || busy;
			find('[data-save-edit]').disabled = busy || (!dirty && !artworkOnly);
		}
		function changed(message,restore) {
			dirty = true;
			status(message,restore);
		}
		function proof() {
			const crop = find('.crop');
			frame.innerHTML = banner(project,draft);
			frame.setAttribute('aria-label',`2:1 banner: ${current(draft)}`);
			const scene = frame.querySelector('img.scene');
			crop.hidden = true;
			frame.removeAttribute('data-crop');
			if (scene && !builtIn(draft)) {
				const adjust = () => {
					if (!scene.isConnected) return;
					const aspect = scene.naturalWidth / scene.naturalHeight;
					crop.hidden = Math.abs(aspect-2) < .01;
					if (!crop.hidden) frame.dataset.crop = aspect > 2 ? 'x' : 'y';
					position.value = draft.position ?? 50;
				};
				if (scene.complete) adjust();
				else scene.onload = adjust;
			}
			find('.project-icon').innerHTML = `${art(project,false,draft)}${upload('icon','Change icon')}
				${source(draft) === 'photo' ? `<label><input type="checkbox" name="logo" ${draft.showLogo === false ? '' : 'checked'}> Show on banner</label>` : ''}`;
			Art.paint();
		}
		function options() {
			const target = find('[data-options]');
			const images = draft.gallery.map((file,i) => `<button data-pick="${i}" aria-pressed="${draft.selected === i}" aria-label="Use photo ${i+1}">
				<img src="${esc(url(file))}" alt=""></button>`);
			if (draft.cover) images.unshift(`<button data-pick="-1" aria-pressed="${draft.selected === -1}" aria-label="Use custom image">
				<img src="${esc(url(draft.cover))}" alt=""><small>Upload</small></button>`);
			target.innerHTML = `${images.length ? `<div class="desk-line"><h3>Photos</h3>${upload('gallery','Add photos')}</div>
				<div class="photo-grid" data-drop="gallery">${images.join('')}</div>` : ''}
				<div class="desk-line"><h3>Designs</h3></div>
				<div class="design-grid">${Art.presets.map(name =>
					`<button data-design="${name}" title="${name}" aria-label="${name}" aria-pressed="${builtIn(draft) && design(draft) === name}">
						<img alt="" src="${Art.backdrop(name)}"><span>${name}</span></button>`).join('')}</div>`;
			revealSelection(find('.photo-grid'));
		}
		function revealSelection(grid) {
			const active = grid?.querySelector('[aria-pressed=true]');
			if (!active) return;
			if (grid.scrollHeight > grid.clientHeight) grid.scrollTop = active.offsetTop - 4;
			if (grid.scrollWidth > grid.clientWidth) grid.scrollLeft = active.offsetLeft + (active.offsetWidth-grid.clientWidth)/2;
		}
		function pick(index,preset) {
			if (draft.selected !== index) delete draft.position;
			draft.selected = index;
			if (preset) draft.preset = preset;
			changed();
			proof();
			dialog.querySelectorAll('[data-pick],[data-design]').forEach(b => b.setAttribute('aria-pressed',
				preset ? b.dataset.design === preset : Number(b.dataset.pick) === index));
			if (section === 'banner' && frame.getBoundingClientRect().top < body.getBoundingClientRect().top) body.scrollTop = 0;
		}
		function controls() {
			const total = draft.gallery.length;
			const active = selected === draft.selected;
			find('[data-current-photo]').textContent = total ? `Photo ${selected+1}` : 'Photos';
			find('[data-count]').textContent = total ? `${selected+1} / ${total}` : '';
			find('.selected-photo').innerHTML = total ? `<img src="${esc(url(draft.gallery[selected]))}" alt="Photo ${selected+1}">` :
				`<div class="drop-area" data-drop="gallery">${upload('gallery','Choose photos')}<small>or drop them here</small></div>`;
			find('.gallery-controls').innerHTML = total ? `
				<button class="btn" data-move="-1" aria-label="Move earlier" ${!selected ? 'disabled' : ''}>${icon('back',16)}</button>
				<button class="btn" data-move="1" aria-label="Move later" ${selected === total-1 ? 'disabled' : ''}>${icon('arrow',16)}</button>
				<button class="btn" data-banner ${active ? 'disabled' : ''}>${active ? 'Current banner' : 'Use as banner'}</button>
				<button class="link" data-remove aria-label="Remove photo ${selected+1}">Remove</button>` : '';
			dialog.querySelectorAll('[data-photo]').forEach(b => b.setAttribute('aria-pressed',+b.dataset.photo === selected));
		}
		function gallery() {
			selected = Math.min(selected,Math.max(0,draft.gallery.length-1));
			find('.gallery-files .desk-line').hidden = !draft.gallery.length;
			find('.photo-wall').innerHTML = draft.gallery.map((file,i) =>
				`<button draggable="true" data-photo="${i}" aria-label="Photo ${i+1}${i === draft.selected ? ', banner' : ''}"><img draggable="false" alt="" src="${esc(url(file))}">
					<small>${i+1}${i === draft.selected ? ' / Banner' : ''}</small></button>`).join('');
			controls();
			revealSelection(find('.photo-wall'));
			find('.trailer-row').innerHTML = `<h3>Video</h3>${draft.trailer ?
				`<button class="btn" data-watch>${icon('play',15)}Play</button><button class="link" data-cut>Remove</button>` : ''}
				${upload('trailer',draft.trailer ? 'Replace video' : 'Add video')}`;
		}
		function copyPreview() {
			find('[data-length]').textContent = `${summary.value.length} / 240`;
			find('.copy-proof p').textContent = summary.value;
			Publisher.render(find('.copy-proof .rich'),draft);
		}
		function preview() {
			const pane = find('[data-pane=preview]');
			pane.innerHTML = `<div><h3>Store card</h3>${banner(project,draft)}
				<h2>${esc(project.name)}</h2><p>${esc(draft.summary)}</p></div>
				<div><h3>Project page</h3>${draft.gallery.length ? '' : banner(project,draft)}${Publisher.gallery(project,draft)}<div class="rich"></div></div>`;
			const play = pane.querySelector('[data-play]');
			if (play) play.onclick = e => { e.stopPropagation(); Publisher.play(project,draft); };
			Publisher.bindGallery(pane.querySelector('.shots'));
			Publisher.render(pane.querySelector('.rich'),draft);
			Art.paint();
		}
		function show(next) {
			section = next;
			dialog.querySelectorAll('[data-section]').forEach(b => b.setAttribute('aria-pressed',b.dataset.section === section));
			dialog.querySelectorAll('[data-pane]').forEach(pane => pane.hidden = pane.dataset.pane !== section);
			if (section === 'banner') { proof(); options(); }
			if (section === 'gallery') gallery();
			if (section === 'description') {
				summary.value = draft.summary;
				description.value = draft.description;
				copyPreview();
			}
			if (section === 'preview') preview();
			else find('[data-pane=preview]').replaceChildren();
			if (section !== 'description') find('.copy-proof .rich').replaceChildren();
			body.scrollTop = 0;
		}
		function insert(file) {
			let i = 1;
			const ext = file.type.split('/')[1];
			while (Object.hasOwn(draft.images, `image-${i}.${ext}`)) i++;
			const name = `image-${i}.${ext}`;
			draft.images[name] = file;
			const alt = file.name.replace(/\.[^.]+$/,'').replace(/[\[\]\\]/g,'');
			description.setRangeText(`\n\n![${alt}](${name})\n\n`,description.selectionStart,description.selectionEnd,'end');
			draft.description = description.value;
			description.focus();
			copyPreview();
		}
		async function add(files,field) {
			if (busy || !files.length) return;
			busy = true;
			body.inert = true;
			status('Reading files...');
			let message;
			try {
				for (const file of files) await validate(file,field);
				if (!dialog.open) return;
				if (field === 'gallery') {
					selected = draft.gallery.length;
					draft.gallery.push(...files);
					if (section === 'banner' || (!selected && !draft.cover && draft.selected !== -2)) pick(selected);
				} else if (field === 'inline') {
					files.forEach(insert);
				} else {
					draft[field] = files[0];
					if (field === 'cover') { delete draft.position; pick(-1); }
				}
				dirty = true;
				if (section === 'banner') { proof(); options(); }
				if (section === 'gallery') gallery();
			} catch {
				message = field === 'trailer' ? 'Choose a playable MP4 or WebM.' : 'Choose PNG, JPEG, GIF, WebP or AVIF images.';
			} finally {
				busy = false;
				body.inert = false;
				status(message);
				if (field === 'inline') description.focus();
			}
		}
		function remove(field) {
			const old = copy(draft), at = selected;
			if (field === 'trailer') draft.trailer = null;
			else {
				draft.gallery.splice(selected,1);
				if (draft.selected === selected) {
					draft.selected = !draft.gallery.length && draft.cover ? -1 : 0;
					delete draft.position;
				} else if (draft.selected > selected) draft.selected--;
			}
			gallery();
			changed(field === 'trailer' ? 'Video removed' : `Photo ${at+1} removed`,() => {
				draft = old;
				selected = at;
				show(section);
				changed();
			});
			find('[data-undo]').focus();
		}
		function move(to) {
			if (selected === to || to < 0 || to >= draft.gallery.length) return;
			// Track the selected occurrence, even if two photos use the same file.
			if (draft.selected === selected) draft.selected = to;
			else if (selected < draft.selected && draft.selected <= to) draft.selected--;
			else if (to <= draft.selected && draft.selected < selected) draft.selected++;
			draft.gallery.splice(to,0,...draft.gallery.splice(selected,1));
			selected = to;
			gallery();
			changed();
			find(`[data-photo="${selected}"]`).focus();
		}
		dialog.oninput = e => {
			const input = e.target;
			if (input === summary || input === description) {
				draft[input.name] = input.value;
				copyPreview();
			} else if (input.name === 'position') {
				reposition(input.value);
				return;
			} else if (input.name === 'logo') {
				draft.showLogo = input.checked;
				find('.banner-proof').innerHTML = banner(project,draft);
				Art.paint();
			} else return;
			changed();
		};
		dialog.onchange = e => {
			if (e.target.type !== 'file') return;
			add([...e.target.files],e.target.name);
			e.target.value = '';
		};
		description.onpaste = e => {
			if (!e.clipboardData.files.length) return;
			e.preventDefault();
			add([...e.clipboardData.files],'inline');
		};
		const wall = find('.photo-wall');
		let dragging;
		function clearTarget() {
			wall.querySelector('[data-target]')?.removeAttribute('data-target');
		}
		wall.ondragstart = e => {
			const tile = e.target.closest('[data-photo]');
			if (!tile) return;
			dragging = +tile.dataset.photo;
			e.dataTransfer.effectAllowed = 'move';
			e.dataTransfer.setData('text/plain',tile.getAttribute('aria-label'));
		};
		wall.ondragend = () => { dragging = undefined; clearTarget(); };
		dialog.ondragover = e => {
			if (e.dataTransfer.types.includes('Files')) e.preventDefault();
			if (dragging == null) return;
			clearTarget();
			const tile = e.target.closest('[data-photo]');
			if (!tile) return;
			e.preventDefault();
			tile.setAttribute('data-target','');
		};
		dialog.ondrop = e => {
			if (dragging != null) {
				e.preventDefault();
				const tile = e.target.closest('[data-photo]');
				if (tile) {
					selected = dragging;
					move(+tile.dataset.photo);
				}
				dragging = undefined;
				clearTarget();
				return;
			}
			if (!e.dataTransfer.files.length) return;
			e.preventDefault();
			const target = e.target.closest('[data-drop],.upload');
			const field = target?.dataset.drop || target?.querySelector('input').name ||
				({gallery:'gallery',banner:'cover',description:'inline'})[section];
			if (field) add([...e.dataTransfer.files],field);
		};
		function confirmLoss(close,afterDiscard) {
			if (busy || dialog.querySelector('.loss-prompt[open]')) return;
			if (!dirty) { dialog.close(); return; }
			const prompt = document.createElement('dialog');
			prompt.className = 'loss-prompt';
			prompt.innerHTML = `<h3>${close ? 'Discard unsaved changes?' : 'Revert to saved listing?'}</h3>
				<button class="btn" autofocus>Keep editing</button><button class="action">${close ? 'Discard' : 'Revert'}</button>`;
			dialog.append(prompt);
			prompt.onclose = () => prompt.remove();
			prompt.querySelector('.btn').onclick = () => prompt.close();
			prompt.querySelector('.action').onclick = () => {
				prompt.close();
				if (close) { dialog.close(); afterDiscard?.(); }
				else { draft = copy(value); dirty = false; show(section); status(); }
			};
			prompt.showModal();
		}
		async function save() {
			if (busy) return;
			if (!artworkOnly && !draft.summary.trim()) {
				show('description');
				summary.focus();
				status('Enter a summary.');
				return;
			}
			busy = true;
			dialog.inert = true;
			status('Saving...');
			const images = Object.fromEntries(Object.entries(draft.images).filter(([key]) => draft.description.includes(key)));
			try {
				await commit({...draft,summary:draft.summary.trim(),description:draft.description.trim(),images});
				dialog.close();
			} catch {
				busy = false;
				dialog.inert = false;
				status('Could not save in this browser.');
			}
		}
		dialog.onclick = e => {
			const b = e.target.closest('button');
			if (!b || busy) return;
			const d = b.dataset;
			if (d.section) show(d.section);
			if (d.design) pick(-2,d.design);
			if (d.pick != null) pick(+d.pick);
			if (d.photo != null) { selected = +d.photo; controls(); }
			if (d.move) move(selected + Number(d.move));
			if ('banner' in d) {
				pick(selected);
				gallery();
				status(`Photo ${selected+1} set as banner`);
				find(`[data-photo="${selected}"]`).focus({preventScroll:true});
			}
			if ('center' in d) reposition(50);
			if ('remove' in d) remove('gallery');
			if ('watch' in d) Publisher.play(project,draft);
			if ('cut' in d) remove('trailer');
			if ('undo' in d) undo?.();
			if ('close' in d) confirmLoss(true);
			if ('resetEdit' in d) confirmLoss(false);
			if ('saveEdit' in d) save();
		};
		dialog.oncancel = e => { e.preventDefault(); confirmLoss(true); };
		dialog.onkeydown = e => {
			if ((e.metaKey || e.ctrlKey) && e.key === 's') {
				e.preventDefault();
				if (!dialog.querySelector('dialog[open]')) save();
			}
		};
		function leave(event) {
			if (!dialog.open) return true;
			if (!dirty && !busy) { dialog.close(); return true; }
			history.replaceState(history.state,'',event.oldURL);
			confirmLoss(true,() => location.assign(event.newURL));
			return false;
		}
		function unload(event) {
			if (dialog.open && (dirty || busy)) event.preventDefault();
		}
		guard = leave;
		addEventListener('beforeunload',unload);
		dialog.onclose = () => {
			if (guard === leave) guard = null;
			removeEventListener('beforeunload',unload);
			dialog.remove();
			if (!artworkOnly) Publisher.releaseUnused();
		};
		document.body.append(dialog);
		dialog.showModal();
		show(section);
		status();
	}
	return {open, canLeave:event => !guard || guard(event)};
})();
