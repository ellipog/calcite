'use client';

import { useState } from 'react';
import { useLocale } from '@/components/locale-provider';
import { MotdFields, useIcon } from '@/components/site/setup/appearance';
import { IconPicker, ServerRow } from '@/components/site/setup/parts';
import { save } from '@/components/site/setup/shared';
import { Button } from '@/components/ui/button';
import { CodeBlock } from '@/components/ui/overlay';
import { t } from '@/lib/i18n/client-en';
import type { ToolsDict } from '@/lib/i18n/tools';
import { DEFAULTS, motdLine } from '@/lib/setup/settings';

export function MotdEditor({ d }: { d: Pick<ToolsDict, 'save' | 'motd'> }) {
	const { preview } = useLocale().dict.setup;
	const [motd, setMotd] = useState(DEFAULTS.motd);
	const { icon, picker } = useIcon();
	return (
		<div className="grid grid-cols-1 gap-8 lg:grid-cols-2 lg:gap-16">
			<div className="grid min-w-0 content-start gap-6">
				<MotdFields motd={motd} onChange={setMotd} open />
				<IconPicker {...picker} />
			</div>
			<div className="grid min-w-0 content-start gap-6 self-start max-lg:order-first lg:sticky lg:top-24">
				<div className="grid min-w-0 gap-2">
					<span className="label">{preview.inServerList}</span>
					<ServerRow s={{ ...DEFAULTS, motd }} icon={icon?.url ?? null} />
				</div>
				<div className="grid min-w-0 gap-2">
					<span className="label">server.properties</span>
					<CodeBlock code={motdLine(motd)} lang="properties" comment={null} className="[&_pre]:whitespace-pre-wrap [&_pre]:[overflow-wrap:anywhere]" />
				</div>
				<p className="max-w-[62ch] text-sm leading-normal">{d.motd.use}</p>
				{icon && (
					<Button className="justify-self-start" onClick={() => save(new Blob([icon.png], { type: 'image/png' }), 'server-icon.png')}>
						{t(d.save, { file: 'server-icon.png' })}
					</Button>
				)}
			</div>
		</div>
	);
}
