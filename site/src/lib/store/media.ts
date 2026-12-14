// Media by content (CAL-1954): a listing names a file by its SHA-256, type and size, and the page
// works out where it's served. A URL from publisher text never reaches an <img> or <video>.

import MEDIA_FILES from './fixtures/media.json';

export interface Media {
	sha256: string;
	type: 'image/png' | 'image/svg+xml' | 'video/webm';
	size: number;
}

const MEDIA: Record<string, Media> = MEDIA_FILES as Record<string, Media>;

/** A fixture media file by its name in fixtures/media.json. */
export function media(name: string): Media {
	const m = MEDIA[name];
	if (!m) throw new Error(`no fixture media named ${name}`);
	return m;
}

const EXTENSION: Record<Media['type'], string> = { 'image/png': 'png', 'image/svg+xml': 'svg', 'video/webm': 'webm' };

/** Where a media file is served from. Fixtures sit in public/store-fixtures under their hash. */
export function mediaUrl(m: Media): string {
	if (!/^[0-9a-f]{64}$/.test(m.sha256)) throw new Error('media hash must be 64 hex digits');
	return `/store-fixtures/${m.sha256}.${EXTENSION[m.type]}`;
}
