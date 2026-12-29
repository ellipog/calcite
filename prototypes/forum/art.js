// Draw at a low resolution, then let the browser scale each pixel as a square.
const ink = '#1838d0', paper = '#f8f8f5';
const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

export function landscape() {
	const canvas = document.querySelector('#landscape');
	if (!canvas) return;
	const c = canvas.getContext('2d');
	let seed = 35;
	const roll = n => (seed = seed * 16807 % 2147483647) % n;
	function box(x, y, w, h, shade = 16) {
		c.fillStyle = paper;
		c.fillRect(x, y, w, h);
		c.fillStyle = ink;
		if (shade === 16) c.fillRect(x, y, w, h);
		else if (shade) {
			for (let i = x; i < x + w; i++)
				for (let j = y; j < y + h; j++)
					if (bayer[(i & 3) + (j & 3) * 4] < shade) c.fillRect(i, j, 1, 1);
		}
	}
	// Sky, ridges and the forests behind the bridge.
	for (let i = 0; i < 15; i++) {
		const x = 20 + roll(380), y = 9 + roll(54);
		box(x, y, 12 + roll(21), 2, 3);
		box(x + 6, y - 3, 4 + roll(10), 3, 3);
	}
	for (const [x,y] of [[112,32],[129,26],[153,41],[337,29],[317,22]]) {
		box(x,y,3,1); box(x+3,y+1,2,1); box(x+5,y,3,1);
	}
	for (let i = 0; i < 2; i++) {
		for (let x = 0; x < 400; x += 4) {
			const top = Math.floor((Math.sin(x / 29) + Math.sin(x / 13 + i) + Math.cos(x / 61)) * 2) * 4 + 75 + 22 * i;
			box(x, top, 4, 135 - top, 2 + i * 2);
		}
	}
	function tree(x, y, n, shade) {
		box(x - 1, y - 7 * n, 3, 7 * n, shade);
		for (let i = 0; i < n; i++) {
			const top = y - (n - i) * 7 - 4;
			for (let k = 0; k < 4; k++) {
				const w = i + k + 1;
				box(x - w, top + k * 2, w, 2, shade - 4);
				box(x, top + k * 2, w + 1, 2, shade);
			}
		}
	}
	for (let x = 0; x < 400; x += 8 + roll(6)) tree(x, 112 + roll(21), 2 + roll(3), 7);
	function rock(x, y, w) {
		box(x,y,w,135-y,12);
		for (let i = 0; i < w; i += 5) {
			box(x+i,y+2,5,135-y,9+roll(8));
			for (let j = y+4; j < 135; j += 6) {
				if (roll(3) === 1) box(x+i,j,5,6,6+roll(10));
			}
			box(x+i,y,5,3+roll(5));
			if (roll(3)) box(x+i+2,y-2,1,2);
		}
	}
	function flag(x,y) {
		box(x, y, 1, 13); box(x+1,y,10,6); box(x+11,y+2,7,6,10);
		box(x+3,y+1,3,3,0);
	}
	function tower(x, y, w, bottom, roof) {
		box(x,y,w,bottom-y);
		box(x+1,y+2,w-7,bottom-y-2,1);
		box(x+w-6,y+2,5,bottom-y-2,10);
		for (let j = y+6; j < bottom-5; j += 11) {
			for (let i = x+4; i < x+w-7; i+=6) box(i,j,2,5);
			box(x+w-4,j,2,5);
			box(x+1,j+6,w-7,1,6);
		}
		box(x-2,y-3,w+4,6);
		box(x-1,y-2,w-5,3,3);
		if (roof) {
			for (let r=0; r<roof; r++) {
				const inset = Math.floor((w+4) * r / roof / 2);
				box(x-3+inset,y-4-r*2,w+6-2*inset,2);
				box(x-2+inset,y-4-r*2,Math.floor(w/2)+2-inset,1,7);
			}
			flag(x+Math.floor(w/2),y-14-roof*2);
		} else {
			for(let i=x-2;i<x+w+2;i+=6) box(i,y-7,4,5);
		}
	}
	// Far bank, narrow footbridge and the waterfall below the keep.
	rock(0,122,45);rock(45,113,35);rock(80,104,40);rock(120,110,15);
	for (let x=132;x<205;x++) {
		const y=104+Math.round(7*Math.sin((x-132)/73*Math.PI));
		box(x,y,1,4);box(x,y-8,1,1);
		if(x%6===0)box(x,y-8,1,9);
	}
	rock(198,100,20); rock(218,90,85); rock(303,97,25); rock(328,106,30); rock(358,116,45);
	for (let x=243;x<258;x+=3) {
		box(x,90,3,45,roll(3)*2);
		box(x,93+roll(26),1,6+roll(10),12);
	}
	tree(47,113,4,14);tree(70,113,6,16);tree(116,104,3,16);
	tower(85,79,18,104,0);flag(93,60);
	tower(250,43,26,80,11);tower(225,56,18,80,0);tower(284,48,18,82,7);
	box(214,61,94,29);box(216,63,90,25,3);
	for(let x=214;x<306;x+=7) box(x,57,4,5);
	for(let x=217;x<306;x+=8) box(x,68,3,8);
	tower(211,68,19,96,0);tower(289,66,19,95,0);
	tower(238,64,25,90,0);
	box(243,77,15,13);box(245,74,11,3);box(248,72,5,2);
	box(246,79,8,11,7);box(248,76,4,4,7);
	tree(201,100,3,16);tree(313,97,4,15);tree(331,106,6,16);tree(349,106,4,15);tree(370,116,5,16);
	for (let x=0;x<400;x++) for(let y=0;y<135;y++) {
		const fade = Math.min(x/6,(399-x)/3);
		if (bayer[(x & 3) + (y & 3) * 4] >= fade) c.clearRect(x,y,1,1);
	}
}

export function emblem(key) {
	const shapes = {
		home: '<path d="M5 23h6v-5H7v-8h6v4h6V6h6v8h6v-4h6v8h-4v5h6v6H5zM6 31h32v5H6z"/><path fill="#f8f8f5" d="M20 19h4v5h-4z"/>',
		teleport: '<path d="M9 7h21v4h4v4h-4v4H9v-4H5v-4h4zm5 18h21v4h4v4h-4v4H14v-4h-4v-4h4z"/><path fill="#f8f8f5" d="M11 11h17v4H11zm5 18h17v4H16z"/>',
		pin: '<path d="M5 19h4v-4h4v-4h4V7h10v4h4v4h4v4h4v5h-5v12H10V24H5z"/><path fill="#f8f8f5" d="M19 25h6v11h-6z"/>',
	};
	return shapes[key] ? `<svg viewBox="0 0 44 44" width="54" height="54" fill="currentColor" shape-rendering="crispEdges" aria-hidden="true">${shapes[key]}</svg>` : icon(key, 33);
}

export function avatar(user) {
	const variations = {
		gustav: ['#1838d0', '#cfddfb', '#f4ce99', '#5b3827', 0],
		ada: ['#6e3c93', '#e6d8fb', '#f4c393', '#873e25', 1],
		eik: ['#00676b', '#b7e8d9', '#d19a77', '#24223a', 0],
		liv: ['#753336', '#ffe1cf', '#ffd2a2', '#b86630', 1],
		sander: ['#12465b', '#c3e7ef', '#ab704f', '#35282d', 0],
		mia: ['#85512a', '#ffe4aa', '#ffceb1', '#403057', 1],
	};
	const [shirt, bg, skin, hair, long] = variations[user];
	return `<svg class="avatar" viewBox="0 0 16 16" aria-hidden="true" shape-rendering="crispEdges">
		<path fill="${bg}" d="M0 0h16v16H0z"/><path fill="${shirt}" d="M3 13h10v1h2v2H1v-2h2z"/>
		<path fill="${hair}" d="M4 2h8v1h2v${long ? 11 : 6}H2V4h2z"/>
		<path fill="${skin}" d="M4 5h8v7h-2v2H6v-2H4z"/>
		<path fill="${hair}" d="${long ? 'M4 4h8v4h-1V7H9V6H7v1H4z' : 'M4 4h8v3H9V6H8v1H5V6H4z'}"/>
		<path fill="#23213b" d="M5 8h2v2H5zM10 8h2v2h-2z"/><path fill="#9e5143" d="M7 11h3v1H7z"/>
		</svg>`;
}

const paths = {
	sliders: 'M3 6h6m4 0h8M3 17h10m4 0h4M9 3v6h4V3zm4 11v6h4v-6z',
	reply:'M10 5 3 12l7 7M3 12h11q6 0 6 6v2',
	plus: 'M12 5v14M5 12h14', close: 'M5 5l14 14M5 19 19 5', back: 'M20 12H4m7-7-7 7 7 7',
	search: 'M16 16l5 5M18 10.5A7.5 7.5 0 1 1 3 10.5 7.5 7.5 0 1 1 18 10.5Z',
	chat: 'M3 4h18v13H10l-5 4v-4H3z', down: 'm5 9 7 7 7-7', right: 'm9 5 7 7-7 7',
	check: 'm4 12 5 5L20 6', solved: 'M3 3h18v18H3zM7 12l3 3 7-7',
	bell: 'M4 17h16l-2-3V9a6 6 0 0 0-12 0v5zM10 20h4M12 2v1',
	all: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
	plugins: 'M3 9h6V5a3 3 0 0 1 6 0v4h6v5h-2a3 3 0 0 0 0 6h2v1H3z',
	book: 'M12 6v15m0-15C10 4 6 3 2 4v14c4-1 8 0 10 2 2-2 6-3 10-2V4c-4-1-8 0-10 2Z',
	server: 'M3 3h18v7H3zM3 14h18v7H3zM6 6.5h2M6 17.5h2',
	release: 'M3 3h10l9 9-10 10-9-9ZM7 7h2v2H7z', code: 'm7 6-6 6 6 6m10-12 6 6-6 6M14 3l-4 18',
	home: 'M2 11 12 2l10 9M5 9v12h5v-7h4v7h5V9',
	teleport: 'M3 7h17l-5-5M21 17H4l5 5', pin: 'M12 22S4 15 4 10a8 8 0 1 1 16 0c0 5-8 12-8 12ZM9 10a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
	flag: 'M5 22V3c7-4 7 4 15 0v11c-8 4-8-4-15 0', up: 'M12 21V4m-7 7 7-7 7 7',
	link: 'M10 8l3-3a4.25 4.25 0 0 1 6 6l-3 3M8 10l-3 3a4.25 4.25 0 0 0 6 6l3-3M8 16l8-8',
	follow: 'M5 3h14v18l-7-5-7 5z', user: 'M7 8a5 5 0 1 1 10 0A5 5 0 0 1 7 8ZM3 21a9 6 0 0 1 18 0',
};
export function icon(key, size = 18) {
	if (key === 'discord') return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path fill-rule="evenodd" d="M20.32 4.37a19.8 19.8 0 0 0-4.89-1.52l-.69 1.29a18.5 18.5 0 0 0-5.48 0l-.7-1.29a19.7 19.7 0 0 0-4.89 1.52C.53 9.05-.32 13.58.1 18.11a19.8 19.8 0 0 0 6.08 3.03l1.23-2.02a12 12 0 0 1-1.96-1l.45-.36a14.4 14.4 0 0 0 12.2 0l.45.36a12 12 0 0 1-1.96 1l1.23 2.02a19.8 19.8 0 0 0 6.08-3.03c.5-5.18-.84-9.68-3.58-13.74ZM8 15.33a2.16 2.42 0 1 0 0-4.84 2.16 2.42 0 1 0 0 4.84Zm8 0a2.16 2.42 0 1 0 0-4.84 2.16 2.42 0 1 0 0 4.84Z"/></svg>`;
	return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="${paths[key]}"/></svg>`;
}
