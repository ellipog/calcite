'use client';

import { useStore } from '@/components/store/context';

export default function Error({ retry }: { retry: () => void }) {
	const { d } = useStore();
	return (
		<div className="store-load">
			<p role="alert">{d.admin.offline}</p>
			<button type="button" className="btn" onClick={retry}>{d.admin.retry}</button>
		</div>
	);
}
