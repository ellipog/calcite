import { getImageProps } from 'next/image';
import type { Image } from '@/lib/store/listing';

const STORE_IMAGE = /^https:\/\/calcite-media\.aaen\.studio\/media\/[a-f0-9]{64}\.(?:png|jpe?g)$/;

export function StoreImage({ image, alt, sizes, priority = false, ...rest }: {
	image: Image;
	alt: string;
	sizes: string;
	priority?: boolean;
	className?: string;
	style?: React.CSSProperties;
}) {
	const { props } = getImageProps({
		src: image.url, width: image.width, height: image.height, alt, sizes,
		unoptimized: !STORE_IMAGE.test(image.url),
		loading: priority ? 'eager' : 'lazy',
		fetchPriority: priority ? 'high' : undefined,
		...rest,
	});
	// eslint-disable-next-line @next/next/no-img-element
	return <img {...props} alt={alt} />;
}
