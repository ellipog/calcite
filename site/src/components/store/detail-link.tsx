'use client';

import Link from 'next/link';
import { useState, type ComponentProps } from 'react';

export function DetailLink({ href, ...props }: Omit<ComponentProps<typeof Link>, 'href' | 'prefetch' | 'onFocus' | 'onMouseEnter'> & { href: string }) {
	const [active, setActive] = useState(false);
	const prefetch = () => setActive(true);
	return <Link {...props} href={href} prefetch={active} onFocus={prefetch} onMouseEnter={prefetch} />;
}
