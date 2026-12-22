'use client';

import { useStore } from '@/components/store/context';
import { Gate } from '@/components/store/workspace';

export default function Error({ retry }: { retry: () => void }) {
	const { d } = useStore();
	return (
		<div role="alert">
			<Gate title={d.admin.offline}>
				<button type="button" className="action" onClick={() => retry()}>
					{d.admin.retry}
				</button>
			</Gate>
		</div>
	);
}
