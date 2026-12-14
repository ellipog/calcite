function openTrailer(name,src) {
	const paths = {
		play:'M4 2H7V4H10V6H13V8H16V10H20V14H16V16H13V18H10V20H7V22H4Z',
		pause:'M4 3H10V21H4ZM14 3H20V21H14Z',
		sound:'M1 8H6V6H8V4H12V20H8V18H6V16H1ZM15 8H17V16H15ZM19 5H21V8H23V16H21V19H19V15H21V9H19Z',
		muted:'M1 8H6V6H8V4H12V20H8V18H6V16H1ZM14 8H17V10H20V8H23V11H21V13H23V16H20V14H17V16H14V13H16V11H14Z',
		expand:'M2 2H10V5H5V10H2ZM14 2H22V10H19V5H14ZM2 14H5V19H10V22H2ZM19 14H22V22H14V19H19Z',
		shrink:'M7 2H10V10H2V7H7ZM14 2H17V7H22V10H14ZM2 14H10V22H7V17H2ZM14 14H22V17H17V22H14Z',
		close:'M3 5L5 3L12 10L19 3L21 5L14 12L21 19L19 21L12 14L5 21L3 19L10 12Z',
	};
	const dialog = document.createElement('dialog');
	dialog.className = 'viewer cinema';
	dialog.setAttribute('aria-label',`${name} video`);
	dialog.innerHTML = `<div class="player">
		<header><b>${esc(name)}</b><i></i><button data-close></button></header>
		<div class="screen"><video playsinline preload="metadata"></video><span role="status"></span></div>
		<div class="transport">
			<input type="range" min="0" max="1" step="0.01" value="0" aria-label="Seek" disabled>
			<button data-toggle autofocus></button><output aria-live="off"></output>
			<button data-sound></button><input type="range" aria-label="Volume" min="0" max="1" step=".05" value="1">
			<button data-rate title="Playback speed" aria-label="Playback speed">1x</button>
			<button data-full></button>
		</div></div>`;
	const find = s => dialog.querySelector(s);
	const player = find('.player'), video = find('video'), status = find('[role=status]');
	const seek = find('[aria-label=Seek]'), volume = find('[aria-label=Volume]');
	const toggle = find('[data-toggle]'), sound = find('[data-sound]'), full = find('[data-full]');
	const time = t => `${Math.floor(t/60)}:${String(Math.floor(t%60)).padStart(2,'0')}`;
	function glyph(button,key,label) {
		button.title = label;
		button.setAttribute('aria-label',label);
		button.innerHTML = `<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${paths[key]}"/></svg>`;
	}
	function progress() {
		const length = Number.isFinite(video.duration) ? video.duration : 0;
		seek.disabled = !length;
		seek.max = length || 1;
		seek.value = video.currentTime;
		seek.style.setProperty('--fill',`${100*seek.value/seek.max}%`);
		const clock = `${time(video.currentTime)} / ${length ? time(length) : '--:--'}`;
		find('output').textContent = clock;
		seek.setAttribute('aria-valuetext',clock);
	}
	function playback() {
		glyph(toggle,video.paused ? 'play' : 'pause',video.ended ? 'Replay' : video.paused ? 'Play' : 'Pause');
	}
	function audio() {
		const silent = video.muted || !video.volume;
		volume.value = silent ? 0 : video.volume;
		volume.style.setProperty('--fill',`${100*volume.value}%`);
		glyph(sound,silent ? 'muted' : 'sound',silent ? 'Unmute' : 'Mute');
	}
	function play() {
		if (!video.paused) return video.pause();
		video.play().catch(() => { if (!video.error) status.textContent = 'Press play to resume'; });
	}
	glyph(find('[data-close]'),'close','Close video');
	find('[data-close]').onclick = () => dialog.close();
	toggle.onclick = video.onclick = play;
	video.onplay = video.onpause = video.onended = playback;
	video.ontimeupdate = video.ondurationchange = video.onloadedmetadata = progress;
	video.onvolumechange = audio;
	video.onwaiting = () => status.textContent = 'Buffering';
	video.onplaying = video.oncanplay = () => status.textContent = '';
	video.onerror = () => status.textContent = 'Video unavailable';
	seek.oninput = () => { video.currentTime = +seek.value; progress(); };
	sound.onclick = () => {
		if (!video.volume) { video.volume = 1; video.muted = false; }
		else video.muted = !video.muted;
	};
	volume.oninput = () => { video.volume = +volume.value; video.muted = false; };
	find('[data-rate]').onclick = e => {
		const rates = [.5,.75,1,1.25,1.5,2];
		video.playbackRate = rates[(rates.indexOf(video.playbackRate)+1)%rates.length];
		e.currentTarget.textContent = `${video.playbackRate}x`;
	};
	glyph(full,'expand','Fullscreen');
	full.hidden = !document.fullscreenEnabled;
	full.onclick = async () => {
		try {
			if (document.fullscreenElement === player) await document.exitFullscreen();
			else await player.requestFullscreen();
		} catch { status.textContent = 'Fullscreen unavailable'; }
	};
	player.onfullscreenchange = () => document.fullscreenElement === player ?
		glyph(full,'shrink','Exit fullscreen') : glyph(full,'expand','Fullscreen');
	dialog.onkeydown = e => {
		if (e.ctrlKey || e.altKey || e.metaKey) return;
		switch (e.key.toLowerCase()) {
			case ' ':
				if (e.target.matches('button')) return;
				play(); break;
			case 'k': play(); break;
			case 'm': sound.click(); break;
			case 'f': if (!full.hidden) full.click(); break;
			case 'arrowleft': case 'arrowright':
				if (e.target === volume || seek.disabled) return;
				video.currentTime += (e.key === 'ArrowLeft' ? -1 : 1)*Math.min(5,video.duration/10);
				break;
			default: return;
		}
		e.preventDefault();
	};
	const close = () => dialog.close();
	addEventListener('hashchange',close);
	dialog.onclose = () => {
		removeEventListener('hashchange',close);
		video.pause();
		video.removeAttribute('src');
		video.load();
		dialog.remove();
	};
	document.body.append(dialog);
	playback(); audio(); progress();
	dialog.showModal();
	video.src = src;
	play();
}
