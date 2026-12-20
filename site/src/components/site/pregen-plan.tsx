'use client';

import { useState } from 'react';
import { useLocale } from '@/components/locale-provider';
import { CodeBlock } from '@/components/ui/overlay';
import { Slider } from '@/components/ui/slider';
import { DATA } from '@/lib/data';
import { t } from '@/lib/i18n/client-en';
import { squareChunks } from '@/lib/pregen';

export function PregenPlan({ threads, packs }: { threads: number; packs: boolean }) {
	const { dict, intl } = useLocale();
	const d = dict.tools;
	const [radius, setRadius] = useState(5000);
	const chunks = squareChunks(radius);
	const data = packs ? DATA.packs : DATA.worldgen;
	const runs = 'runs' in data ? data.runs : data.calcite;
	const rows = (
		packs
			? [
					{ name: 'Calcite', runs },
					{ name: 'C2ME', runs: data.c2me },
					{ name: 'Paper', runs: data.paper },
					{ name: dict.benchCharts.vanilla, runs: data.vanilla },
				]
			: [
					{ name: 'Calcite', runs },
					{ name: 'Pumpkin', runs: DATA.worldgen.pumpkin },
					{ name: 'C2ME', runs: data.c2me },
					{ name: 'Paper', runs: data.paper },
					{ name: dict.benchCharts.vanilla, runs: data.vanilla },
				]
	).map(({ name, runs }) => {
		const cps = runs.find((r) => r.threads === threads)!.cps;
		return { name, seconds: chunks / cps };
	});
	const longest = Math.max(...rows.map((r) => r.seconds));
	const duration = (seconds: number) => {
		const unit = seconds >= 3600 ? 'hour' : seconds >= 60 ? 'minute' : 'second';
		const value = seconds / (unit === 'hour' ? 3600 : unit === 'minute' ? 60 : 1);
		return value.toLocaleString(intl, { style: 'unit', unit, maximumFractionDigits: 1 });
	};
	return (
		<section id="planner" className="my-10 rule-t pt-8">
			<div className="grid items-center gap-8 rule-b pb-8 lg:grid-cols-[2fr_3fr] lg:gap-16">
				<div className="grid min-w-0 gap-5">
					<h3 className="text-3xl leading-tight font-bold tracking-tight">{d.plan}</h3>
					<Slider label={d.radius} min={500} max={25000} step={1} value={radius} onValueChange={setRadius}
						format={(v) => v.toLocaleString(intl)} pattern="halftone" />
					<CodeBlock code={`pregen center 0 0\npregen shape square\npregen radius ${radius}\npregen start`} />
				</div>
				<div className="grid gap-4">
					<p className="flex flex-wrap justify-between gap-2 font-mono text-sm">
						<span>{t(dict.flyover.chunks, { n: chunks.toLocaleString(intl) })}</span>
						<span>{DATA.machine.cpu} · {t(threads === 1 ? dict.benchCharts.threadsOne : dict.benchCharts.threadsMany, { n: threads })}</span>
					</p>
					{rows.map(({ name, seconds }, i) => (
						<div key={name} className="grid grid-cols-[5rem_1fr_minmax(5rem,auto)] items-center gap-3 text-sm">
							<b>{name}</b>
							<div className="rule-b">
								<div className={`h-4 min-w-px motion-safe:transition-[width] ${i ? 'bg-(image:--q50)' : 'bg-ink'}`} style={{ width: `${seconds * 100 / longest}%` }} />
							</div>
							<span className="text-right font-mono tabular-nums">{duration(seconds)}</span>
						</div>
					))}
					<p className="text-sm text-soft">{d.estimate}</p>
				</div>
			</div>
		</section>
	);
}
