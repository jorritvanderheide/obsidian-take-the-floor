// A slide on a stage: laid out at one size and scaled to where it's shown, so it
// looks the same on the screen, in your notes and in the preview.
import { readFile } from 'fs/promises';
import { sanitizeHTMLToDom } from 'obsidian';
import { DITHER_SIZE, dithered, imageFile, wantsDither } from '../core/dither';
import { fit, isTooLong, type Slide } from '../core/talk';

const STAGE = { width: 1920, height: 1080 };

export function createStage(parent: HTMLElement): HTMLElement {
	const stage = parent.createDiv({ cls: 'take-the-floor-stage markdown-rendered' });
	stage.setCssProps({ '--take-the-floor-width': `${STAGE.width}px`, '--take-the-floor-height': `${STAGE.height}px` });
	return stage;
}

export function showOnStage(stage: HTMLElement, html: string | null): void {
	stage.empty();
	if (html !== null) stage.append(sanitizeHTMLToDom(html));
}

/** Each photo dithered once, by its address and size, for every stage in every window. */
const ditheredPhotos = new Map<string, Promise<string | null>>();

/**
 * Dither the images on a stage that the slide style asks for, through
 * `--take-the-floor-dither: on`. Each keeps the size it was shown at, drawn
 * with sharp pixels. An image from the web, or one that can't be read, stays
 * as it is.
 */
export async function ditherImages(stage: HTMLElement): Promise<void> {
	await Promise.all(
		Array.from(stage.querySelectorAll('img')).map(async (image) => {
			const view = image.ownerDocument.defaultView;
			if (!view || !wantsDither(view.getComputedStyle(image).getPropertyValue('--take-the-floor-dither'), image.alt)) return;
			await image.decode().catch(() => undefined);
			if (!image.isConnected || image.naturalWidth === 0) return;
			// No larger than it's shown, so a pixel of the pattern is never smaller than one of the slide.
			const size = Math.max(1, Math.min(DITHER_SIZE, Math.round(Math.max(image.offsetWidth, image.offsetHeight))));
			const key = `${size} ${image.currentSrc || image.src}`;
			let photo = ditheredPhotos.get(key);
			if (!photo) {
				photo = ditherPhoto(image.currentSrc || image.src, size);
				ditheredPhotos.set(key, photo);
			}
			const url = await photo;
			if (url === null || !image.isConnected) return;
			image.setCssStyles({ width: `${image.offsetWidth}px`, height: `${image.offsetHeight}px` });
			image.src = url;
			image.addClass('take-the-floor-dithered');
		}),
	);
}

/**
 * An image dithered, as a PNG address, or null when it isn't a file here or
 * can't be read. Its file is read and decoded again, because Obsidian serves
 * the vault's files from another origin than its windows, and a canvas that
 * draws the image on the slide may not read it back.
 */
async function ditherPhoto(source: string, size: number): Promise<string | null> {
	const file = imageFile(source);
	if (file === null) return null;
	let bitmap: ImageBitmap;
	try {
		bitmap = await createImageBitmap(new Blob([await readFile(file)]));
	} catch (error) {
		console.warn('Take the Floor: this image stays as it is, because its pixels can’t be read.', source, error);
		return null;
	}
	const { width, height } = bitmap;
	const canvas = createEl('canvas');
	canvas.width = width;
	canvas.height = height;
	const context = canvas.getContext('2d');
	if (!context) return null;
	// What's transparent comes out as the white of a slide, not as black.
	context.fillStyle = '#ffffff';
	context.fillRect(0, 0, width, height);
	context.drawImage(bitmap, 0, 0);
	bitmap.close();
	const out = dithered(context.getImageData(0, 0, width, height).data, width, height, size);
	canvas.width = out.width;
	canvas.height = out.height;
	const result = context.createImageData(out.width, out.height);
	out.greys.forEach((grey, i) => result.data.set([grey, grey, grey, 255], 4 * i));
	context.putImageData(result, 0, 0);
	return canvas.toDataURL('image/png');
}

/** Scale a stage to fill what's around it. */
export function fitStage(stage: HTMLElement, around: HTMLElement): void {
	const { scale, left, top } = fit({ width: around.clientWidth, height: around.clientHeight }, STAGE);
	stage.setCssProps({ '--take-the-floor-scale': String(scale), '--take-the-floor-left': `${left}px`, '--take-the-floor-top': `${top}px` });
}

/** Whether what's on a stage doesn't fit, once its images have their size. */
export async function stageTooLong(stage: HTMLElement): Promise<boolean> {
	await Promise.all(Array.from(stage.querySelectorAll('img')).map((image) => image.decode().catch(() => undefined)));
	const slide = stage.querySelector('.slide');
	return slide !== null && isTooLong(slide.scrollHeight, slide.clientHeight);
}

/** The numbers, from 1, of the slides that don't fit, measured out of sight in `parent`'s window. */
export async function slidesTooLong(parent: HTMLElement, slides: Slide[]): Promise<number[]> {
	const stage = createStage(parent);
	stage.addClass('take-the-floor-measure');
	const numbers: number[] = [];
	for (const [index, slide] of slides.entries()) {
		showOnStage(stage, slide.html);
		if (await stageTooLong(stage)) numbers.push(index + 1);
	}
	stage.remove();
	return numbers;
}
