// A photo in the look of small-press, the author's site: grey, at most 800
// pixels wide or high, in six shades with an ordered (Bayer 8×8) pattern. The
// same steps and numbers as its `dither` package, so a picture looks the same
// on a slide as in a post. ui/stage.ts draws the result with sharp pixels.

/** The longest side a dithered photo keeps, as on the site. */
export const DITHER_SIZE = 800;

/** The six greys. */
export const GREYS = [25, 75, 125, 175, 225, 250] as const;

/** How far the pattern pushes a pixel up, at most. */
const THRESHOLD = 96;

/** The word in an image's description that keeps it as it is: `![[photo.png|nodither]]`. */
const OPT_OUT = /nodither/i;

/**
 * Whether an image is dithered: when the slide style turns it on, with
 * `--take-the-floor-dither: on`, and its description doesn't opt out.
 */
export function wantsDither(property: string, description: string): boolean {
	return property.trim() === 'on' && !OPT_OUT.test(description);
}

/**
 * The file on disk behind an image's address, or null for one from anywhere
 * else. Obsidian shows a vault's image as `app://…/path/to/photo.jpg?mtime`;
 * on Windows the path starts with its drive, `app://…/C:/…`. An image from the
 * web is never fetched to be dithered: it stays as it is.
 */
export function imageFile(address: string): string | null {
	let url: URL;
	try {
		url = new URL(address);
	} catch {
		return null;
	}
	if (url.protocol !== 'app:') return null;
	const path = decodeURIComponent(url.pathname);
	return /^\/[A-Za-z]:\//.test(path) ? path.slice(1) : path;
}

/** The size a photo of `width` by `height` shrinks to, to fit in `size` by `size`, rounded as the site does. */
export function fitted(width: number, height: number, size: number): { width: number; height: number } {
	if (width <= size && height <= size) return { width, height };
	const [w, h] = width >= height ? [size, Math.floor((height * size + Math.floor(width / 2)) / width)] : [Math.floor((width * size + Math.floor(height / 2)) / height), size];
	return { width: Math.max(w, 1), height: Math.max(h, 1) };
}

/** The 8×8 ordered dithering matrix, 0 to 63, built up from 2×2 as the site does. */
export const BAYER: number[][] = (() => {
	let m = [[0]];
	while (m.length < 8) {
		const n = m.length;
		const base = m;
		m = Array.from({ length: 2 * n }, (_, y) => Array.from({ length: 2 * n }, (_, x) => 4 * (base[y % n]?.[x % n] ?? 0) + ([[0, 2], [3, 1]][Math.floor(y / n)]?.[Math.floor(x / n)] ?? 0)));
	}
	return m;
})();

/**
 * A pixel's brightness, as Go's `color.GrayModel` works it out: on 16-bit
 * channels, so it rounds the same. A JPEG on the site uses its own brightness
 * plane, which a browser has already turned into colour, so a JPEG can differ
 * by a shade in a few pixels.
 */
function luma(r: number, g: number, b: number): number {
	return Math.floor((19595 * r * 257 + 38470 * g * 257 + 7471 * b * 257 + (1 << 15)) / 2 ** 24);
}

/** The grey nearest to `v`, the darker of two as near. */
function nearest(v: number): number {
	let best: number = GREYS[0];
	for (const grey of GREYS) if (Math.abs(v - grey) < Math.abs(v - best)) best = grey;
	return best;
}

/**
 * A photo, as RGBA pixels, dithered: shrunk to fit in `size` by `size`, each
 * pixel the average brightness of those it covers, then pushed up by the
 * pattern and put in the nearest of the six greys. One grey per pixel.
 */
export function dithered(rgba: ArrayLike<number>, width: number, height: number, size = DITHER_SIZE): { width: number; height: number; greys: Uint8Array } {
	const out = fitted(width, height, size);
	const greys = new Uint8Array(out.width * out.height);
	for (let y = 0; y < out.height; y++) {
		const y0 = Math.floor((y * height) / out.height);
		const y1 = Math.max(Math.floor(((y + 1) * height) / out.height), y0 + 1);
		for (let x = 0; x < out.width; x++) {
			const x0 = Math.floor((x * width) / out.width);
			const x1 = Math.max(Math.floor(((x + 1) * width) / out.width), x0 + 1);
			let sum = 0;
			for (let sy = y0; sy < y1; sy++) {
				for (let sx = x0; sx < x1; sx++) {
					const i = 4 * (sy * width + sx);
					sum += luma(rgba[i] ?? 0, rgba[i + 1] ?? 0, rgba[i + 2] ?? 0);
				}
			}
			const grey = Math.floor(sum / ((y1 - y0) * (x1 - x0)));
			const push = ((1 + (BAYER[y % 8]?.[x % 8] ?? 0)) * THRESHOLD) / 65;
			greys[y * out.width + x] = nearest(grey + push);
		}
	}
	return { ...out, greys };
}
