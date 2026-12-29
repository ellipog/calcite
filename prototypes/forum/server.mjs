import { createServer } from 'node:http';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { seed, users } from './data.mjs';
import { apply, view, InputError } from './forum.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const assets = new Map([
	['/', ['index.html', 'text/html; charset=utf-8']],
	['/app.js', ['app.js', 'text/javascript; charset=utf-8']],
	['/topics.mjs', ['topics.mjs', 'text/javascript; charset=utf-8']],
	['/art.js', ['art.js', 'text/javascript; charset=utf-8']],
	['/forum.css', ['forum.css', 'text/css; charset=utf-8']],
	['/mark.svg', ['../../site/src/app/icon.svg', 'image/svg+xml']],
	['/regular.woff', ['../../site/src/app/fonts/BricolageGrotesque-Regular.woff', 'font/woff']],
	['/bold.ttf', ['../../site/src/app/fonts/BricolageGrotesque-ExtraBold.ttf', 'font/ttf']],
	['/mono.ttf', ['../../site/src/app/fonts/DMMono-Regular.ttf', 'font/ttf']],
]);

export function forumServer(file) {
	mkdirSync(dirname(file), { recursive: true });
	function save(value) {
		writeFileSync(file + '.tmp', JSON.stringify(value), { mode: 0o600, flush: true });
		renameSync(file + '.tmp', file);
	}
	if (!existsSync(file)) save(seed());
	let state = JSON.parse(readFileSync(file, 'utf8'));
	return createServer(async (req, res) => {
		const host = '127.0.0.1:' + req.socket.localPort;
		res.setHeader('Cache-Control', 'no-store');
		res.setHeader('X-Content-Type-Options', 'nosniff');
		res.setHeader('Content-Security-Policy', "default-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
		const json = (status, data) => {
			res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
			res.end(JSON.stringify(data));
		};
		try {
			if (req.headers.host !== host || (req.headers.origin && req.headers.origin !== 'http://' + host)) return json(403, { error: 'Kun lokal tilgang.' });
			const url = new URL(req.url, 'http://' + host);
			if (url.pathname === '/api') {
				const user = url.searchParams.get('user') ?? 'guest';
				if (user !== 'guest' && !Object.hasOwn(users, user)) return json(400, { error: 'Ukjent testbruker.' });
				let result;
				if (req.method === 'POST') {
					if (req.headers['content-type'] !== 'application/json' || req.headers.origin !== 'http://' + host) return json(403, { error: 'Ugyldig forespørsel.' });
					let body = '';
					req.setEncoding('utf8');
					for await (const chunk of req) {
						body += chunk;
						if (body.length > 64000) return json(413, { error: 'For mye tekst.' });
					}
					let action;
					try { action = JSON.parse(body); } catch { throw new InputError('Kunne ikke lese forespørselen.'); }
					if (!action || typeof action !== 'object') throw new InputError('Ugyldig forespørsel.');
					const next = structuredClone(state);
					result = apply(next, user, action);
					save(next);
					state = next;
				} else if (req.method !== 'GET') return json(405, {});
				return json(200, { ...view(state, user), result });
			}
			if (req.method !== 'GET' && req.method !== 'HEAD') return json(405, {});
			const page = /^\/(forum|plugins|guider|utgivelser|discord|varsler|moderering)(\/[^/]+)?\/?$/.test(url.pathname);
			const asset = assets.get(page ? '/' : url.pathname);
			if (!asset) return json(404, {});
			const content = readFileSync(resolve(here, asset[0]));
			res.writeHead(200, { 'Content-Type': asset[1] });
			res.end(content);
		} catch (error) {
			if (error instanceof InputError) return json(400, { error: error.message });
			console.error(error);
			json(500, { error: 'Den lokale serveren fikk en feil. Prøv igjen.' });
		}
	});
}

if (resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
	const port = Number(process.env.PORT || 8461);
	const file = resolve(process.env.FORUM_DATA || resolve(here, '../../build/forum-demo/forum.json'));
	const server = forumServer(file);
	server.listen(port, '127.0.0.1', () => console.log(`Calcite · http://127.0.0.1:${server.address().port}/forum\n${file}`));
}
