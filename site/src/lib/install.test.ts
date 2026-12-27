import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { NextRequest } from 'next/server';
import { GET as stablePowershell } from '@/app/install-stable.ps1/route';
import { GET as stableShell } from '@/app/install-stable.sh/route';
import { GET as powershell } from '@/app/install.ps1/route';
import { GET as shell } from '@/app/install.sh/route';
import nextConfig from '../../next.config';
import { proxy } from '../proxy';
import { installCommand, TARGET_LIST, TARGETS } from './downloads';

const PATHS = ['/install.sh', '/install.ps1', '/install-stable.sh', '/install-stable.ps1'];

test('the installers are served as text', async () => {
	for (const get of [shell, powershell, stableShell, stablePowershell]) {
		const r = get();
		assert.equal(r.headers.get('content-type'), 'text/plain; charset=utf-8');
		assert.equal(r.headers.get('cache-control'), 'public, max-age=60, s-maxage=300');
		// Windows PowerShell reads a file without a byte order mark in the system's code page, and sh
		// takes a carriage return for part of a word.
		assert.match(await r.text(), /^[\x00-\x0c\x0e-\x7f]*$/);
	}
});

test('the nightly installers are the files byte for byte', async () => {
	assert.equal(await shell().text(), readFileSync('install/install.sh', 'utf8'));
	assert.equal(await powershell().text(), readFileSync('install/install.ps1', 'utf8'));
});

test('the stable installers differ only in the line with the default channel', async () => {
	for (const [nightly, stable, from, to] of [
		[shell, stableShell, 'DEFAULT_CHANNEL=""', 'DEFAULT_CHANNEL=release'],
		[powershell, stablePowershell, "    $defaultChannel = ''", "    $defaultChannel = 'release'"],
	] as const) {
		const before = (await nightly().text()).split('\n');
		const after = (await stable().text()).split('\n');
		assert.equal(after.length, before.length);
		const changed = before.flatMap((line, i) => (line === after[i] ? [] : [[line, after[i]]]));
		assert.deepEqual(changed, [[from, to]]);
	}
});

test('the command on the download page is the one each script says', () => {
	for (const target of TARGET_LIST) {
		for (const stable of [false, true]) {
			const command = installCommand(target, stable);
			if (target.os === 'macos') assert.equal(command, null);
			else assert.ok(readFileSync(`install/install.${target.os === 'windows' ? 'ps1' : 'sh'}`, 'utf8').includes(`#     ${command}\n`));
		}
	}
});

test('stable has a short command of its own', () => {
	assert.equal(installCommand(TARGETS['windows-x64'], true), 'irm https://calcitemc.com/install-stable.ps1 | iex');
	assert.equal(installCommand(TARGETS['linux-x64'], true), 'curl -fsSL https://calcitemc.com/install-stable.sh | sh');
	assert.equal(installCommand(TARGETS['windows-x64']), 'irm https://calcitemc.com/install.ps1 | iex');
	assert.equal(installCommand(TARGETS['linux-x64']), 'curl -fsSL https://calcitemc.com/install.sh | sh');
});

test('the installers are not taken for English pages', async () => {
	const { afterFiles } = (await nextConfig('phase-production-build').rewrites!()) as { afterFiles: { source: string }[] };
	const page = new RegExp(`^${afterFiles[1].source.replace('/:path(', '/(')}$`);
	for (const path of PATHS) assert.ok(!page.test(path), path);
	assert.ok(page.test('/download'));
});

test('the installers stay where they are for a visitor with another language', () => {
	const location = (path: string) =>
		proxy(new NextRequest(`https://calcitemc.com${path}`, { headers: { 'user-agent': 'Mozilla/5.0', accept: 'text/html', 'accept-language': 'nb' } })).headers.get('location');
	for (const path of PATHS) assert.equal(location(path), null);
	assert.ok(location('/download')?.endsWith('/nb/download'));
});
