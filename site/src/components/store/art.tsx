'use client';

// The store's built-in pictures: banner plates for listings without screenshots, the listing's
// emblem over its banner, and the identicon beside a publisher's name.

import { useEffect, useRef } from 'react';
import type { BannerArt, Listing } from '@/lib/store/listing';
import { mediaUrl, type Media } from '@/lib/store/media';

// Each plate's sky top, horizon, light, then its far, middle and near ground.
const PRESETS: Record<BannerArt, string[]> = {
	Summit: ['#4665ba', '#bcf3ff', '#e7ffff', '#7899d4', '#3653a1', '#172d65'],
	Mesa: ['#e4585b', '#ffbb68', '#fff5bc', '#e47548', '#ad4148', '#542546'],
	Pines: ['#3e9c99', '#f6ecad', '#fffad9', '#81ba8f', '#286c64', '#123b44'],
	Moonrise: ['#171b53', '#7464be', '#fff3d4', '#9782d1', '#44408d', '#171b53'],
	Orchard: ['#eb91b0', '#ffdebe', '#fff2cf', '#e79599', '#bd587a', '#67254e'],
	Aurora: ['#09264d', '#54d5b6', '#baffde', '#41819a', '#144761', '#091d36'],
	Seabreeze: ['#2585cf', '#a8effa', '#fff9dd', '#45c9d1', '#1177a4', '#143970'],
	Dunes: ['#e17b4d', '#ffe6a5', '#ffffd9', '#efb656', '#c97843', '#723341'],
	Embers: ['#211431', '#ee603c', '#ffdb7d', '#c13435', '#691f35', '#2a142e'],
	Cobalt: ['#1838d0', '#9db4fd', '#f8f8f5', '#6688fb', '#2747d4', '#0d1f77'],
};
const NAMES = Object.keys(PRESETS) as BannerArt[];
export const PLATE_WIDTH = 192;
export const PLATE_HEIGHT = 96;

/** Draws a plate: a small, deterministic landscape. */
export function drawPlate(ctx: CanvasRenderingContext2D, name: BannerArt) {
	const [top, horizon, light, far, mid, near] = PRESETS[name];
	let seed = 19 + NAMES.indexOf(name);
	const rand = (n: number) => Math.floor(((seed = (seed * 16807) % 2147483647) / 2147483647) * n);
	const box = (x: number, y: number, w: number, h: number, color: string | CanvasGradient) => {
		ctx.fillStyle = color;
		ctx.fillRect(Math.floor(x), Math.floor(y), w, h);
	};
	const orb = (x: number, y: number, r: number, color: string) => {
		for (let i = -r; i <= r; i++) {
			const dx = Math.floor(Math.sqrt(r * r - i * i));
			box(x - dx, y + i, dx * 2 + 1, 1, color);
		}
	};
	const pine = (x: number, y: number, h: number, color: string) => {
		box(x - 1, y - h, 2, h, color);
		for (let i = 0; i < h - 4; i++) {
			const w = Math.floor(i * 0.2 + (i % 6) * 0.55);
			box(x - w, y - h + i, 2 * w + 1, 1, color);
		}
	};
	const sky = ctx.createLinearGradient(0, 0, 0, 68);
	sky.addColorStop(0, top);
	sky.addColorStop(1, horizon);
	box(0, 0, 192, 96, sky);
	if (['Moonrise', 'Aurora', 'Embers'].includes(name)) {
		for (let i = 0; i < 80; i++) box(rand(192), rand(55), 1, 1, light);
	} else {
		for (let i = 0; i < 11; i++) {
			const x = rand(180), y = rand(40) + 4;
			box(x, y, rand(28) + 8, 2, light);
			box(x + 5, y - 2, rand(10) + 3, 2, light);
		}
	}
	if (name === 'Aurora') {
		for (let x = 0; x < 192; x++) {
			const y = Math.floor(25 + 12 * Math.sin(x / 19) + 4 * Math.cos(x / 8));
			const stripe = ctx.createLinearGradient(0, y - 22, 0, y);
			stripe.addColorStop(0, '#7dfcca00');
			stripe.addColorStop(1, rand(3) ? '#45efb79c' : '#76fce2b8');
			box(x, y - 22, 1, 22, stripe);
		}
	} else {
		orb(147, name === 'Mesa' ? 42 : 24, ['Moonrise', 'Mesa', 'Dunes'].includes(name) ? 18 : 9, light);
	}
	for (const [layer, color] of [far, mid, near].entries()) {
		const phase = rand(20), floor = 52 + layer * 17;
		for (let x = 0; x < 192; x++) {
			let y = floor + 7 * Math.cos(x / 18 + phase) + 4 * Math.cos(x / 8 + phase);
			if (['Summit', 'Cobalt', 'Embers'].includes(name)) {
				y = floor + 5 - Math.abs(32 - ((x + phase * 3) % 64)) * 1.1 + rand(3);
				if (name === 'Summit' && y < floor - 20) box(x, y, 1, 11 - rand(5), light);
				else box(x, y, 1, 11, color);
				y += 7;
			}
			if (name === 'Mesa') y = floor - (Math.sin(x / 12 + phase) > 0.42 ? 21 : 0) - rand(2);
			if (name === 'Dunes') y = floor + 12 * Math.cos(x / 27 + phase);
			box(x, y, 1, 96, color);
			if (['Pines', 'Aurora', 'Moonrise'].includes(name) && !rand(6)) pine(x, y, 7 + layer * 6 + rand(9), color);
		}
	}
	if (['Seabreeze', 'Moonrise', 'Embers'].includes(name)) {
		box(0, 65, 192, 31, name === 'Embers' ? horizon : mid);
		for (let i = 0; i < 130; i++) {
			const x = rand(192);
			box(x, 65 + rand(31), rand(13) + 1, 1, Math.abs(x - 142) < 16 ? light : rand(2) ? near : far);
		}
	}
	if (name === 'Orchard') {
		for (const x of [12, 45, 156, 183]) {
			box(x, 26, 5, 70, near);
			for (let i = 0; i < 12; i++) orb(x + rand(35) - 15, rand(30) + 7, rand(12) + 5, [near, mid, far][Math.floor(i / 4)]);
		}
		for (let i = 0; i < 60; i++) box(rand(192), rand(85), 2, 1, light);
	}
	if (name === 'Seabreeze') {
		box(34, 56, 3, 17, near);
		box(24, 72, 22, 3, near);
		box(28, 75, 14, 2, near);
		for (let i = 0; i < 14; i++) box(33 - i / 2, 56 + i, 1 + Math.floor(i / 2), 1, light);
	}
	if (name === 'Cobalt') {
		for (let x = 0; x < 192; x++) {
			const h = rand(32);
			box(x * 3, 96 - h, 5, h, near);
			for (let i = 0; i < h - 3; i += 4) if (rand(2)) box(x * 3 + 1, 98 - h + i, 1, 2, light);
		}
	}
}

const plates = new Map<BannerArt, HTMLCanvasElement>();

function plate(name: BannerArt): HTMLCanvasElement {
	let c = plates.get(name);
	if (!c) {
		c = document.createElement('canvas');
		c.width = PLATE_WIDTH;
		c.height = PLATE_HEIGHT;
		const ctx = c.getContext('2d');
		if (ctx) drawPlate(ctx, name);
		plates.set(name, c);
	}
	return c;
}

/** A built-in banner plate. */
export function Backdrop({ name, className = 'scene' }: { name: BannerArt; className?: string }) {
	const ref = useRef<HTMLCanvasElement>(null);
	useEffect(() => {
		const ctx = ref.current?.getContext('2d');
		if (ctx) ctx.drawImage(plate(name), 0, 0);
	}, [name]);
	return <canvas ref={ref} aria-hidden="true" className={className} width={PLATE_WIDTH} height={PLATE_HEIGHT} />;
}

export function Emblem({ listing }: { listing: Listing }) {
	if (!listing.icon) return <span aria-hidden="true" className="emblem blank" />;
	// eslint-disable-next-line @next/next/no-img-element
	return <img className="emblem" alt="" src={mediaUrl(listing.icon)} />;
}

/** A listing's banner: its first screenshot, or else its built-in plate, with its emblem over it.
 *  `scene` shows another picture in its place. */
export function Banner({ listing, scene }: { listing: Listing; scene?: Media }) {
	const builtIn = !listing.gallery.length;
	const picture = scene ?? listing.gallery[0]?.media;
	return (
		<span className={builtIn ? 'banner built-in' : 'banner'}>
			{picture ? (
				// eslint-disable-next-line @next/next/no-img-element
				<img className="scene" alt="" src={mediaUrl(picture)} />
			) : (
				<Backdrop name={listing.banner} />
			)}
			{listing.icon && <Emblem listing={listing} />}
		</span>
	);
}

/** A 7 by 7 mirrored identicon, coloured from the account. */
export function Avatar({ seed: from }: { seed: string }) {
	let seed = [...from].reduce((n, c) => (31 * n + c.charCodeAt(0)) >>> 0, 0);
	const hue = seed % 360;
	const blocks: string[] = [];
	for (let y = 1; y < 6; y++) {
		for (let x = 1; x < 4; x++) {
			seed = (seed * 16807) % 2147483647;
			if (seed % 2) blocks.push(`M${x} ${y}h1v1h-1zM${6 - x} ${y}h1v1h-1z`);
		}
	}
	return (
		<svg className="avatar" aria-hidden="true" viewBox="0 0 7 7" shapeRendering="crispEdges" fill={`hsl(${hue},52%,44%)`}>
			<rect width="7" height="7" fill={`hsl(${hue},51%,93%)`} />
			<path d={blocks.join('')} />
		</svg>
	);
}

/** The publisher's name as text beside its identicon. Profiles come later (CAL-1930). */
export function Byline({ publisher }: { publisher: Listing['publisher'] }) {
	return (
		<span className="creator">
			<Avatar seed={`${publisher.provider}:${publisher.account_id}`} />
			<span>{publisher.display_name}</span>
		</span>
	);
}
