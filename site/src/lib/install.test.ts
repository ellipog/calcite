import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import nextConfig from '../../next.config';
import { installCommand, TARGET_LIST } from './downloads';
import { installScript } from './install';

test('the installers are served byte for byte, as text', async () => {
	for (const name of ['install.sh', 'install.ps1'] as const) {
		const r = installScript(name);
		assert.equal(r.headers.get('content-type'), 'text/plain; charset=utf-8');
		const text = await r.text();
		assert.equal(text, readFileSync(`install/${name}`, 'utf8'));
		// Windows PowerShell reads a file without a byte order mark in the system's code page.
		assert.match(text, /^[\x00-\x7f]*$/);
	}
});

test('the command on the download page is the one each script says', () => {
	for (const target of TARGET_LIST) {
		const command = installCommand(target);
		if (target.os === 'macos') assert.equal(command, null);
		else assert.ok(readFileSync(`install/install.${target.os === 'windows' ? 'ps1' : 'sh'}`, 'utf8').includes(command!));
	}
});

test('the installers are not taken for English pages', async () => {
	const { afterFiles } = (await nextConfig('phase-production-build').rewrites!()) as { afterFiles: { source: string }[] };
	const page = new RegExp(`^${afterFiles[1].source.replace('/:path(', '/(')}$`);
	for (const path of ['/install.sh', '/install.ps1']) assert.ok(!page.test(path), path);
	assert.ok(page.test('/download'));
});
