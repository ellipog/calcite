'use client';

import { useStore } from '@/components/store/context';

export default function Loading() {
	const { d } = useStore();
	return <p className="store-load" role="status">{d.browse.loading}</p>;
}
