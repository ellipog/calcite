'use client';

// A listing's video in a modal player: every control is a button or a slider, and the keys work as
// in common players (space or k to play, m to mute, f for full screen, arrows to seek).

import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { fill } from '@/lib/i18n/store-en';
import { useStore } from './context';
import { Icon } from './icons';

const RATES = [0.5, 0.75, 1, 1.25, 1.5, 2];
const clock = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

/** The element dialogs mount in, so the store's styles reach them. */
export const layer = () => document.querySelector<HTMLElement>('.store') ?? document.body;

/**
 * Runs a dialog's close handler only when it is really shut. Strict Mode mounts effects twice, so
 * the first cleanup's close event can arrive after the second mount has opened the dialog again.
 */
export const shut = (dialog: HTMLDialogElement, then: () => void) => {
	if (!dialog.open) then();
};

export function Player({ name, src, onClose }: { name: string; src: string; onClose: () => void }) {
	const { d } = useStore();
	const dialog = useRef<HTMLDialogElement>(null);
	const player = useRef<HTMLDivElement>(null);
	const video = useRef<HTMLVideoElement>(null);
	const [paused, setPaused] = useState(true);
	const [ended, setEnded] = useState(false);
	const [time, setTime] = useState(0);
	const [length, setLength] = useState(0);
	const [volume, setVolume] = useState(1);
	const [muted, setMuted] = useState(false);
	const [rate, setRate] = useState(1);
	const [status, setStatus] = useState('');
	const [full, setFull] = useState(false);
	const [canFull, setCanFull] = useState(false);

	useEffect(() => {
		const el = dialog.current;
		const v = video.current;
		if (!el || !v) return;
		setCanFull(document.fullscreenEnabled);
		el.showModal();
		v.src = src;
		v.play().catch(() => {
			if (!v.error) setStatus(d.player.resume);
		});
		return () => {
			v.pause();
			v.removeAttribute('src');
			v.load();
			if (el.open) el.close();
		};
	}, [src, d]);

	useEffect(() => {
		const onChange = () => setFull(document.fullscreenElement === player.current);
		document.addEventListener('fullscreenchange', onChange);
		return () => document.removeEventListener('fullscreenchange', onChange);
	}, []);

	const v = () => video.current;
	const toggle = () => {
		const el = v();
		if (!el) return;
		if (!el.paused) el.pause();
		else
			el.play().catch(() => {
				if (!el.error) setStatus(d.player.resume);
			});
	};
	const sound = () => {
		const el = v();
		if (!el) return;
		if (!el.volume) {
			el.volume = 1;
			el.muted = false;
		} else el.muted = !el.muted;
	};
	const fullscreen = async () => {
		try {
			if (document.fullscreenElement === player.current) await document.exitFullscreen();
			else await player.current?.requestFullscreen();
		} catch {
			setStatus(d.player.noFullscreen);
		}
	};
	const onKey = (e: KeyboardEvent) => {
		if (e.ctrlKey || e.altKey || e.metaKey) return;
		const el = v();
		switch (e.key.toLowerCase()) {
			case ' ':
				if ((e.target as HTMLElement).matches('button')) return;
				toggle();
				break;
			case 'k':
				toggle();
				break;
			case 'm':
				sound();
				break;
			case 'f':
				if (canFull) void fullscreen();
				break;
			case 'arrowleft':
			case 'arrowright':
				if (!el || (e.target as HTMLElement).getAttribute('data-volume') !== null || !length) return;
				el.currentTime += (e.key === 'ArrowLeft' ? -1 : 1) * Math.min(5, length / 10);
				break;
			default:
				return;
		}
		e.preventDefault();
	};
	const silent = muted || !volume;
	const shown = `${clock(time)} / ${length ? clock(length) : '--:--'}`;
	const playLabel = ended ? d.player.replay : paused ? d.player.play : d.player.pause;
	const soundLabel = silent ? d.player.unmute : d.player.mute;
	const fullLabel = full ? d.player.exitFullscreen : d.player.fullscreen;

	return createPortal(
		<dialog ref={dialog} className="viewer cinema" aria-label={fill(d.player.label, { name })} onClose={(e) => shut(e.currentTarget, onClose)} onKeyDown={onKey}>
			<div className="player" ref={player}>
				<header>
					<b>{name}</b>
					<i />
					<button type="button" title={d.player.close} aria-label={d.player.close} onClick={() => dialog.current?.close()}>
						<Icon name="close" size={20} />
					</button>
				</header>
				<div className="screen">
					<video
						ref={video}
						playsInline
						preload="metadata"
						onClick={toggle}
						onPlay={() => {
							setPaused(false);
							setEnded(false);
						}}
						onPause={() => setPaused(true)}
						onEnded={() => {
							setPaused(true);
							setEnded(true);
						}}
						onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
						onDurationChange={(e) => setLength(Number.isFinite(e.currentTarget.duration) ? e.currentTarget.duration : 0)}
						onLoadedMetadata={(e) => setLength(Number.isFinite(e.currentTarget.duration) ? e.currentTarget.duration : 0)}
						onVolumeChange={(e) => {
							setVolume(e.currentTarget.volume);
							setMuted(e.currentTarget.muted);
						}}
						onWaiting={() => setStatus(d.player.buffering)}
						onPlaying={() => setStatus('')}
						onCanPlay={() => setStatus('')}
						onError={() => setStatus(d.player.unavailable)}
					/>
					<span role="status">{status}</span>
				</div>
				<div className="transport">
					<input
						type="range"
						min={0}
						max={length || 1}
						step={0.01}
						value={time}
						disabled={!length}
						aria-label={d.player.seek}
						aria-valuetext={shown}
						style={{ '--fill': `${(100 * time) / (length || 1)}%` } as React.CSSProperties}
						onChange={(e) => {
							const el = v();
							if (el) el.currentTime = Number(e.target.value);
							setTime(Number(e.target.value));
						}}
					/>
					<button type="button" data-toggle autoFocus title={playLabel} aria-label={playLabel} onClick={toggle}>
						<Icon name={paused ? 'start' : 'pause'} size={20} />
					</button>
					<output aria-live="off">{shown}</output>
					<button type="button" title={soundLabel} aria-label={soundLabel} onClick={sound}>
						<Icon name={silent ? 'muted' : 'sound'} size={20} />
					</button>
					<input
						type="range"
						data-volume
						min={0}
						max={1}
						step={0.05}
						value={silent ? 0 : volume}
						aria-label={d.player.volume}
						style={{ '--fill': `${100 * (silent ? 0 : volume)}%` } as React.CSSProperties}
						onChange={(e) => {
							const el = v();
							if (!el) return;
							el.volume = Number(e.target.value);
							el.muted = false;
						}}
					/>
					<button
						type="button"
						title={d.player.speed}
						aria-label={fill(d.player.speedNamed, { rate: `${rate}x` })}
						onClick={() => {
							const next = RATES[(RATES.indexOf(rate) + 1) % RATES.length];
							const el = v();
							if (el) el.playbackRate = next;
							setRate(next);
						}}
					>
						{rate}x
					</button>
					{canFull && (
						<button type="button" title={fullLabel} aria-label={fullLabel} onClick={() => void fullscreen()}>
							<Icon name={full ? 'shrink' : 'expand'} size={20} />
						</button>
					)}
				</div>
			</div>
		</dialog>,
		layer(),
	);
}
