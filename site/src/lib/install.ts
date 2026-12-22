// The one-line installers, which are the files in site/install as they are.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/** An installer as plain text, so a browser shows it and a shell can run it. */
export function installScript(name: 'install.sh' | 'install.ps1'): Response {
	return new Response(readFileSync(join(process.cwd(), 'install', name), 'utf8'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
