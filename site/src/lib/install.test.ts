import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { NextRequest } from 'next/server';
import { GET as powershell } from '@/app/install.ps1/route';
import { GET as shell } from '@/app/install.sh/route';
import nextConfig from '../../next.config';
import { proxy } from '../proxy';
import { installCommand, TARGET_LIST } from './downloads';

test('the installers are served byte for byte, as text', async () => {
	for (const [name, get] of [['install.sh', shell], ['install.ps1', powershell]] as const) {
		const r = get();
		assert.equal(r.headers.get('content-type'), 'text/plain; charset=utf-8');
		assert.equal(r.headers.get('cache-control'), 'public, max-age=60, s-maxage=300');
		const text = await r.text();
		assert.equal(text, readFileSync(`install/${name}`, 'utf8'));
		// Windows PowerShell reads a file without a byte order mark in the system's code page, and sh
		// takes a carriage return for part of a word.
		assert.match(text, /^[\x00-\x0c\x0e-\x7f]*$/);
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

test('the installers are not taken for English pages', async () => {
	const { afterFiles } = (await nextConfig('phase-production-build').rewrites!()) as { afterFiles: { source: string }[] };
	const page = new RegExp(`^${afterFiles[1].source.replace('/:path(', '/(')}$`);
	for (const path of ['/install.sh', '/install.ps1']) assert.ok(!page.test(path), path);
	assert.ok(page.test('/download'));
});

test('the installers stay where they are for a visitor with another language', () => {
	const location = (path: string) =>
		proxy(new NextRequest(`https://calcitemc.com${path}`, { headers: { 'user-agent': 'Mozilla/5.0', accept: 'text/html', 'accept-language': 'nb' } })).headers.get('location');
	for (const path of ['/install.sh', '/install.ps1']) assert.equal(location(path), null);
	assert.ok(location('/download')?.endsWith('/nb/download'));
});
