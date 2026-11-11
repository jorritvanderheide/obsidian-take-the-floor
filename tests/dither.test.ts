import { describe, expect, it } from 'vitest';
import { BAYER, dithered, fitted, GREYS, imageFile, wantsDither } from '../src/core/dither';

/** A photo of one colour, as RGBA. */
const flat = (width: number, height: number, [r, g, b]: [number, number, number]) => {
	const pixels = new Uint8Array(width * height * 4);
	for (let i = 0; i < pixels.length; i += 4) pixels.set([r, g, b, 255], i);
	return pixels;
};

describe('wantsDither', () => {
	it('dithers when the slide style turns it on', () => {
		expect(wantsDither('on', 'A bed')).toBe(true);
		expect(wantsDither(' on ', '')).toBe(true);
	});

	it('leaves images alone otherwise', () => {
		expect(wantsDither('', 'A bed')).toBe(false);
		expect(wantsDither('off', 'A bed')).toBe(false);
	});

	it('keeps an image whose description opts out', () => {
		expect(wantsDither('on', 'nodither')).toBe(false);
		expect(wantsDither('on', 'A chart|nodither')).toBe(false);
		expect(wantsDither('on', 'A chart, NoDither')).toBe(false);
	});
});

describe('imageFile', () => {
	it('finds the file behind an image in the vault', () => {
		expect(imageFile('app://f8fe7d43/tmp/vault/kept.png?1794410182616')).toBe('/tmp/vault/kept.png');
		expect(imageFile('app://f8fe7d43/tmp/vault/a%20b/%C3%A9.png?1794410359753')).toBe('/tmp/vault/a b/é.png');
	});

	it('keeps the drive of a Windows path', () => {
		expect(imageFile('app://f8fe7d43/C:/Users/me/vault/photo.jpg?1')).toBe('C:/Users/me/vault/photo.jpg');
	});

	it('never takes an image from the web, or anything else', () => {
		expect(imageFile('https://example.org/photo.jpg')).toBeNull();
		expect(imageFile('data:image/png;base64,AAAA')).toBeNull();
		expect(imageFile('not an address')).toBeNull();
	});
});

describe('fitted', () => {
	it('leaves a small photo its size', () => {
		expect(fitted(640, 480, 800)).toEqual({ width: 640, height: 480 });
	});

	it('shrinks the longer side to the size, rounding as the site does', () => {
		expect(fitted(1000, 500, 800)).toEqual({ width: 800, height: 400 });
		expect(fitted(500, 1000, 800)).toEqual({ width: 400, height: 800 });
		expect(fitted(1001, 333, 800)).toEqual({ width: 800, height: 266 });
	});

	it('keeps at least a pixel', () => {
		expect(fitted(10000, 1, 800)).toEqual({ width: 800, height: 1 });
	});
});

describe('BAYER', () => {
	it('holds 0 to 63 once each, in the standard order', () => {
		expect(BAYER.flat().sort((a, b) => a - b)).toEqual(Array.from({ length: 64 }, (_, i) => i));
		expect(BAYER[0]).toEqual([0, 32, 8, 40, 2, 34, 10, 42]);
		expect(BAYER[1]).toEqual([48, 16, 56, 24, 50, 18, 58, 26]);
	});
});

describe('dithered', () => {
	it('shrinks a large photo and uses only the six greys', () => {
		const photo = new Uint8Array(1000 * 500 * 4);
		for (let y = 0; y < 500; y++) for (let x = 0; x < 1000; x++) photo.set([Math.floor(x / 4), 100, 200, 255], 4 * (y * 1000 + x));
		const out = dithered(photo, 1000, 500);
		expect([out.width, out.height]).toEqual([800, 400]);
		expect(out.greys).toHaveLength(800 * 400);
		expect(new Set(out.greys).size).toBeGreaterThan(1);
		for (const grey of new Set(out.greys)) expect(GREYS).toContain(grey);
	});

	it('turns a flat grey of 100 into a pattern of 125 and 175, as the site does', () => {
		const out = dithered(flat(8, 8, [100, 100, 100]), 8, 8);
		expect(new Set(out.greys)).toEqual(new Set([125, 175]));
	});

	it('keeps black and white at the ends of the scale', () => {
		expect(new Set(dithered(flat(8, 8, [0, 0, 0]), 8, 8).greys)).toEqual(new Set([25, 75]));
		expect(new Set(dithered(flat(8, 8, [255, 255, 255]), 8, 8).greys)).toEqual(new Set([250]));
	});
});
