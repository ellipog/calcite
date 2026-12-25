'use client';

// The verified creators, whose releases and media are approved and published without review. An
// admin verifies a creator from the creator's page; this lists them and ends a verification.

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { setVerified, formatTimestamp, verifiedCreators, type VerifiedCreator } from '@/lib/store/admin';
import { creatorPath } from '@/lib/store/creators';
import { useStore } from '../context';
import { CreatorName } from '../creator-name';
import { useAdmin } from './shell';

export function Verified() {
	const { d, intl, href } = useStore();
	const { token, run, fail, version } = useAdmin();
	const [creators, setCreators] = useState<VerifiedCreator[] | null>(null);

	useEffect(() => {
		let live = true;
		verifiedCreators().then(
			(x) => live && setCreators(x),
			(e: unknown) => live && fail(e),
		);
		return () => {
			live = false;
		};
	}, [version, fail]);

	return (
		<section>
			{creators &&
				(creators.length ? (
					<ul className="key-list">
						{creators.map((c) => (
							<li key={`${c.account.provider}/${c.account.account_id}`}>
								<Link className="link" href={href(creatorPath(c.account))}>
									<CreatorName name={c.login ? `@${c.login}` : c.account.account_id} verified />
								</Link>
								<small>{formatTimestamp(intl, c.verified_at)}</small>
								<div className="row-actions">
									<button
										type="button"
										className="link"
										onClick={() =>
											run(async () => {
												await setVerified(token, c.account, false);
												setCreators(await verifiedCreators());
												return d.admin.unverified;
											})
										}
									>
										{d.creators.unverify}
									</button>
								</div>
							</li>
						))}
					</ul>
				) : (
					<p>{d.admin.noVerified}</p>
				))}
		</section>
	);
}
