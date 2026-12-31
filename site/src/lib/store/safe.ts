// Publisher text links only to https addresses. Anything else, a relative path, javascript:,
// data:, http: or something unparsable, isn't a link at all.

export function httpsUrl(value: string | undefined): string | null {
	if (!value) return null;
	let url: URL;
	try {
		url = new URL(value);
	} catch {
		return null;
	}
	if (url.protocol !== 'https:' || !url.hostname || url.username || url.password) return null;
	return url.href;
}

/** The host an https address points at, for a link's text, or null if it isn't one. */
export function hostOf(value: string | undefined): string | null {
	const href = httpsUrl(value);
	return href ? new URL(href).hostname : null;
}

/** An image address from the directory, as an <img> may load it: a path on this site, or https. */
export function imageSrc(url: string | null): string | null {
	if (!url) return null;
	if (url.startsWith('/') && !url.startsWith('//') && !url.includes('\\')) return url;
	return httpsUrl(url);
}

/** Whether `text` has a character the directory refuses, as plugin.escape's `hidden` names them: a
 *  control, invisible or direction-changing one, or a section sign. Text over lines may have tabs
 *  and line ends. */
export function hasHidden(text: string, lines = false): boolean {
	return /[\p{Cc}\p{Default_Ignorable_Code_Point}\u00A7\u2028\u2029\uFFF9-\uFFFB]/u.test(lines ? text.replace(/\r?\n|\t/g, '') : text);
}

/** The display form of directory text, matching plugin.escape without changing the signed entry. */
export function directoryText(text: string): string {
	return text.replace(/[\\\p{Cc}\p{Default_Ignorable_Code_Point}\u00A7\u2028\u2029\uFFF9-\uFFFB]/gu, (c) =>
		c === '\\' ? '\\\\' : `\\u{${c.codePointAt(0)!.toString(16).toUpperCase()}}`,
	);
}
