// One-bit pictures as PNG files, on the server or in a script: each cell k × k pixels of ink or
// paper, or transparent where there's no paper. A palette PNG, deflated with node's zlib.

import { deflateSync, inflateSync } from 'node:zlib';
import { rgb } from './dither/math';

const CRC = (() => {
	const t = new Uint32Array(256);
	for (let n = 0; n < 256; n++) {
		let c = n;
		for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
		t[n] = c >>> 0;
	}
	return t;
})();

function crc(buf: Uint8Array) {
	let c = 0xffffffff;
	for (const b of buf) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8);
	return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Uint8Array) {
	const out = Buffer.alloc(12 + data.length);
	out.writeUInt32BE(data.length, 0);
	out.write(type, 4, 'ascii');
	out.set(data, 8);
	out.writeUInt32BE(crc(out.subarray(4, 8 + data.length)), 8 + data.length);
	return out;
}

/** bits, cols × rows, as a PNG of k pixels a cell, ink on paper, or on nothing with paper null.
 *  A palette PNG, unless rgba asks for full color, as an .ico's PNGs must be. */
export function bitsToPNG(bits: ArrayLike<number>, cols: number, rows: number, k: number, ink: string, paper: string | null, rgba = false): Buffer {
	const W = cols * k, H = rows * k, px = rgba ? 4 : 1, raw = Buffer.alloc((W * px + 1) * H);
	const [ir, ig, ib] = rgb(ink), [pr, pg, pb] = paper ? rgb(paper) : [0, 0, 0];
	for (let y = 0; y < H; y++) {
		const row = y * (W * px + 1), src = Math.floor(y / k) * cols;
		for (let x = 0; x < W; x++) {
			const on = bits[src + Math.floor(x / k)] ? 1 : 0, at = row + 1 + x * px;
			if (!rgba) raw[at] = on;
			else raw.set(on ? [ir, ig, ib, 255] : [pr, pg, pb, paper ? 255 : 0], at);
		}
	}
	const head = Buffer.alloc(13);
	head.writeUInt32BE(W, 0);
	head.writeUInt32BE(H, 4);
	head[8] = 8; // bit depth
	head[9] = rgba ? 6 : 3; // RGBA, or a palette
	return Buffer.concat([
		Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
		chunk('IHDR', head),
		...(rgba ? [] : [chunk('PLTE', Uint8Array.from([pr, pg, pb, ir, ig, ib]))]),
		...(rgba || paper ? [] : [chunk('tRNS', Uint8Array.from([0, 255]))]),
		chunk('IDAT', deflateSync(raw, { level: 9 })),
		chunk('IEND', new Uint8Array(0)),
	]);
}

/** The rows of an RGBA picture, 4 bytes a pixel, as ImageResponse makes it. */
export function rowsOf(png: Buffer): Buffer[] {
	const W = png.readUInt32BE(16), H = png.readUInt32BE(20);
	if (png[24] !== 8 || png[25] !== 6 || png[28] !== 0) throw new Error('rowsOf reads 8-bit RGBA PNGs without interlacing');
	const parts: Buffer[] = [];
	for (let at = 8; at < png.length; at += 12 + png.readUInt32BE(at))
		if (png.toString('ascii', at + 4, at + 8) === 'IDAT') parts.push(png.subarray(at + 8, at + 8 + png.readUInt32BE(at)));
	const raw = inflateSync(Buffer.concat(parts)), n = W * 4, rows: Buffer[] = [];
	let last = Buffer.alloc(n);
	for (let y = 0; y < H; y++) {
		const from = y * (n + 1), filter = raw[from], row = Buffer.from(raw.subarray(from + 1, from + 1 + n));
		for (let i = 0; i < n; i++) {
			const left = i < 4 ? 0 : row[i - 4], up = last[i], corner = i < 4 ? 0 : last[i - 4], p = left + up - corner;
			const dl = Math.abs(p - left), du = Math.abs(p - up), dc = Math.abs(p - corner);
			row[i] += filter === 1 ? left : filter === 2 ? up : filter === 3 ? (left + up) >> 1 : filter === 4 ? (dl <= du && dl <= dc ? left : du <= dc ? up : corner) : 0;
		}
		rows.push(row);
		last = row;
	}
	return rows;
}

/**
 * An RGBA picture drawn only in ink on paper, as ImageResponse makes it, as a palette PNG of 16
 * steps from paper to ink: the same to look at, and about a fifth of the size.
 */
export function inkPNG(png: Buffer, ink: string, paper: string): Buffer {
	const W = png.readUInt32BE(16), H = png.readUInt32BE(20), a = rgb(paper), b = rgb(ink);
	// the channel that tells ink from paper best says how far a pixel is between them
	const c = [0, 1, 2].reduce((m, i) => (Math.abs(b[i] - a[i]) > Math.abs(b[m] - a[m]) ? i : m), 0);
	const wide = Math.ceil(W / 2), out = Buffer.alloc((wide + 1) * H);
	for (const [y, row] of rowsOf(png).entries()) {
		for (let x = 0; x < W; x++) {
			const step = Math.max(0, Math.min(15, Math.round((15 * (row[x * 4 + c] - a[c])) / (b[c] - a[c]))));
			out[y * (wide + 1) + 1 + (x >> 1)] |= x & 1 ? step : step << 4;
		}
	}
	const head = Buffer.from(png.subarray(16, 29));
	head[8] = 4; // bit depth
	head[9] = 3; // a palette
	return Buffer.concat([
		png.subarray(0, 8),
		chunk('IHDR', head),
		chunk('PLTE', Uint8Array.from({ length: 48 }, (_, i) => Math.round(a[i % 3] + ((b[i % 3] - a[i % 3]) * Math.floor(i / 3)) / 15))),
		chunk('IDAT', deflateSync(out, { level: 9 })),
		chunk('IEND', new Uint8Array(0)),
	]);
}

/** A PNG with a line of ASCII text in it under a key, which viewers skip. */
export function withPngText(png: Buffer, key: string, text: string): Buffer {
	// after the signature and IHDR, which must come first
	const at = 8 + 25;
	return Buffer.concat([png.subarray(0, at), chunk('tEXt', Buffer.from(`${key}\0${text}`, 'latin1')), png.subarray(at)]);
}

/** The text a PNG has under a key, if any. */
export function pngText(png: Buffer, key: string): string | undefined {
	for (let at = 8; at + 12 <= png.length; at += 12 + png.readUInt32BE(at)) {
		if (png.toString('ascii', at + 4, at + 8) !== 'tEXt') continue;
		const data = png.toString('latin1', at + 8, at + 8 + png.readUInt32BE(at)), end = data.indexOf('\0');
		if (data.slice(0, end) === key) return data.slice(end + 1);
	}
	return undefined;
}

/** PNGs in an .ico file, which every browser reads, each at its own size. */
export function ico(pngs: { size: number; png: Buffer }[]): Buffer {
	const head = Buffer.alloc(6 + 16 * pngs.length);
	head.writeUInt16LE(0, 0);
	head.writeUInt16LE(1, 2);
	head.writeUInt16LE(pngs.length, 4);
	let at = head.length;
	pngs.forEach((p, i) => {
		const e = 6 + 16 * i;
		head[e] = p.size >= 256 ? 0 : p.size;
		head[e + 1] = p.size >= 256 ? 0 : p.size;
		head.writeUInt16LE(1, e + 4);
		head.writeUInt16LE(32, e + 6);
		head.writeUInt32LE(p.png.length, e + 8);
		head.writeUInt32LE(at, e + 12);
		at += p.png.length;
	});
	return Buffer.concat([head, ...pngs.map((p) => p.png)]);
}
