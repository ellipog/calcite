'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

/** Asks one question before `onAct`, or `onKeep` when it's closed. */
export function Prompt({ title, keep, act, onKeep, onAct, children }: { title: string; keep: string; act: string; onKeep: () => void; onAct: () => void; children?: ReactNode }) {
	const ref = useRef<HTMLDialogElement>(null);
	useEffect(() => {
		const el = ref.current;
		el?.showModal();
		return () => {
			if (el?.open) el.close();
		};
	}, []);
	return createPortal(
		<dialog ref={ref} className="loss-prompt" aria-labelledby="loss-prompt" onClose={(e) => !e.currentTarget.open && onKeep()}>
			<h3 id="loss-prompt">{title}</h3>
			{children}
			<div className="row-actions">
				<button type="button" className="btn" onClick={() => ref.current?.close()}>
					{keep}
				</button>
				<button type="button" className="action" onClick={onAct}>
					{act}
				</button>
			</div>
		</dialog>,
		document.querySelector<HTMLElement>('.store') ?? document.body,
	);
}
