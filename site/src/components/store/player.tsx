'use client';

// A listing's trailer in a dialog: play and pause, seeking, volume, speed and fullscreen, by
// button or by key (space or k, m, f and the arrows). The video loads only once the dialog opens,
// and stops and lets go of its file when it closes.

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { fill } from '@/lib/i18n/store-en';
import { clock, nextRate, seekStep } from '@/lib/store/player';
import { useStore } from './context';
import { layer, shut } from './gallery';
import { Icon } from './icons';

type Status = '' | 'buffering' | 'unavailable' | 'resume' | 'fullscreenUnavailable';

const filled = (part: number): CSSProperties => ({ '--fill': `${Math.round(100 * part)}%` }) as CSSProperties;

export function Player({ name, src, poster, onClose }: { name: string; src: string; poster?: string; onClose: () => void }) {
	const { d } = useStore();
	const p = d.player;
	const dialog = useRef<HTMLDialogElement>(null);
	const box = useRef<HTMLDivElement>(null);
	const video = useRef<HTMLVideoElement>(null);
	const [paused, setPaused] = useState(true);
	const [ended, setEnded] = useState(false);
	const [time, setTime] = useState(0);
	const [length, setLength] = useState(0);
	const [volume, setVolume] = useState(1);
	const [muted, setMuted] = useState(false);
	const [rate, setRate] = useState(1);
	const [full, setFull] = useState(false);
	const [status, setStatus] = useState<Status>('');

	const play = () => {
		const v = video.current;
		if (!v) return;
		if (!v.paused) return v.pause();
		v.play().catch(() => {
			if (!v.error) setStatus('resume');
		});
	};

	useEffect(() => {
		const el = dialog.current;
		const v = video.current;
		el?.showModal();
		v?.play().catch(() => {
			if (!v.error) setStatus('resume');
		});
		const close = () => el?.close();
		const screen = () => setFull(document.fullscreenElement === box.current);
		addEventListener('hashchange', close);
		document.addEventListener('fullscreenchange', screen);
		return () => {
			removeEventListener('hashchange', close);
			document.removeEventListener('fullscreenchange', screen);
			if (v) {
				v.pause();
				v.removeAttribute('src');
				v.load();
			}
			if (el?.open) el.close();
		};
	}, []);

	const timed = () => {
		const v = video.current;
		if (!v) return;
		setTime(v.currentTime);
		setLength(Number.isFinite(v.duration) ? v.duration : 0);
	};
	const sounded = () => {
		const v = video.current;
		if (!v) return;
		setVolume(v.volume);
		setMuted(v.muted);
	};
	const played = () => {
		const v = video.current;
		if (!v) return;
		setPaused(v.paused);
		setEnded(v.ended);
	};
	const toggleSound = () => {
		const v = video.current;
		if (!v) return;
		if (!v.volume) {
			v.volume = 1;
			v.muted = false;
		} else v.muted = !v.muted;
	};
	const toggleFull = async () => {
		try {
			if (document.fullscreenElement === box.current) await document.exitFullscreen();
			else await box.current?.requestFullscreen();
		} catch {
			setStatus('fullscreenUnavailable');
		}
	};
	const onKey = (e: KeyboardEvent<HTMLDialogElement>) => {
		if (e.ctrlKey || e.altKey || e.metaKey) return;
		const target = e.target as HTMLElement;
		const v = video.current;
		switch (e.key.toLowerCase()) {
			case ' ':
				if (target.matches('button')) return;
				play();
				break;
			case 'k':
				play();
				break;
			case 'm':
				toggleSound();
				break;
			case 'f':
				if (canFull) void toggleFull();
				break;
			case 'arrowleft':
			case 'arrowright':
				if (!v || target.matches('[data-volume]') || !length) return;
				v.currentTime += (e.key === 'ArrowLeft' ? -1 : 1) * seekStep(length);
				break;
			default:
				return;
		}
		e.preventDefault();
	};

	const canFull = document.fullscreenEnabled;
	const silent = muted || !volume;
	const shown = `${clock(time)} / ${length ? clock(length) : '--:--'}`;
	const toggleLabel = ended ? p.replay : paused ? p.play : p.pause;
	return createPortal(
		<dialog ref={dialog} className="viewer cinema" aria-label={fill(p.label, { name })} onClose={(e) => shut(e.currentTarget, onClose)} onKeyDown={onKey}>
			<div className="player" ref={box}>
				<header>
					<b>{name}</b>
					<i />
					<button type="button" title={p.close} aria-label={p.close} onClick={() => dialog.current?.close()}>
						<Icon name="close" size={20} />
					</button>
				</header>
				<div className="screen">
					<video
						ref={video}
						src={src}
						poster={poster}
						playsInline
						preload="metadata"
						onClick={play}
						onPlay={played}
						onPause={played}
						onEnded={played}
						onTimeUpdate={timed}
						onDurationChange={timed}
						onLoadedMetadata={timed}
						onVolumeChange={sounded}
						onRateChange={() => setRate(video.current?.playbackRate ?? 1)}
						onWaiting={() => setStatus('buffering')}
						onPlaying={() => setStatus('')}
						onCanPlay={() => setStatus((s) => (s === 'buffering' ? '' : s))}
						onError={() => setStatus('unavailable')}
					/>
					<span role="status">{status && p[status]}</span>
				</div>
				<div className="transport">
					<input
						type="range"
						min={0}
						max={length || 1}
						step={0.01}
						value={time}
						disabled={!length}
						aria-label={p.seek}
						aria-valuetext={shown}
						style={filled(length ? time / length : 0)}
						onChange={(e) => {
							if (video.current) video.current.currentTime = +e.target.value;
							setTime(+e.target.value);
						}}
					/>
					<button type="button" data-toggle title={toggleLabel} aria-label={toggleLabel} onClick={play} autoFocus>
						<Icon name={paused ? 'start' : 'pause'} size={20} />
					</button>
					<output aria-live="off">{shown}</output>
					<button type="button" title={silent ? p.unmute : p.mute} aria-label={silent ? p.unmute : p.mute} onClick={toggleSound}>
						<Icon name={silent ? 'muted' : 'sound'} size={20} />
					</button>
					<input
						type="range"
						data-volume
						min={0}
						max={1}
						step={0.05}
						value={silent ? 0 : volume}
						aria-label={p.volume}
						style={filled(silent ? 0 : volume)}
						onChange={(e) => {
							const v = video.current;
							if (!v) return;
							v.volume = +e.target.value;
							v.muted = false;
						}}
					/>
					<button
						type="button"
						title={p.speed}
						aria-label={p.speed}
						onClick={() => {
							if (video.current) video.current.playbackRate = nextRate(rate);
						}}
					>
						{rate}x
					</button>
					{canFull && (
						<button type="button" title={full ? p.exitFullscreen : p.fullscreen} aria-label={full ? p.exitFullscreen : p.fullscreen} onClick={toggleFull}>
							<Icon name={full ? 'shrink' : 'expand'} size={20} />
						</button>
					)}
				</div>
			</div>
		</dialog>,
		layer(),
	);
}

/** The button that opens a listing's trailer, and the player while it's open. */
export function TrailerButton({ name, src, poster, label }: { name: string; src: string; poster?: string; label: string }) {
	const [open, setOpen] = useState(false);
	return (
		<>
			<button type="button" className="play" onClick={() => setOpen(true)}>
				<Icon name="start" size={14} /> {label}
			</button>
			{open && <Player name={name} src={src} poster={poster} onClose={() => setOpen(false)} />}
		</>
	);
}
