import assert from 'node:assert/strict';
import { test } from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { LocaleProvider } from '@/components/locale-provider';
import { getClientDict } from '@/lib/i18n/client';
import { profilePhases } from '@/lib/i18n/profile-charts';
import { analyzeProfile, diffProfiles, makeSampleProfile, parseUploadedFile } from '@/lib/profile-types';
import { Compare, EntitiesPanel, Findings, Overview, SpikesPanel, SystemPanel } from './panels';
import { phaseFills } from './parts';

test('a Bokmål sample profile shows localized measurements, findings and controls', () => {
	const p = makeSampleProfile();
	p.server.tick_rate = 12.5;
	const findings = analyzeProfile(p, 'nb', profilePhases('nb'));
	const html = renderToStaticMarkup(
		<LocaleProvider locale="nb" dict={getClientDict('nb')}>
			<Overview profile={p} />
			<Findings findings={findings} />
			<Compare base={p} head={p} diff={diffProfiles(p, p)} onClose={() => {}} />
			<EntitiesPanel profile={p} ticks={p.tick_count} />
			<SpikesPanel profile={p} fills={phaseFills(p)} onShow={() => {}} />
			<SystemPanel profile={p} />
		</LocaleProvider>,
	);
	for (const text of ['12,5 TPS', 'Tregeste tick', 'Funn', 'Sammenlign', 'Entiteter', 'Kjøremiljø']) assert.ok(html.includes(text), text);
	assert.doesNotMatch(html, /Slowest tick|tick work|tick budget|Block entities|Worldgen workers|\{\w+\}/);
});

test('invalid profile files return a localized error', async () => {
	const file = new File(['{'], 'invalid.json');
	await assert.rejects(parseUploadedFile(file, 'nb'), /Filen inneholder ikke gyldig JSON/);
	await assert.rejects(parseUploadedFile(file), /File is not valid JSON/);
});
