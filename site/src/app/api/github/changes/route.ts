import { catchUp, githubNumbers, listen } from '@/lib/github-live';

// Tells an open /github page when its numbers change, as server-sent events. Each one is the
// numbers' version, and `v` is the version the page was drawn with.

export const dynamic = 'force-dynamic';

const BEAT_MS = 25_000;

export async function GET(req: Request) {
	// tells the page itself once it's done
	void catchUp();
	const now = (await githubNumbers())?.version ?? '';
	const drawn = new URL(req.url).searchParams.get('v');

	const text = new TextEncoder();
	let stop = () => {};
	const body = new ReadableStream<Uint8Array>({
		start(to) {
			const write = (s: string) => {
				try {
					to.enqueue(text.encode(s));
				} catch {
					stop();
				}
			};
			const end = listen({
				send: (version) => write(`data: ${version}\n\n`),
				close: () => {
					stop();
					try {
						to.close();
					} catch {
						// The page left just now.
					}
				},
			});
			if (!end) {
				to.close();
				return;
			}
			// so a proxy doesn't take the quiet for a dead connection
			const beat = setInterval(() => write(':\n\n'), BEAT_MS);
			stop = () => {
				end();
				clearInterval(beat);
			};
			req.signal.addEventListener('abort', () => stop());
			write('retry: 5000\n\n');
			if (now !== drawn) write(`data: ${now}\n\n`);
		},
		cancel: () => stop(),
	});
	// no-transform keeps it from being compressed, which would hold each message back. A connection
	// that's kept after this answer would be used to ask again, and the site couldn't stop.
	return new Response(body, { headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store, no-transform', 'X-Accel-Buffering': 'no', Connection: 'close' } });
}
