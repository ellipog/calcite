'use client';

import { useState } from 'react';
import { githubAvatar } from '@/lib/store/creators';
import type { Account } from '@/lib/store/listing';
import { Identicon } from './art';

export function Avatar({ account }: { account: Account }) {
	const src = githubAvatar(account);
	const [failed, setFailed] = useState<string | null>(null);
	if (!src || src === failed) return <Identicon seed={`${account.provider}:${account.account_id}`} />;
	// The image is in the server's HTML, so it can fail before there's an onError to hear it.
	const check = (img: HTMLImageElement | null) => {
		if (img?.complete && img.naturalWidth === 0) setFailed(src);
	};
	// eslint-disable-next-line @next/next/no-img-element
	return <img ref={check} className="avatar" src={src} alt="" referrerPolicy="no-referrer" onError={() => setFailed(src)} />;
}
