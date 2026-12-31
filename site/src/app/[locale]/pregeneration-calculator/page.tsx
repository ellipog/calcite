import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PregenCalculator } from '@/components/site/tools/pregen-calculator';
import { toolMeta, ToolPage } from '@/components/site/tools/tool-page';
import { DATA } from '@/lib/data';
import { getClientDict } from '@/lib/i18n/client';
import { t } from '@/lib/i18n/client-en';
import { isLocale } from '@/lib/i18n/config';
import { getToolsDict } from '@/lib/i18n/tools';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
	const { locale } = await params;
	return isLocale(locale) ? toolMeta('pregen', locale) : {};
}

const only = (runs: readonly { threads: number; cps: number }[]) => runs.map(({ threads, cps }) => ({ threads, cps }));

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
	const { locale } = await params;
	if (!isLocale(locale)) notFound();
	const d = getToolsDict(locale).pregen;
	const { worldgen: W, machine: M, pregenDisk } = DATA;
	const { version, ...disk } = pregenDisk;
	return (
		<ToolPage id="pregen" locale={locale}>
			<PregenCalculator
				d={{ ...d, timeNote: t(d.timeNote, { cpu: M.cpu, os: M.os }), diskNote: t(d.diskNote, { version }) }}
				speeds={[
					{ name: 'Calcite', runs: only(W.runs) },
					{ name: 'Pumpkin', runs: only(W.pumpkin) },
					{ name: 'C2ME', runs: only(W.c2me) },
					{ name: 'Paper', runs: only(W.paper) },
					{ name: getClientDict(locale).benchCharts.vanilla, runs: only(W.vanilla) },
				]}
				disk={disk}
			/>
		</ToolPage>
	);
}
