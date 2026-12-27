'use client';

// How a server looks in the server list: the MOTD's two lines and the icon. The download page's
// setup, the MOTD editor and the server.properties generator all use these.

import { useEffect, useRef, useState } from 'react';
import { useLocale } from '@/components/locale-provider';
import { Button } from '@/components/ui/button';
import { Disclosure } from '@/components/ui/feedback';
import { Field } from '@/components/ui/form';
import { useToast } from '@/components/ui/overlay';
import { t as tpl } from '@/lib/i18n/client-en';
import { COLOURS, FORMATS, plainMotd, type Setup } from '@/lib/setup/settings';
import { toIcon, type Fit } from './parts';

type Motd = Setup['motd'];

/** The MOTD's lines, and a button for each colour and format that adds its code to the line last in
 *  use. The buttons are folded away unless `open`. */
export function MotdFields({ motd, onChange, open }: { motd: Motd; onChange: (motd: Motd) => void; open?: boolean }) {
	const at = useRef(0);
	const { dict } = useLocale();
	const sd = dict.setup.server;
	const line = (i: number, text: string) => {
		const next: Motd = [...motd];
		next[i] = text;
		onChange(next);
	};
	const codes = [
		...Object.keys(COLOURS).map((k) => [k, sd.colours[k] ?? COLOURS[k].name] as const),
		...Object.keys(FORMATS).map((k) => [k, sd.formats[k] ?? FORMATS[k]] as const),
	];
	return (
		<>
			<div className="grid gap-6 md:grid-cols-2">
				{[0, 1].map((i) => (
					<Field
						key={i}
						label={tpl(sd.motdLine, { n: i + 1 })}
						value={motd[i]}
						maxLength={120}
						placeholder={i === 1 ? sd.motdPlaceholder2 : undefined}
						onFocus={() => (at.current = i)}
						onChange={(e) => line(i, e.target.value)}
						hint={plainMotd(motd[i]).length > 45 ? tpl(sd.motdHint, { n: plainMotd(motd[i]).length }) : undefined}
					/>
				))}
			</div>
			<Disclosure summary={sd.coloursAndFormats} open={open}>
				<p className="mb-3 max-w-[60ch] text-sm leading-normal">{sd.coloursHelp}</p>
				<div className="flex flex-wrap gap-1.5">
					{codes.map(([k, name]) => (
						<Button key={k} variant="secondary" size="sm" onClick={() => line(at.current, `${motd[at.current]}&${k}`)}>
							&amp;{k} {name}
						</Button>
					))}
				</div>
			</Disclosure>
		</>
	);
}

// The image handed from one page to the next beside a link to a setup, which has no room for it.
let handed: { image: Blob; fit: Fit } | null = null;

/** The icon, made from the image picked, and what `IconPicker` needs to pick it. `hand` keeps the
 *  image for the next page that opens with a setup in its address. */
export function useIcon() {
	const toast = useToast();
	const { dict } = useLocale();
	const cantRead = dict.setup.icon.browserCantRead;
	const [icon, setIcon] = useState<{ png: Uint8Array<ArrayBuffer>; url: string } | null>(null);
	const [image, setImage] = useState<Blob | null>(null);
	const [fit, setFit] = useState<Fit>('fill');
	useEffect(() => {
		let live = true;
		queueMicrotask(() => {
			if (!live || !handed || !location.hash.startsWith('#setup=')) return;
			setImage(handed.image);
			setFit(handed.fit);
		});
		return () => {
			live = false;
		};
	}, []);
	const hand = () => {
		handed = image && { image, fit };
	};
	useEffect(() => {
		if (!image) return;
		let live = true;
		toIcon(image, fit)
			.then(async (png) => {
				const bytes = new Uint8Array(await png.arrayBuffer());
				if (!live) return;
				setIcon((old) => {
					if (old) URL.revokeObjectURL(old.url);
					return { png: bytes, url: URL.createObjectURL(png) };
				});
			})
			.catch(() => {
				if (live) toast(cantRead);
			});
		return () => {
			live = false;
		};
	}, [image, fit, toast, cantRead]);
	const onImage = (b: Blob | null) => {
		setImage(b);
		if (!b) {
			if (icon) URL.revokeObjectURL(icon.url);
			setIcon(null);
		}
	};
	return { icon, hand, picker: { icon: icon?.url ?? null, fit, onFit: setFit, onImage, onError: toast } };
}
