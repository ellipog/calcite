'use client';

import { useState } from 'react';
import { githubAvatar } from '@/lib/store/creators';
import type { Account } from '@/lib/store/listing';
import { Identicon } from './art';

export function Avatar({ account }: { account: Account }) {
	const src = githubAvatar(account);
	const [failed, setFailed] = useState<string | null>(null);
	if (!src || src === failed) return <Identicon seed={`${account.provider}:${account.account_id}`} />;
	// eslint-disable-next-line @next/next/no-img-element
	return <img className="avatar" src={src} alt="" referrerPolicy="no-referrer" onError={() => setFailed(src)} />;
}
