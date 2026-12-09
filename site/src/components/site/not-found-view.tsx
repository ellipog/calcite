'use client';

import { useLocale } from '@/components/locale-provider';
import { LostChunk } from '@/components/site/lost-chunk';
import { Kicker } from '@/components/site/parts';
import { ButtonLink } from '@/components/ui/button';

export function NotFoundView() {
	const { dict, href } = useLocale();
	const nf = dict.notFound;
	return (
		<div className="pb-6">
			<div className="wrap grid grid-cols-1 items-end gap-6 pt-12 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] md:gap-10 md:pt-16">
				<div>
					<Kicker>{nf.kicker}</Kicker>
					<h1 className="font-display text-[clamp(48px,7.4vw,136px)] leading-[0.86] font-extrabold tracking-display text-balance">{nf.heading}</h1>
				</div>
				<div className="pb-1">
					<p className="max-w-[44ch] text-lg leading-normal">{nf.body}</p>
					<div className="mt-6 flex flex-wrap gap-2.5">
						<ButtonLink href={href('/')}>{nf.home}</ButtonLink>
						<ButtonLink href={href('/docs')} variant="secondary">
							{nf.docs}
						</ButtonLink>
					</div>
				</div>
			</div>
			<LostChunk className="mt-8 md:mt-12" />
		</div>
	);
}
