'use client';

// The store's own pictures: a listing's picture and icon, drawn from its ID when it has none, and
// an account's identicon.

import { useEffect, useRef } from 'react';
import { surface } from '@/lib/dither/canvas';
import { live } from '@/lib/dither/ink';
import { iconBits, sceneBits } from '@/lib/store/art';
import { avatarPattern } from '@/lib/store/creators';
import { objectPosition, type Image, type Listing } from '@/lib/store/listing';
import { StoreImage } from './store-image';

/** Draws `seed`'s crystal into its box, in whole screen pixels, when it comes near the window and
 *  again when its size changes. */
export function Crystal({ seed, icon = false, className }: { seed: string; icon?: boolean; className?: string }) {
	const ref = useRef<HTMLCanvasElement>(null);
	useEffect(() => {
		const canvas = ref.current;
		if (!canvas) return;
		let near = false;
		let drawn = '';
		const draw = () => {
			const { width, height } = canvas.getBoundingClientRect();
			const size = `${Math.round(width)} ${Math.round(height)} ${window.devicePixelRatio}`;
			if (!near || !width || !height || size === drawn) return;
			drawn = size;
			const S = surface(canvas, icon ? (width >= 80 ? 2 : 1) : 2);
			if (icon) {
				const n = Math.min(S.cols, S.rows), bits = iconBits(seed, n);
				for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (bits[y * n + x]) S.set(y * S.cols + x, live().rgb);
			} else S.bits(sceneBits(seed, S.cols, S.rows));
			S.flush();
		};
		const seen = new IntersectionObserver((entries) => {
			near = entries.some((e) => e.isIntersecting);
			draw();
		}, { rootMargin: '300px' });
		const sized = new ResizeObserver(draw);
		seen.observe(canvas);
		sized.observe(canvas);
		return () => {
			seen.disconnect();
			sized.disconnect();
		};
	}, [seed, icon]);
	return <canvas ref={ref} aria-hidden="true" className={className} />;
}

export function Emblem({ listing, priority = false }: { listing: Listing; priority?: boolean }) {
	if (!listing.icon) return <Crystal icon seed={listing.id} className="emblem" />;
	return <StoreImage className="emblem" alt="" image={listing.icon} sizes="115px" priority={priority} />;
}

/** A listing's picture: `scene`, or its first screenshot, or the crystal drawn from its ID. */
export function Picture({ listing, scene, large = false, priority = false }: { listing: Listing; scene?: Image; large?: boolean; priority?: boolean }) {
	const picture = scene ?? listing.gallery[0];
	return (
		<span className="picture">
			{picture ? (
				<StoreImage alt="" image={picture} priority={priority} sizes={large ? '(max-width: 900px) 86vw, 60vw' : '(max-width: 600px) 100vw, (max-width: 1100px) 50vw, 33vw'} style={{ objectPosition: objectPosition(picture.focus) }} />
			) : (
				<Crystal seed={listing.id} />
			)}
		</span>
	);
}

/** A 7 by 7 mirrored identicon, drawn from the account. */
export function Identicon({ seed: from }: { seed: string }) {
	const cells = avatarPattern(from);
	const blocks = cells.map(([x, y]) => `M${x} ${y}h1v1h-1zM${6 - x} ${y}h1v1h-1z`);
	return (
		<svg className="avatar" aria-hidden="true" viewBox="-1 -1 9 9" shapeRendering="crispEdges" fill="currentColor">
			<path d={blocks.join('')} />
		</svg>
	);
}
