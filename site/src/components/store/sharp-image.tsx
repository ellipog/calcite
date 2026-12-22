'use client';

// An uploaded image. Pixel art has hard edges wherever it's shown larger than its own pixels, and
// everything else, or pixel art shown smaller, is scaled smoothly by the browser.

import { useEffect, useRef, useState, type ComponentPropsWithoutRef } from 'react';
import { isSharp } from '@/lib/store/sharp';

type Props = Omit<ComponentPropsWithoutRef<'img'>, 'width' | 'height'> & {
	width: number;
	height: number;
	/** How wide it is in pixels of its own when it's pixel art. */
	pixels?: number | null;
};

export function SharpImage({ width, height, pixels, alt, style, ...rest }: Props) {
	const ref = useRef<HTMLImageElement>(null);
	// Until its box is measured, art stored scaled up is taken as shown larger than its own pixels.
	const [sharp, setSharp] = useState(!!pixels && pixels < width);
	useEffect(() => {
		const el = ref.current;
		if (!el || !pixels) return;
		const measure = () =>
			setSharp(
				isSharp({ width, height, pixels }, { width: el.clientWidth, height: el.clientHeight }, getComputedStyle(el).objectFit === 'cover', window.devicePixelRatio),
			);
		const sized = new ResizeObserver(measure);
		sized.observe(el);
		// Zooming, or moving to another screen, changes the pixels a box covers and not its size.
		window.addEventListener('resize', measure);
		return () => {
			sized.disconnect();
			window.removeEventListener('resize', measure);
		};
	}, [width, height, pixels]);
	// eslint-disable-next-line @next/next/no-img-element
	return <img {...rest} ref={ref} alt={alt} width={width} height={height} style={pixels && sharp ? { ...style, imageRendering: 'pixelated' } : style} />;
}
