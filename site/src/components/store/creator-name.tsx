'use client';

import { useStore } from './context';
import { FIGURES } from './icons';

/** A creator's name, with a check mark beside it when an admin verified them. */
export function CreatorName({ name, verified = false }: { name: string; verified?: boolean }) {
	const { d } = useStore();
	if (!verified) return name;
	return (
		<>
			{/* The space keeps the mark on the line the name ends on. */}
			{name}&nbsp;
			<svg className="verified" role="img" viewBox="0 0 24 24" fill="currentColor">
				<title>{d.creators.verified}</title>
				<path fillRule="evenodd" d={FIGURES.verified} />
			</svg>
		</>
	);
}
