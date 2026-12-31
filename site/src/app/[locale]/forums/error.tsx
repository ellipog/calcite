'use client';

import { useStore } from '@/components/store/context';

export default function Error({ retry }: { retry: () => void }) {
	const { forum } = useStore();
	return <p className="store-load" role="alert">{forum.unavailable} <button className="link" onClick={retry}>{forum.retry}</button></p>;
}
