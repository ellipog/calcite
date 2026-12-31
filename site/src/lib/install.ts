// The one-line installers, which are the files in site/install. install.sh and install.ps1 are
// served as they are, and install-stable.sh and install-stable.ps1 with one line changed.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

type Installer = 'install.sh' | 'install.ps1';

/** The line in each script that says what to install when no option does, and the stable one's. */
const CHANNEL_LINE: Record<Installer, [nightly: string, stable: string]> = {
	'install.sh': ['\nDEFAULT_CHANNEL=""\n', '\nDEFAULT_CHANNEL=release\n'],
	'install.ps1': ["\n    $defaultChannel = ''\n", "\n    $defaultChannel = 'release'\n"],
};

/** An installer as plain text, so a browser shows it and a shell can run it. With `stable` it takes
 *  the newest stable release unless an option says otherwise. */
export function installScript(name: Installer, stable = false): Response {
	let script = readFileSync(join(process.cwd(), 'install', name), 'utf8');
	if (stable) {
		const [from, to] = CHANNEL_LINE[name];
		const parts = script.split(from);
		// The routes are prerendered, so this stops the build rather than serve nightlies as stable.
		if (parts.length !== 2) throw new Error(`${name} should set its default channel once`);
		script = parts.join(to);
	}
	return new Response(script, {
		// Next would let a cache keep a prerendered file for a year, and a fixed installer has to get out.
		headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=60, s-maxage=300' },
	});
}
