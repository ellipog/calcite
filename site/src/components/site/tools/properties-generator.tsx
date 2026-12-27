'use client';

// The download page's setup without what's Calcite's own: the files any Java Edition server reads.

import Link from 'next/link';
import { useCallback, useMemo, useState } from 'react';
import { useLocale } from '@/components/locale-provider';
import { MotdFields, useIcon } from '@/components/site/setup/appearance';
import { AccessFields, fileTabs, GameFields, Group, PauseField, PortField, Presets, warningsFor, WorldFields } from '@/components/site/setup/options';
import { IconPicker } from '@/components/site/setup/parts';
import { save, useLinked } from '@/components/site/setup/shared';
import { Button } from '@/components/ui/button';
import { Callout } from '@/components/ui/feedback';
import { useToast } from '@/components/ui/overlay';
import { Tabs } from '@/components/ui/tabs';
import { t } from '@/lib/i18n/client-en';
import type { ToolsDict } from '@/lib/i18n/tools';
import { applyPreset, DEFAULTS, encode, files, presetOf, type Setup } from '@/lib/setup/settings';

export function PropertiesGenerator({ d, download }: { d: Pick<ToolsDict, 'save' | 'withCalcite'>; download: string }) {
	const { dict } = useLocale();
	const sd = dict.setup;
	const toast = useToast();
	const [s, setS] = useState<Setup>(DEFAULTS);
	const set = useCallback((f: (s: Setup) => Setup) => setS(f), []);
	const { icon, hand, picker } = useIcon();
	useLinked(setS);
	const made = useMemo(() => files(s, null, icon?.png ?? null), [s, icon]);
	const link = `#setup=${encode(s)}`;

	const share = async () => {
		try {
			await navigator.clipboard.writeText(`${location.origin}${location.pathname}${link}`);
			toast(icon ? sd.preview.copyLinkNoIconToast : sd.preview.copyLinkToast);
		} catch {
			toast(dict.code.copyFailed);
		}
	};

	// Takes the icon along, and leaves the settings in this page's address for the way back.
	const leave = () => {
		hand();
		history.replaceState(null, '', link);
	};

	return (
		<div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-16">
			<div className="grid min-w-0 content-start gap-6">
				<div className="grid gap-3">
					<span className="label">{sd.startFrom}</span>
					<Presets preset={presetOf(s)} onPick={(p) => setS((x) => applyPreset(x, p))} />
				</div>
				<div className="grid min-w-0 gap-2">
					<AccessFields s={s} set={set} heading="h2" />
					<Group title={sd.groups.game}>
						<GameFields s={s} set={set} />
					</Group>
					<Group title={sd.groups.world}>
						<WorldFields s={s} set={set} />
					</Group>
					<Group title={dict.tools.appearance}>
						<MotdFields motd={s.motd} onChange={(motd) => setS((x) => ({ ...x, motd }))} />
						<IconPicker {...picker} />
					</Group>
					<Group title={sd.groups.running}>
						<PortField s={s} set={set} />
						<PauseField s={s} set={set} />
					</Group>
				</div>
			</div>
			<aside className="grid min-w-0 content-start gap-5 self-start lg:sticky lg:top-24 [&>*]:min-w-0">
				<Tabs label={sd.preview.theFiles} tabs={fileTabs(s, sd, true)} />
				{warningsFor(s, sd).map((w) => (
					<Callout key={w} title={sd.preview.beforeYouStart}>
						{w}
					</Callout>
				))}
				<div className="grid justify-items-start gap-2">
					{made.map(({ name, data }, i) => (
						<Button key={name} variant={i ? 'secondary' : 'primary'} onClick={() => save(new Blob([data as BlobPart]), name)}>
							{t(d.save, { file: name })}
						</Button>
					))}
				</div>
				<div className="flex flex-wrap gap-x-6 gap-y-2 text-[15px]">
					<button type="button" className="link" onClick={share}>
						{sd.preview.copyLink}
					</button>
					<Link href={download + link} prefetch={false} className="link" onClick={leave}>
						{d.withCalcite}
					</Link>
				</div>
			</aside>
		</div>
	);
}
