'use client';

import { useStore } from '@/components/store/context';

export default function Loading() {
	return <p className="store-load" role="status">{useStore().forum.loading}</p>;
}
