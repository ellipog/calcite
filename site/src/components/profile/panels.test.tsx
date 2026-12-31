import assert from 'node:assert/strict';
import { test } from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { LocaleProvider } from '@/components/locale-provider';
import { getClientDict } from '@/lib/i18n/client';
import { LOCALES, type Locale } from '@/lib/i18n/config';
import { profileText } from '@/lib/i18n/profile';
import { profileCharts, profilePhases } from '@/lib/i18n/profile-charts';
import { chunkLabel, poolLabel, runText, waitLabel } from '@/lib/i18n/profile-run';
import { packetsText } from '@/lib/i18n/profile-packets';
import { samplesText } from '@/lib/i18n/profile-samples';
import { stepLabel, stepText } from '@/lib/i18n/profile-steps';
import { analyzeProfile, diffProfiles, makeSampleProfile, parseUploadedFile, tickCause, type CalciteProfile } from '@/lib/profile-types';
import { ChunkHeatmap } from './chunk-heatmap';
import { FlamegraphView } from './flamegraph';
import { Compare, EntitiesPanel, Findings, Landing, Overview, ProfileHeader, SpikesPanel, StepsPanel, SystemPanel } from './panels';
import { phaseFills } from './parts';
import { TickTimeline } from './tick-timeline';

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

test('the Bokmål landing page explains profile sharing and preserves copyable commands', () => {
	const html = renderToStaticMarkup(
		<LocaleProvider locale="nb" dict={getClientDict('nb')}>
			<Landing onFile={() => {}} onSample={() => {}} />
		</LocaleProvider>,
	);
	for (const text of ['Dra en profil hit', 'Åpne eksempelprofil', 'Profilen slettes når du lukker fanen.', 'gyldig i 24 timer', 'nylige lag spikes', '/profile stop --share', '/profile spikes']) {
		assert.ok(html.includes(text), text);
	}
});

test('invalid profile files return a localized error', async () => {
	const file = new File(['{'], 'invalid.json');
	for (const locale of LOCALES) await assert.rejects(parseUploadedFile(file, locale), { message: profileText(locale).jsonError });
});

test('a profile is shown in every language, with no English left in the others', () => {
	const phrases = (locale: Locale) => [
		...Object.entries(profileText(locale)).map(([key, v]) => [`viewer ${key}`, v]),
		...Object.entries(profileCharts(locale).label).map(([key, v]) => [`charts ${key}`, v]),
		...Object.entries(profilePhases(locale)).map(([key, v]) => [`phase ${key}`, v.label]),
	];
	const p = makeSampleProfile();
	// A second profile with quicker ticks on average and a slower worst one, so the comparison has both to say.
	const head = makeSampleProfile();
	head.summary = { ...head.summary, mspt_mean: head.summary.mspt_mean / 2, mspt_max: head.summary.mspt_max * 2 };
	head.phases = head.phases.map((ph, i) => ({ ...ph, total_ns: ph.total_ns * (i % 2 ? 2 : 0.5) }));
	for (const locale of LOCALES) {
		const ui = profileText(locale);
		const html = renderToStaticMarkup(
			<LocaleProvider locale={locale} dict={getClientDict(locale)}>
				<Overview profile={p} />
				<Findings findings={analyzeProfile(p, locale, profilePhases(locale))} />
				<ProfileHeader profile={p} actions={null} />
				<Compare base={p} head={head} diff={diffProfiles(p, head)} onClose={() => {}} />
				<EntitiesPanel profile={p} ticks={p.tick_count} />
				<SpikesPanel profile={p} fills={phaseFills(p)} onShow={() => {}} />
				<SystemPanel profile={p} />
				<TickTimeline ticks={p.ticks} tickRate={20} fills={phaseFills(p)} focusTick={null} />
				<FlamegraphView tree={p.tree} ticks={p.tick_count} />
				<ChunkHeatmap chunks={p.chunks} ticks={p.tick_count} />
			</LocaleProvider>,
		);
		for (const text of [ui.budget, ui.server, ui.slowTick, ui.shareTick, ui.type, ui.environment, profilePhases(locale).entities.label, profileCharts(locale).label.ownTime]) assert.ok(html.includes(text), `${locale} ${text}`);
		assert.doesNotMatch(html, /\{\w+\}/);
		// What is read on the page and what a screen reader says, each piece on its own.
		const said = new Set([...html.matchAll(/>([^<>]+)<|(?:aria-label|title|placeholder)="([^"]+)"/g)].map((m) => (m[1] ?? m[2]).trim()));
		assert.ok(said.has(ui.better) && said.has(ui.worse), `${locale} compares`);
		assert.ok([...said].some((v) => v.startsWith(`${profileCharts(locale).label.chunk} `)), `${locale} names a chunk`);
		if (locale === 'en') continue;
		// Words that are the same in both, such as "Plugins" in Spanish, and the server's own scope names, such as "chunks".
		const same = new Set([...phrases(locale).map(([, v]) => v), ...[...JSON.stringify(p.tree).matchAll(/"name":"([^"]+)"/g)].map((m) => m[1])]);
		for (const [key, text] of phrases('en')) {
			if (!same.has(text)) assert.ok(!said.has(text), `${locale} still says ${text} (${key})`);
		}
	}
});

test('a profile says how things changed over it, what it did with the disk, and what grew faster than the world, in every language', async () => {
	for (const locale of LOCALES) {
		const text = samplesText(locale);
		const p = await parseUploadedFile(new File([JSON.stringify({
			...makeSampleProfile(),
			samples: [
				{ at_ms: 0, chunks: 100, entities: 3, players: 1, memory_bytes: 104857600, held_by: { chunks: 1048576, plugins: 0 }, syncs: 0, sync_ns: 0, read_bytes: 0 },
				{ at_ms: 5000, chunks: 900, entities: 5, players: 1, memory_bytes: 419430400, held_by: { chunks: 9437184, plugins: 0 }, syncs: 77, sync_ns: 5e6, read_bytes: 3145728 },
			],
			growth: [{ cost: 'memory', per: 'chunks', cost_before: 104857600, cost_after: 419430400, size_before: 100, size_after: 120.5 }, { cost: 'entities', per: 'entities', cost_before: 1e6, cost_after: 5e6, size_before: 3, size_after: 4 }],
		})], 'p.json'));
		const html = renderToStaticMarkup(
			<LocaleProvider locale={locale} dict={getClientDict(locale)}>
				<SystemPanel profile={p} />
			</LocaleProvider>,
		);
		for (const said of [text.title, text.memory, text.held_chunks, text.chunks, text.syncs, '>77<', '>900<']) assert.ok(html.includes(said), `${locale}: ${said}`);
		assert.ok(!html.includes(text.held_plugins), `${locale}: text.held_plugins`);
		assert.ok(!html.includes(text.page_faults), `${locale}: text.page_faults`);
		const grew = analyzeProfile(p, locale).filter((f) => f.title.startsWith(text.grew.split('{')[0]));
		assert.equal(grew.length, 2);
		assert.ok(grew[0].title.includes(text.memory));
		assert.ok(grew[0].detail.includes(text.chunks));
	}
});

test('a profile says which packets went and to whom, in every language', async () => {
	for (const locale of LOCALES) {
		const text = packetsText(locale);
		const p = await parseUploadedFile(new File([JSON.stringify({
			...makeSampleProfile(),
			packets: {
				encode_ns: 5e6, compress_ns: 7e6, flush_ns: 3e6, tick_encode_ns: 1e6, players_met: 2,
				sent: [{ id: 'level_chunk_with_light', count: 441, bytes: 9437184, wire_bytes: 2048 }, { id: 'unknown', count: 3, bytes: 9, wire_bytes: 12 }],
				read: [{ id: 'client_tick_end', count: 77, bytes: 77 }],
				players: [{ player: 2, sent: 444, sent_bytes: 9437193, wire_bytes: 2060, read: 77, read_bytes: 77, most: [{ id: 'level_chunk_with_light', count: 441 }] }, 'odd'],
				others: { sent: 0, read: 0, most: [] },
			},
		})], 'p.json'));
		assert.equal(p.packets?.players.length, 1);
		const html = renderToStaticMarkup(
			<LocaleProvider locale={locale} dict={getClientDict(locale)}>
				<SystemPanel profile={p} />
			</LocaleProvider>,
		);
		for (const said of [text.sent, text.read, text.players, text.time, text.unknown, text.compress, text.player.replace('{number}', '2'), '>441<', 'client_tick_end', text.kilobyte]) assert.ok(html.includes(said), `${locale}: ${said}`);
		assert.ok(!html.includes(text.others), `${locale}: ${text.others}`);
	}
});

test('a profile says what was done with chunks, and what a slow tick did, in every language', () => {
	for (const locale of LOCALES) {
		const text = runText(locale);
		const p = makeSampleProfile();
		p.chunks_away = { mean: 3, max: 9 };
		p.chunk_work = [{ id: 'read', total: 120, ticks: 4, max: 77 }, { id: 'made', total: 0, ticks: 0, max: 0 }, { id: 'made_later', total: 5, ticks: 1, max: 5 }, { id: 'unsent', mean: 41.5, max: 388 }];
		p.spikes = p.spikes.map((s, i) => (i === 0 ? { ...s, c: [77, 0, 5, 388] } : s));
		const show = (profile: CalciteProfile) => renderToStaticMarkup(
			<LocaleProvider locale={locale} dict={getClientDict(locale)}>
				<SpikesPanel profile={profile} fills={phaseFills(profile)} onShow={() => {}} />
				<SystemPanel profile={profile} />
			</LocaleProvider>,
		);
		const html = show(p);
		for (const label of [text.chunksDone, text.chunksLeft, text.inAll, text.mostTick, text.meanMost, chunkLabel(locale, 'read'), chunkLabel(locale, 'made'), chunkLabel(locale, 'unsent')]) assert.ok(html.includes(`>${label}<`), `${locale} ${label}`);
		assert.ok(html.includes(`${chunkLabel(locale, 'read')}: 77 · made_later: 5<`), `${locale} says what a slow tick did, without what was left`);
		assert.match(html, />41[.,]5 \/ 388</);
		assert.ok(!html.includes(text.chunksAway), `${locale} says twice what was asked for`);
		assert.doesNotMatch(html, /\{\w+\}|NaN/);
		const older = show(makeSampleProfile());
		assert.ok(!older.includes(text.chunksDone) && !older.includes(text.chunksLeft));
	}
});

test("the entity table shows the p95 of a type's calls only for a profile that has it", () => {
	const show = (p: CalciteProfile) => renderToStaticMarkup(
		<LocaleProvider locale="en" dict={getClientDict('en')}>
			<EntitiesPanel profile={p} ticks={p.tick_count} />
		</LocaleProvider>,
	);
	const p = makeSampleProfile();
	assert.doesNotMatch(show(p), /p95/);
	p.entities = p.entities.map((e, i) => (i === 0 ? { ...e, p95_ns: 123_400 } : e));
	const html = show(p);
	assert.match(html, /p95/);
	assert.ok(html.includes('123.4'));
});

function withReadings(ticks: { run_ns?: number; wait_ns?: number; throttled_us?: number }): CalciteProfile {
	const p = makeSampleProfile();
	p.revision = 2;
	p.steps = [
		{ id: 'settle', phase: 'between', total_ns: 40_000_000, max_ns: 9_000_000, ticks: 200 },
		{ id: 'services', phase: 'other', total_ns: 2_000_000, max_ns: 1_000_000, ticks: 240 },
		{ id: 'made_later', phase: 'other', total_ns: 1_000_000, max_ns: 500_000, ticks: 240 },
	];
	p.ticks = p.ticks.map((t) => ({ ...t, ...ticks, ns: 100_000_000 }));
	p.spikes = p.spikes.map((s) => ({ ...s, ...ticks, ns: 100_000_000, steps: [{ id: 'settle', ns: 60_000_000 }] }));
	return p;
}

test('a tick says what held it up only where its own readings settle it', () => {
	const ns = 100e6;
	assert.equal(tickCause({ ns, run_ns: 20e6, wait_ns: 70e6, throttled_us: 0 }, 4), 'short');
	assert.equal(tickCause({ ns, run_ns: 20e6, wait_ns: 70e6 }, 4), 'short');
	// The quota held each of four processors back for 40 ms, then for 10 ms, or an unknown number.
	assert.equal(tickCause({ ns, run_ns: 20e6, wait_ns: 70e6, throttled_us: 160_000 }, 4), 'throttled');
	assert.equal(tickCause({ ns, run_ns: 20e6, wait_ns: 70e6, throttled_us: 40_000 }, 4), 'short');
	assert.equal(tickCause({ ns, run_ns: 20e6, wait_ns: 70e6, throttled_us: 160_000 }), 'short');
	// It slept for 70 ms, less what the machine's host can have taken.
	assert.equal(tickCause({ ns, run_ns: 20e6, wait_ns: 10e6, stolen_us: 0 }), 'waiting');
	assert.equal(tickCause({ ns, run_ns: 20e6, wait_ns: 10e6, stolen_us: 10_000 }), 'waiting');
	assert.equal(tickCause({ ns, run_ns: 20e6, wait_ns: 10e6, stolen_us: 30_000 }), null);
	assert.equal(tickCause({ ns, run_ns: 20e6, wait_ns: 10e6 }), null);
	assert.equal(tickCause({ ns, run_ns: 90e6, wait_ns: 5e6, stolen_us: 0 }), null);
	assert.equal(tickCause({ ns, run_ns: 40e6, wait_ns: 30e6, stolen_us: 0 }), null);
	assert.equal(tickCause({ ns, run_ns: 0, wait_ns: 0, stolen_us: 0 }), null);
	assert.equal(tickCause({ ns, run_ns: 20e6 }), null);
	assert.equal(tickCause({ ns, throttled_us: 900 }), null);
});

test('slow ticks show their cause and longest steps, in every language', () => {
	const cases = [
		['throttled', { run_ns: 10_000_000, wait_ns: 85_000_000, throttled_us: 336_000 }],
		['short', { run_ns: 10_000_000, wait_ns: 85_000_000 }],
		['waiting', { run_ns: 10_000_000, wait_ns: 5_000_000, stolen_us: 20_000 }],
	] as const;
	for (const locale of LOCALES) {
		const text = stepText(locale);
		for (const [cause, readings] of cases) {
			const p = withReadings(readings);
			p.cpu = { process_ns: 9e9, ticks: 240, tick_run_ns: 2.4e9, tick_wait_ns: 4.8e8, quota_cpus: 1.5, quota_period_us: 100_000, periods: 120, throttled_periods: 30, throttled_us: 4e6, processors: 4, stolen_us: 40_000 };
			const findings = analyzeProfile(p, locale, profilePhases(locale));
			const html = renderToStaticMarkup(
				<LocaleProvider locale={locale} dict={getClientDict(locale)}>
					<Findings findings={findings} />
					<SpikesPanel profile={p} fills={phaseFills(p)} onShow={() => {}} />
					<StepsPanel profile={p} ticks={240} />
					<SystemPanel profile={p} />
				</LocaleProvider>,
			);
			assert.ok(html.includes(text[cause]), `${locale} ${cause}`);
			for (const other of ['throttled', 'short', 'waiting'] as const) {
				if (other !== cause) assert.ok(!html.includes(`>${text[other]}<`), `${locale} ${cause} also says ${other}`);
			}
			assert.equal(findings[0].title, text[`${cause}Ticks`].replace('{count}', '240').replace('{total}', '240'));
			assert.equal(findings[0].detail.includes(text.quotaOut.replace('{count}', '30').replace('{total}', '120')), cause !== 'waiting');
			for (const label of [stepLabel(locale, 'settle'), stepLabel(locale, 'services'), 'made_later', text.quota, text.usedUp, text.stolen]) assert.ok(html.includes(label.replaceAll("'", '&#x27;')), `${locale} ${label}`);
			assert.doesNotMatch(html, /\{\w+\}/);
		}
	}
});

test('a profile without the CPU readings, or older than the steps, says nothing of them', () => {
	const sample = makeSampleProfile();
	const uncounted = withReadings({});
	uncounted.cpu = { process_ns: 9e9 };
	for (const p of [sample, withReadings({}), uncounted]) {
		const text = stepText('en');
		const html = renderToStaticMarkup(
			<LocaleProvider locale="en" dict={getClientDict('en')}>
				<Findings findings={analyzeProfile(p)} />
				<SpikesPanel profile={p} fills={phaseFills(p)} onShow={() => {}} />
				<StepsPanel profile={p} ticks={240} />
				<SystemPanel profile={p} />
			</LocaleProvider>,
		);
		for (const word of [text.throttled, text.short, text.waiting, text.quota, text.ran, text.stolen.replace("'", '&#x27;'), 'Slow ticks']) assert.ok(!html.includes(word), word);
	}
});

test('the pools say how busy they were, and slow ticks what they waited for, in every language', () => {
	for (const locale of LOCALES) {
		const text = runText(locale);
		const p = makeSampleProfile();
		p.server.pools = [{ id: 'generators', threads: 7, per_dimension: true }, { id: 'packets', threads: 6, per_dimension: false }];
		p.pools = [
			{ id: 'generators', threads: 14, run_ns: 3e9, wait_ns: 1e9, idle_ns: 4e9 },
			{ id: 'packets', threads: 6, run_ns: 0, wait_ns: 0, idle_ns: 9e9, queue_mean: 2.5, queue_max: 40 },
			{ id: 'light', threads: 3, run_ns: 0, wait_ns: 0, idle_ns: 9e9 },
			{ id: 'made_later', queue_mean: 0, queue_max: 0 },
		];
		p.chunks_away = { mean: 281.94, max: 529 };
		p.waits = [
			{ id: 'chunk', total_ns: 80_000_000, max_ns: 60_000_000, times: 3 },
			{ id: 'made_later_wait', total_ns: 1_000_000, max_ns: 1_000_000, times: 1 },
		];
		p.spikes = p.spikes.map((s) => ({ ...s, ns: 100_000_000, waits: [{ id: 'light', ns: 60_000_000 }, { id: 'region_sync', ns: 9_000_000 }] }));
		const show = (profile: CalciteProfile) => renderToStaticMarkup(
			<LocaleProvider locale={locale} dict={getClientDict(locale)}>
				<SpikesPanel profile={profile} fills={phaseFills(profile)} onShow={() => {}} />
				<SystemPanel profile={profile} />
			</LocaleProvider>,
		);
		const html = show(p);
		const said = new Set([...html.matchAll(/>([^<>]+)</g)].map((m) => m[1].replace(/\s+/g, ' ')));
		for (const label of [text.busy, text.inLine, text.queue, text.chunksAway, text.waits, text.times, poolLabel(locale, 'generators'), poolLabel(locale, 'packets'), poolLabel(locale, 'light'), 'made_later', waitLabel(locale, 'chunk'), 'made_later_wait']) {
			assert.ok(said.has(label), `${locale} ${label}`);
		}
		assert.ok(html.includes(text.perDimension.replace('{count}', '7')), `${locale} threads of a dimension`);
		// 3 s of 8 on a processor, 1 s in line for one, 2.5 packets in hand and 40 at most, and 281.9 chunks not ready and 529 at most.
		for (const number of [/>37[.,]5\s?%</, />12[.,]5\s?%</, />2[.,]5 \/ 40</, />281[.,]9 \/ 529</]) assert.match(html, number, `${locale} ${number}`);
		// The light took over half of the slow tick, the region files less than a tenth.
		assert.ok(html.includes(text.waitedFor.replace('{what}', waitLabel(locale, 'light'))), `${locale} waited for the light`);
		assert.ok(!html.includes(waitLabel(locale, 'region_sync')), `${locale} names a short wait`);
		assert.doesNotMatch(html, /\{\w+\}|NaN/);
		const older = show(makeSampleProfile());
		for (const label of [`>${text.busy}<`, text.queue, text.chunksAway, text.waits, text.waitedFor.split('{')[0].trim()]) assert.ok(!older.includes(label), `${locale} ${label}`);
	}
	const words = runText('en');
	for (const locale of LOCALES.slice(1)) {
		const text = runText(locale);
		for (const key of ['region_files', 'light', 'generator_lead', 'other', 'busy', 'inLine', 'queue', 'chunksAway', 'waits', 'waitedFor', 'times', 'wait_chunk', 'wait_light', 'wait_generator', 'wait_region_read', 'wait_region_sync', 'wait_save_writers'] as const) {
			assert.notEqual(text[key], words[key], `${locale} ${key}`);
		}
	}
});

test('the system panel shows what the server ran with, in every language', () => {
	for (const locale of LOCALES) {
		const text = runText(locale);
		const p = makeSampleProfile();
		Object.assign(p.server, {
			build: { mode: 'release', commit: '0123456789abcdef', branch: 'my-branch', changed: true, built_at: 1_766_000_000_000, calx_version: '0.1.0', calx_commit: 'fedcba9876' },
			cpu_model: 'AMD EPYC 7763',
			container: true,
			pools: [{ id: 'generators', threads: 7, per_dimension: true }, { id: 'packets', threads: 6, per_dimension: false }, { id: 'made_later', threads: 5, per_dimension: false }],
			settings: { 'max-tick-time': 60_000, 'sync-chunk-writes': true, 'region-file-compression': 'lz4' },
			game_rules: { random_tick_speed: 3 },
			packs: ['vanilla', 'trade_rebalance'],
			other_packs: 2,
		});
		const html = renderToStaticMarkup(
			<LocaleProvider locale={locale} dict={getClientDict(locale)}>
				<SystemPanel profile={p} />
			</LocaleProvider>,
		);
		if (locale === 'nb') {
			for (const label of ['Datapacks', 'Gamerules', 'Gamerule', 'Maks. antall tråder']) assert.ok(html.includes(`>${label}<`), label);
		}
		const packs = `vanilla, trade_rebalance, ${text.otherPacks.replace('{count}', '2')}`;
		for (const shown of [text.build, `${text.release} · `, text.localChanges.replace('{branch}', 'my-branch'), '0.1.0 (fedcba9)', 'AMD EPYC 7763', `>${text.yes}<`, packs, text.threads, poolLabel(locale, 'generators'), text.perDimension.replace('{count}', '7'), 'made_later', 'max-tick-time', 'lz4', '>true<', text.rules, 'random_tick_speed']) {
			assert.ok(html.includes(shown), `${locale} ${shown}`);
		}
		assert.doesNotMatch(html, /\{\w+\}/);
	}
	const older = renderToStaticMarkup(
		<LocaleProvider locale="en" dict={getClientDict('en')}>
			<SystemPanel profile={makeSampleProfile()} />
		</LocaleProvider>,
	);
	const text = runText('en');
	for (const word of [text.build, text.processor, text.container, text.threads, text.settings, text.rules, text.packs]) assert.ok(!older.includes(`>${word}<`), word);
});

test('German profile measurements, findings and file errors use the selected language', async () => {
	const profile = makeSampleProfile();
	profile.server.tick_rate = 12.5;
	const html = renderToStaticMarkup(
		<LocaleProvider locale="de" dict={getClientDict('de')}>
			<Overview profile={profile} />
			<Findings findings={analyzeProfile(profile, 'de', profilePhases('de'))} />
			<Compare base={profile} head={profile} diff={diffProfiles(profile, profile)} onClose={() => {}} />
			<EntitiesPanel profile={profile} ticks={profile.tick_count} />
			<SystemPanel profile={profile} />
		</LocaleProvider>,
	);
	for (const text of ['12,5 TPS', 'Langsamster Tick', 'Ergebnisse', 'Vergleichen', 'Entitäten', 'Umgebung']) {
		assert.ok(html.includes(text), text);
	}
	assert.doesNotMatch(html, /Slowest tick|tick work|tick budget|Block entities|Worldgen workers|\{\w+\}/);
	await assert.rejects(parseUploadedFile(new File(['{'], 'invalid.json'), 'de'), { message: 'Die Datei enthält kein gültiges JSON.' });
});

test('Polish profile counters agree with their rendered values', () => {
	const profile = makeSampleProfile();
	profile.summary.spike_count = 22;
	profile.server.cpus = 12;
	profile.dimensions = [{ ...profile.dimensions[0], loaded_chunks: 1, entities: 3 }];
	const html = renderToStaticMarkup(
		<LocaleProvider locale="pl" dict={getClientDict('pl')}>
			<Overview profile={profile} />
		</LocaleProvider>,
	);
	for (const text of ['22 skoki', '12 rdzeni', '1 chunk · 3 byty', 'Najwolniejszy tick']) assert.ok(html.includes(text), text);
});

test('Russian counts agree in the summary, totals and findings', () => {
	const profile = withReadings({});
	profile.ticks = profile.ticks.slice(0, 21);
	profile.summary.spike_count = 21;
	profile.server.cpus = 12;
	profile.dimensions = [{ ...profile.dimensions[0], loaded_chunks: 1, entities: 23 }];
	const html = renderToStaticMarkup(
		<LocaleProvider locale="ru" dict={getClientDict('ru')}>
			<Overview profile={profile} />
			<Findings findings={analyzeProfile(profile, 'ru', profilePhases('ru'))} />
		</LocaleProvider>,
	);
	for (const text of ['21 скачок', '12 ядер', '1 чанк · 23 сущности', 'из 21 тика', 'Дольше 50 мс: 21 тик']) assert.ok(html.includes(text), text);
	assert.doesNotMatch(html, /Slowest tick|tick budget|[0-9] (?:ms|µs|MB|GB)\b|\{\w+\}/);
});
