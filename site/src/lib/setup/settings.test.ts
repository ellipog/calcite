import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DATA } from '../data';
import { diskBytes, diskSize, duration, squareChunks } from '../pregen';
import { applyPreset, DEFAULTS, files, motdLine, motdRuns, PRESETS, serverProperties, type Setup } from './settings';

// The keys Minecraft 26.4 reads from server.properties that the setup writes.
const VANILLA = [
	'allow-flight', 'difficulty', 'force-gamemode', 'gamemode', 'generate-structures', 'hardcore', 'level-name', 'level-seed', 'level-type',
	'max-players', 'motd', 'online-mode', 'pause-when-empty-seconds', 'server-port', 'simulation-distance', 'spawn-protection', 'view-distance', 'white-list',
];

test('the files for any server have nothing of Calcite\'s own', () => {
	for (const p of PRESETS) {
		const s: Setup = { ...applyPreset(DEFAULTS, p), dashboard: 'bottom', loginThrottle: 4000, players: [{ name: 'Notch', id: '069a79f4-44e9-4726-a5be-fca90e38aaf5', op: true }] };
		const made = files(s, null, new Uint8Array(1));
		assert.deepEqual(made.map((f) => f.name), ['server.properties', 'whitelist.json', 'ops.json', 'server-icon.png']);
		const lines = String(made[0].data).trimEnd().split('\n');
		assert.deepEqual(lines.filter((l) => !l.startsWith('#')).map((l) => l.split('=')[0]), VANILLA);
		assert.doesNotMatch(lines.filter((l) => l.startsWith('#')).join('\n'), /Calcite/);
	}
	assert.deepEqual(files({ ...DEFAULTS, loginThrottle: 4000 }, DATA.calciteProperties, null).map((f) => f.name), ['server.properties', 'calcite.properties']);
});

test('the MOTD\'s line is the one server.properties gets', () => {
	const motd: Setup['motd'] = ['&aÆrlig & \\o/', '&lsecond'];
	assert.equal(motdLine(motd), 'motd=\\u00A7a\\u00C6rlig & \\\\o/\\n\\u00A7lsecond');
	assert.ok(serverProperties({ ...DEFAULTS, motd }).split('\n').includes(motdLine(motd)));
	assert.equal(motdLine(DEFAULTS.motd), 'motd=A Minecraft Server');
});

test('the MOTD\'s second line starts in the style the first ends in', () => {
	const green = { text: 'World', colour: '#55FF55' };
	assert.deepEqual(motdRuns(['&aHello', 'World']), [[{ ...green, text: 'Hello' }], [green]]);
	assert.deepEqual(motdRuns(['Hello&a', 'World']), [[{ text: 'Hello' }], [green]]);
	assert.deepEqual(motdRuns(['&aHello', '&rWorld']), [[{ ...green, text: 'Hello' }], [{ text: 'World' }]]);
	assert.deepEqual(motdRuns(['', '']), [[], []]);
});

test('a pregenerated area\'s chunks, time and disk space', () => {
	assert.equal(squareChunks(512), 4096);
	assert.equal(squareChunks(2000), 62_500);
	assert.equal(diskBytes(4096, { chunk: 10_000, edge: 80_000 }), 4096 * 10_000 + 256 * 80_000);
	assert.equal(duration(90, 'en'), '1.5 min');
	assert.equal(duration(86_400, 'en'), '24 hr');
	assert.equal(duration(259_200, 'en'), '3 days');
	assert.equal(diskSize(4.2e9, 'en'), '4.2 GB');
	assert.equal(diskSize(61_400_000, 'en'), '61.4 MB');
});
