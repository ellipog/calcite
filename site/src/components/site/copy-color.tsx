'use client';

import { useEffect, useState } from 'react';

/** A color's value, which copies when it's pressed. */
export function CopyColor({ hex, copy, copied }: { hex: string; copy: string; copied: string }) {
	const [done, setDone] = useState(false);
	useEffect(() => {
		if (!done) return;
		const t = setTimeout(() => setDone(false), 1500);
		return () => clearTimeout(t);
	}, [done]);
	return (
		<button type="button" aria-label={`${copy} ${hex}`} title={copy} onClick={() => void navigator.clipboard?.writeText(hex).then(() => setDone(true), () => {})} className="link mt-1 font-mono text-[13px]">
			<span aria-live="polite">{done ? copied : hex}</span>
		</button>
	);
}
