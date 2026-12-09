import { LOCALES } from '@/lib/i18n/config';
import Card from '../opengraph-image';

export const alt = 'calcite: a multithreaded Minecraft server written in Calx';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const dynamicParams = false;

export function generateStaticParams() {
	return LOCALES.map((locale) => ({ locale }));
}

export default Card;
