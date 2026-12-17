'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useLocale } from '@/components/locale-provider';
import { Button } from '@/components/ui/button';
import { CodeBlock } from '@/components/ui/overlay';
import { Switch } from '@/components/ui/form';
import { t } from '@/lib/i18n/client-en';
import { PLUGIN_DOCS, SITE } from '@/lib/site';

const source = `${SITE.github}/blob/3604bd668a3e6b7f7119ebe07a2fa1fecc19ad67/src/test/plugin_sdk.calx#L161-L175`;
const handler = `@command("sethome", requires: "homes.use")
pub fn sethome(ctx: RegionCtx, src: Source, name: String = "home") ! Text {
    let p = src.player() else fail Text.parse(String("<red>Only players have homes."))
    let cfg = try Config.get(ctx)
    var data = try HomesData.of(ctx, p)
    if data.homes.len() >= (usize.try_from(cfg.max_homes) ?? 0) and not data.homes.contains(name) {
        fail Text.parse("<red>You already have {cfg.max_homes} homes.")
    }
    data.homes.insert(name.copy(), Place { y: f64(cfg.warmup_ticks) })
    data.count += 1
    data.last = some(name.copy())
    data.visits.push(Visit { at: 5, who: name.copy() })
    try data.put(ctx, p)
    try tell(ctx, p, Text.parse("<green>Home <white>{name}</white> set."))
}`;

export function PluginPreview({ full = false }: { full?: boolean }) {
	const { dict, href } = useLocale();
	const d = dict.tools;
	const [allowed, setAllowed] = useState(true);
	const [name, setName] = useState('base');
	const [homes, setHomes] = useState<string[]>([]);
	const [reply, setReply] = useState('');
	function save() {
		const key = name.trim() || 'home';
		if (!allowed) return setReply(d.denied);
		if (!homes.includes(key)) {
			if (homes.length >= 3) return setReply(d.full);
			setHomes([...homes, key]);
		}
		setReply(t(d.saved, { name: key }));
		setName('');
	}
	return (
		<section id="sdk" className={`wrap grid gap-8 rule-t pt-10 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-14 ${full ? '' : 'mt-16'}`}>
			<div>
				<h2 className="text-[clamp(32px,3.6vw,62px)] leading-tight font-extrabold tracking-title">{d.sdk}</h2>
				<p className="my-4 max-w-[44ch]">{d.simulation}</p>
				<Switch checked={allowed} onChange={(e) => setAllowed(e.currentTarget.checked)}>{d.permission}</Switch>
				<form className="my-5 flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); save(); }}>
					<label className="flex min-w-0 flex-1 items-center gap-2 border border-ink px-3 font-mono text-sm">
						/sethome
						<input value={name} placeholder="home" onChange={(e) => setName(e.target.value)} maxLength={32} pattern="\S+" className="w-16 min-w-0 flex-1 py-3 text-deep" />
					</label>
					<Button type="submit">{d.run}</Button>
				</form>
				<div className="flex flex-wrap items-center justify-between gap-2 rule-b pb-3">
					<span className="font-mono text-sm [overflow-wrap:anywhere]">Alex · {homes.length}/3 {homes.join(' · ')}</span>
					<button className="link text-sm" onClick={() => { setHomes([]); setReply(''); setAllowed(true); setName('base'); }}>{d.reset}</button>
				</div>
				<p role="status" className="my-4 font-mono text-sm [overflow-wrap:anywhere]">{reply}</p>
				<div className="flex flex-wrap gap-5">
					<a href={source} className="link">{d.source} ↗</a>
					<Link href={href(full ? '/docs/host-api' : PLUGIN_DOCS)} className="link">{full ? 'Host API' : dict.nav.plugins}</Link>
				</div>
			</div>
			<div className="min-w-0 self-center">
				<CodeBlock code={handler} lang="calx" comment="//" className="[&_pre]:whitespace-pre-wrap [&_pre]:[overflow-wrap:anywhere]" />
			</div>
		</section>
	);
}
