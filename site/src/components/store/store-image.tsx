import { getImageProps } from 'next/image';
import type { Image } from '@/lib/store/listing';
import { SharpImage } from './sharp-image';

const STORE_IMAGE = /^https:\/\/calcite-media\.aaen\.studio\/media\/[a-f0-9]{64}\.(?:png|jpe?g)$/;

/** Whether `image` is pixel art to send as it's stored, not through the image optimizer, whose
 *  smooth, lossy copies smudge its colors and edges. In a box of a fixed width that no screen shows
 *  it larger than its own pixels in, such as a thumbnail, it's only ever scaled down smoothly. */
const asStored = (image: Image, sizes: string) => {
	const box = /^(\d+)px$/.exec(sizes);
	return !!image.pixels && (!box || image.pixels <= Number(box[1]) * 3);
};

/** A listing's image, `sizes` wide, in the size and format the screen needs. */
export function StoreImage({ image, alt, sizes, priority = false, ...rest }: {
	image: Image;
	alt: string;
	sizes: string;
	priority?: boolean;
	className?: string;
	style?: React.CSSProperties;
}) {
	const art = asStored(image, sizes);
	const { props } = getImageProps({
		src: image.url, width: image.width, height: image.height, alt, sizes,
		unoptimized: art || !STORE_IMAGE.test(image.url),
		loading: priority ? 'eager' : 'lazy',
		fetchPriority: priority ? 'high' : undefined,
		...rest,
	});
	return <SharpImage {...props} alt={alt} width={image.width} height={image.height} pixels={art ? image.pixels : undefined} />;
}
