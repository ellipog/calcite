// Draw on an integer grid, then print each tone using the site's ordered dither.
const Art = (() => {
	const rank = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
	const cache = new Map();

	function plate(w, h) {
		const cells = new Int8Array(w * h).fill(-1);
		function rect(x, y, width, height, tone = 16) {
			for (let row = Math.max(0, y); row < Math.min(h, y + height); row++) {
				if (x < w && x + width > 0) cells.fill(tone, row*w + Math.max(x, 0), row*w + Math.min(w, x + width));
			}
		}
		function box(x, y, width, height, tone = 0, stroke = 2) {
			rect(x, y, width, height);
			rect(x + stroke, y + stroke, width - 2*stroke, height - 2*stroke, tone);
		}
		function line(x, y, a, b, thickness = 1, tone = 16) {
			const n = Math.max(Math.abs(x-a), Math.abs(y-b), 1);
			for (let i = 0; i <= n; i++) rect(Math.round(x + (a-x)*i/n), Math.round(y + (b-y)*i/n), thickness, thickness, tone);
		}
		function disk(cx, cy, radius, tone = 16) {
			for (let dy = -radius; dy <= radius; dy++) {
				const half = Math.round(Math.sqrt(radius*radius - dy*dy));
				rect(cx-half, cy+dy, 2*half+1, 1, tone);
			}
		}
		function star(x, y, r = 2, tone = 16) {
			rect(x-r, y, r*2+1, 1, tone);
			rect(x, y-r, 1, r*2+1, tone);
		}
		function print(ink, paper) {
			const canvas = document.createElement('canvas');
			canvas.width = w;
			canvas.height = h;
			const ctx = canvas.getContext('2d');
			for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
				const v = cells[y*w+x];
				if (v < 0) continue;
				ctx.fillStyle = v > rank[(y%4)*4 + x%4] ? ink : paper;
				ctx.fillRect(x, y, 1, 1);
			}
			return canvas;
		}
		return { rect, box, line, disk, star, cells, print };
	}

	function emblem(name) {
		const p = plate(48, 48);
		const { rect, box, line, disk, star } = p;
		switch (name) {
			case 'house':
				box(30, 5, 7, 15, 8);
				rect(29, 4, 9, 3);
				box(7, 21, 34, 21, 3);
				rect(30, 23, 9, 17, 10);
				for (let i = 0; i < 6; i++) {
					rect(2+i*3, 21-i*3, 43-i*4, 4);
					rect(8+i*3, 21-i*3, 32-i*4, 2, 8);
				}
				line(3, 22, 18, 7, 3);
				line(18, 7, 33, 22, 3);
				for (let i = 0; i < 11; i++) rect(18-i, 12+i, i*2+1, 1, 0);
				box(16, 17, 5, 5, 0, 1);
				box(14, 28, 9, 14, 12);
				rect(19, 34, 2, 2, 0);
				box(25, 28, 5, 7, 0, 1);
				rect(34, 28, 3, 7, 0);
				rect(5, 40, 39, 3);
				star(6, 9); star(42, 14, 1);
				break;
			case 'map':
				for (let x = 0; x < 42; x++) {
					const fold = Math.abs(x%26 - 13);
					const y = 13 + Math.floor(fold/2);
					rect(x+3, y, 1, 25);
					if (x > 1 && x < 40) rect(x+3, y+2, 1, 21, x < 13 ? 3 : x < 26 ? 8 : 1);
				}
				line(15, 15, 15, 35); line(29, 20, 29, 40);
				line(7, 33, 12, 28, 2); line(12, 28, 20, 31, 2); line(20, 31, 27, 26, 2);
				for (let i = 0; i < 10; i++) rect(22+i, 16+i, 19-i*2, 2);
				disk(31, 12, 10); disk(31, 12, 5, 0); disk(31, 12, 2);
				star(9, 8); break;
			case 'chest':
				box(4, 13, 40, 28, 6);
				rect(33, 15, 9, 24, 11);
				rect(6, 16, 26, 2, 0);
				rect(5, 23, 38, 4);
				rect(31, 14, 2, 26);
				box(14, 20, 10, 12); rect(18, 24, 2, 5);
				rect(8, 36, 21, 1);
				star(9, 7); star(30, 5, 3); star(40, 9, 1);
				break;
			case 'island':
				for (let y = 0; y < 18; y++) {
					const s = Math.floor(y/3)*3;
					rect(4+s, 24+y, 40-s*2, 1);
					rect(6+s, 24+y, 18-s, 1, 7);
				}
				box(3, 21, 42, 7, 2);
				rect(15, 9, 4, 13); rect(6, 7, 22, 9); rect(10, 3, 14, 7);
				rect(8, 8, 13, 6, 8); rect(12, 5, 10, 6, 5);
				rect(32, 16, 2, 6); rect(29, 13, 8, 5); star(36, 6);
				rect(7, 36, 3, 3); rect(35, 40, 2, 2); break;
			case 'bubble':
			case 'plug':
				box(14, 16, 31, 21, 10);
				for (let i = 0; i < 7; i++) rect(31+i, 36+i, 8-i, 1);
				box(3, 6, 34, 23);
				for (let i = 0; i < 8; i++) rect(9, 28+i, 10-i, 1);
				if (name === 'plug') {
					line(12, 16, 24, 16, 3); rect(10, 13, 5, 9); rect(25, 13, 5, 9);
				} else for (let i = 0; i < 3; i++) rect(10+i*8, 15, 4, 4);
				break;
			case 'pearl':
				disk(23, 24, 17); disk(23, 24, 14, 10); disk(20, 21, 11, 4);
				line(13, 20, 19, 14, 3, 0); rect(21, 14, 4, 2, 0);
				line(28, 34, 34, 28, 2); star(40, 8, 3); star(6, 38); star(8, 9, 1); break;
			case 'heart':
				disk(14, 16, 10); disk(33, 16, 10);
				for (let i = 0; i < 20; i++) rect(4+i, 18+i, 40-i*2, 4);
				disk(14, 16, 7, 3); disk(33, 16, 7, 7);
				for (let i = 0; i < 17; i++) rect(7+i, 18+i, 34-i*2, 3, i < 10 ? 5 : 10);
				rect(10, 14, 6, 3, 0); star(40, 34); break;
			case 'crown':
				for (let i = 0; i < 23; i++) {
					const inset = Math.max(0, 10-i);
					rect(5, 11+i, 19-inset*2, 1);
					rect(24+inset, 11+i, 19-inset, 1);
					rect(23-Math.min(12,i), 7+i, Math.min(12,i)*2+2, 1);
					rect(5, 11+i, Math.min(i+1, 15), 1);
				}
				rect(8, 24, 32, 7, 5); box(6, 34, 36, 6);
				disk(24, 26, 4); disk(24, 26, 2, 0); star(24, 5); break;
			case 'lantern':
				box(18, 3, 12, 12); rect(13, 11, 22, 5); box(10, 15, 28, 24, 2);
				rect(14, 19, 2, 16); rect(32, 19, 2, 16);
				rect(9, 36, 30, 5); rect(14, 41, 20, 3); star(24, 27, 5);
				star(4, 16); star(43, 31); break;
			case 'pot':
				box(7, 19, 34, 20, 8); rect(3, 18, 42, 5); rect(11, 38, 26, 4);
				rect(12, 24, 3, 10, 0); rect(7, 14, 34, 3); rect(20, 11, 8, 4);
				for (const x of [13, 22, 31]) { rect(x, 6, 2, 4); rect(x+2, 3, 2, 4); }
				break;
			case 'cart':
				box(6, 14, 36, 18, 7); box(3, 10, 42, 6);
				for (const x of [14, 34]) { disk(x, 34, 5); disk(x, 34, 2, 0); }
				rect(2, 39, 44, 2); rect(10, 19, 28, 2, 0); break;
			case 'sign':
				box(20, 4, 7, 40, 8); box(4, 9, 34, 12); box(9, 23, 35, 12, 6);
				for (let i = 0; i < 6; i++) { rect(37+i, 9+i, 1, 12-2*i); rect(9-i, 23+i, 1, 12-2*i); }
				rect(11, 14, 20, 2); rect(17, 28, 19, 2); break;
			case 'shovel':
				line(11, 36, 37, 10, 5); line(14, 34, 36, 12, 1, 0);
				line(30, 6, 40, 16, 3); line(30, 6, 34, 2, 3); line(34, 2, 44, 12, 3); line(44, 12, 40, 16, 3);
				line(5, 29, 16, 18, 12); rect(4, 31, 13, 12); line(8, 30, 16, 22, 8, 6);
				star(10, 10, 3); star(34, 34); break;
			case 'ballot':
				box(5, 24, 38, 18, 6); rect(4, 22, 40, 5); box(11, 4, 26, 21);
				line(16, 13, 21, 18, 3); line(21, 18, 30, 9, 3); break;
			case 'stairs':
				for (let i = 0; i < 3; i++) box(4+i*11, 30-i*11, 39-i*11, 12, i%2 ? 8 : 2);
				rect(35, 10, 6, 30, 12); break;
			default:
				for (let x = 0; x < 38; x++) {
					const y = Math.floor(Math.abs(19-x)/2);
					rect(5+x, 3+y, 1, 41-y*2);
					if (x > 1 && x < 36) {
						rect(5+x, 5+y, 1, 16-2*y, 3);
						rect(5+x, 23-y, 1, 18, x < 18 ? 7 : x > 19 ? 12 : 16);
					}
				}
				if (name === 'ore') { rect(11, 22, 5, 5); rect(17, 31, 4, 4); rect(29, 25, 6, 5, 0); }
		}
		return p;
	}

	function landscape(name, seed) {
		const p = plate(240, 92);
		const { rect, disk, star } = p;
		let s = 723 + seed;
		const rand = n => (s = s * 16807 % 2147483647) % n;
		const night = ['pearl', 'lantern', 'heart', 'ore', 'plug'].includes(name);
		for (let y = 0; y < 92; y++) rect(0, y, 240, 1, night ? 16-Math.floor(y/7) : Math.max(0, 4-Math.floor(y/8)));
		const sun = seed%2 ? 52 : 187;
		disk(sun, 24, 13, night ? 0 : 9);
		if (night) {
			disk(sun+5, 20, 11, 16);
			for (let i = 0; i < 40; i++) star(rand(240), rand(41), i%6 ? 0 : 2, 0);
		} else for (let i = 0; i < 7; i++) {
			const x = rand(235)-10, y = rand(27)+4;
			rect(x, y, 32, 3, 0); rect(x+7, y-4, 15, 5, 0); rect(x+18, y-2, 10, 3, 0);
		}
		for (let layer = 0; layer < 3; layer++) {
			const phase = rand(25);
			for (let x = 0; x < 240; x += 3) {
				const y = 2*Math.floor(18 + layer*6 + Math.sin(x/15+phase)*4 + Math.sin(x/6+phase)*1.5 + rand(2));
				rect(x, y, 3, 92-y, 3+layer*3);
				if (layer === 2 && rand(3)) rect(x, y-rand(6), 2, 7, 9);
			}
		}
		rect(0, 65, 240, 27, night ? 11 : 2);
		for (let i = 0; i < 90; i++) rect(rand(240), rand(26)+65, rand(14)+1, 1, rand(2)*12);
		for (let side = 0; side < 2; side++) {
			const width = 37 + rand(53);
			for (let i = 0; i < width; i += 4) {
				const y = 55 + Math.floor(i/width*13)*2 + rand(3);
				const x = side ? 236-i : i;
				rect(x, y, 4, 92-y); rect(x, y, 4, 2, 6); rect(x, y+5, 3, rand(15), 12);
			}
			for (let i = 0; i < 7; i++) {
				const d = rand(width-9), x = side ? 240-d : d;
				const y = 59+Math.floor(d/width*25), tall = rand(24)+12;
				rect(x-1, y-tall, 3, tall);
				for (let k = 0; k < 4; k++) {
					const r = (k+1)*Math.ceil(tall/16);
					rect(x-r, y-tall+k*5, r*2+1, 6);
					rect(x-r, y-tall+k*5, r, 2, 10);
				}
			}
		}
		const icon = emblem(name).cells;
		// Cut a paper keyline around the subject, then stamp it over the scenery.
		for (const border of [true, false]) icon.forEach((v, i) => {
			if (v < 0) return;
			const x = 84 + Math.floor(i%48 * 1.5), y = 9 + Math.floor(Math.floor(i/48)*1.5);
			if (border) rect(x-2, y-2, 6, 6, 0);
			else rect(x, y, 2, 2, v);
		});
		return p;
	}

	// The 24-cell header mark follows the quadtree in site/src/lib/dither/mark.ts.
	function mark(cx, cy) {
		const node = document.querySelector('.mark');
		if (!node) return;
		const p = plate(24, 24);
		function leaf(x, y, s) {
			const dx = Math.abs(x+s/2-cx), dy = Math.abs(y+s/2-cy);
			const inside = Math.hypot(dx+s/2, dy+s/2) <= 9.68;
			const outside = Math.hypot(Math.max(0, dx-s/2), Math.max(0, dy-s/2)) >= 9.68;
			if (!inside && !outside && s >= 4) {
				for (const i of [0, s/2]) for (const j of [0, s/2]) leaf(x+i, y+j, s/2);
			} else {
				const a = Math.round(x+.6), b = Math.round(y+.6);
				p.rect(a, b, Math.round(x+s)-a, Math.round(y+s)-b, inside ? 16 : outside ? 2 : 8);
			}
		}
		leaf(.7, .7, 22.6);
		const ctx = node.getContext('2d');
		ctx.clearRect(0, 0, 24, 24);
		ctx.drawImage(p.print(getComputedStyle(node).color, 'transparent'), 0, 0);
	}
	if (matchMedia('(hover:hover) and (prefers-reduced-motion:no-preference)').matches) {
		let x, y;
		addEventListener('pointermove', e => {
			const q = n => Math.round((.2+.6*n)*12)*22/12+1;
			const a = q(e.clientX/innerWidth), b = q(e.clientY/innerHeight);
			if (a !== x || b !== y) mark(x = a, y = b);
		});
	}
	function paint() {
		mark(8.92, 9.14);
		const style = getComputedStyle(document.documentElement);
		const ink = style.getPropertyValue('--color-ink').trim(), paper = style.getPropertyValue('--color-paper').trim();
		for (const node of document.querySelectorAll('canvas[data-art]')) {
			const name = node.dataset.art, wide = node.width === 240;
			const key = `${name}:${wide}:${ink}`;
			if (!cache.has(key)) {
				const seed = [...name].reduce((v, c) => v + c.charCodeAt(0), 0);
				cache.set(key, (wide ? landscape(name, seed) : emblem(name)).print(ink, paper));
			}
			node.getContext('2d').drawImage(cache.get(key), 0, 0);
		}
	}
	// Small, deterministic landscape plates. Publisher logos are composited separately.
	const presets = {
		Summit: ['#4665ba','#bcf3ff','#e7ffff','#7899d4','#3653a1','#172d65'],
		Mesa: ['#e4585b','#ffbb68','#fff5bc','#e47548','#ad4148','#542546'],
		Pines: ['#3e9c99','#f6ecad','#fffad9','#81ba8f','#286c64','#123b44'],
		Moonrise: ['#171b53','#7464be','#fff3d4','#9782d1','#44408d','#171b53'],
		Orchard: ['#eb91b0','#ffdebe','#fff2cf','#e79599','#bd587a','#67254e'],
		Aurora: ['#09264d','#54d5b6','#baffde','#41819a','#144761','#091d36'],
		Seabreeze: ['#2585cf','#a8effa','#fff9dd','#45c9d1','#1177a4','#143970'],
		Dunes: ['#e17b4d','#ffe6a5','#ffffd9','#efb656','#c97843','#723341'],
		Embers: ['#211431','#ee603c','#ffdb7d','#c13435','#691f35','#2a142e'],
		Cobalt: ['#1838d0','#9db4fd','#f8f8f5','#6688fb','#2747d4','#0d1f77'],
	};
	function backdrop(name) {
		if (cache.has(name)) return cache.get(name);
		const c = document.createElement('canvas');
		c.width = 192; c.height = 96;
		const ctx = c.getContext('2d');
		const [top, horizon, light, far, mid, near] = presets[name];
		let seed = 19 + Object.keys(presets).indexOf(name);
		const rand = n => Math.floor(((seed = seed * 16807 % 2147483647) / 2147483647) * n);
		function box(x, y, w, h, color) {
			ctx.fillStyle = color;
			ctx.fillRect(Math.floor(x), Math.floor(y), w, h);
		}
		function orb(x, y, r, color) {
			for (let i = -r; i <= r; i++) {
				const dx = Math.floor(Math.sqrt(r*r-i*i));
				box(x-dx, y+i, dx*2+1, 1, color);
			}
		}
		function pine(x, y, h, color) {
			box(x-1, y-h, 2, h, color);
			for (let i = 0; i < h-4; i++) {
				const w = Math.floor(i*.2 + i%6*.55);
				box(x-w, y-h+i, 2*w+1, 1, color);
			}
		}
		const sky = ctx.createLinearGradient(0,0,0,68);
		sky.addColorStop(0,top); sky.addColorStop(1,horizon);
		box(0,0,192,96,sky);
		const night = ['Moonrise','Aurora','Embers'].includes(name);
		if (night) {
			for (let i=0; i<80; i++) box(rand(192),rand(55),1,1,light);
		} else {
			for (let i=0; i<11; i++) {
				const x = rand(180), y = rand(40)+4;
				box(x,y,rand(28)+8,2,light);
				box(x+5,y-2,rand(10)+3,2,light);
			}
		}
		if (name === 'Aurora') {
			for (let x=0; x<192; x++) {
				const y = Math.floor(25 + 12*Math.sin(x/19) + 4*Math.cos(x/8));
				const stripe = ctx.createLinearGradient(0,y-22,0,y);
				stripe.addColorStop(0,'#7dfcca00'); stripe.addColorStop(1,rand(3) ? '#45efb79c' : '#76fce2b8');
				box(x,y-22,1,22,stripe);
			}
		} else {
			orb(147, name === 'Mesa' ? 42 : 24, ['Moonrise','Mesa','Dunes'].includes(name) ? 18 : 9, light);
		}
		for (const [layer, color] of [far,mid,near].entries()) {
			const phase = rand(20), floor = 52+layer*17;
			for (let x=0; x<192; x++) {
				let y = floor + 7*Math.cos(x/18+phase) + 4*Math.cos(x/8+phase);
				if (['Summit','Cobalt','Embers'].includes(name)) {
					y = floor + 5 - Math.abs(32-(x+phase*3)%64)*1.1 + rand(3);
					if (name === 'Summit' && y < floor-20) box(x,y,1,11-rand(5),light);
					else box(x,y,1,11,color);
					y += 7;
				}
				if (name === 'Mesa') y = floor - (Math.sin(x/12+phase)>.42 ? 21 : 0) - rand(2);
				if (name === 'Dunes') y = floor + 12*Math.cos(x/27+phase);
				box(x,y,1,96,color);
				if (['Pines','Aurora','Moonrise'].includes(name) && !rand(6)) pine(x,y,7+layer*6+rand(9),color);
			}
		}
		if (['Seabreeze','Moonrise','Embers'].includes(name)) {
			box(0,65,192,31,name === 'Embers' ? horizon : mid);
			for (let i=0;i<130;i++) {
				const x=rand(192);
				box(x,65+rand(31),rand(13)+1,1,Math.abs(x-142)<16 ? light : rand(2) ? near : far);
			}
		}
		if (name === 'Orchard') {
			for (const x of [12,45,156,183]) {
				box(x,26,5,70,near);
				for (let i=0;i<12;i++) orb(x+rand(35)-15,rand(30)+7,rand(12)+5,[near,mid,far][Math.floor(i/4)]);
			}
			for (let i=0;i<60;i++) box(rand(192),rand(85),2,1,light);
		}
		if (name === 'Seabreeze') {
			box(34,56,3,17,near); box(24,72,22,3,near); box(28,75,14,2,near);
			for (let i=0;i<14;i++) box(33-i/2,56+i,1+Math.floor(i/2),1,light);
		}
		if (name === 'Cobalt') {
			for (let x=0;x<192;x++) {
				const h = rand(32);
				box(x*3,96-h,5,h,near);
				for (let i=0;i<h-3;i+=4) if (rand(2)) box(x*3+1,98-h+i,1,2,light);
			}
		}
		cache.set(name,c.toDataURL());
		return cache.get(name);
	}
	function editorDither() {
		if (cache.has('editor')) return cache.get('editor');
		const w = 720, h = 480;
		const p = plate(w,h);
		for (let y=0; y<h; y++) for (let x=0; x<w; x++) {
			const u = x/w, v = y/h;
			const wave = Math.sin(9*u + 6*v + Math.sin(8*v));
			const corner = Math.max(0, 1 - Math.min(u+v, 2-u-v)*1.45);
			p.cells[y*w+x] = Math.round(2 + 10*corner + 2*wave);
		}
		const pattern = p.print('#1838d0','transparent').toDataURL();
		cache.set('editor',pattern);
		return pattern;
	}
	return { paint, backdrop, editorDither, presets:Object.keys(presets) };
})();
