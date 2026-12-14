// A slide on a stage: laid out at one size and scaled to where it's shown, so it
// looks the same on the screen, in your notes and in the preview.
import { readFile } from 'fs/promises';
import { sanitizeHTMLToDom } from 'obsidian';
import { DITHER_SIZE, dithered, imageFile, wantsDither } from '../core/dither';
import { isImageBlock, keepsLayout, layoutOf, widthOf } from '../core/layout';
import { contentEnd, fit, fitOf, fitsOf, type Fit, type Fits, type Slide } from '../core/talk';
import { scopedCss, type TemplateRules } from '../core/templates';

const STAGE = { width: 1920, height: 1080 };

export function createStage(parent: HTMLElement): HTMLElement {
	const stage = parent.createDiv({ cls: 'take-the-floor-stage markdown-rendered' });
	stage.setCssProps({ '--take-the-floor-width': `${STAGE.width}px`, '--take-the-floor-height': `${STAGE.height}px` });
	return stage;
}

/**
 * A slide on a stage, null for none, with its images dithered, unless the stage
 * shows it already, so a message or a measurement doesn't build the slide again
 * in front of the room. The promise is the dithering, as `ditherImages` says.
 */
export function putOnStage(stage: HTMLElement, html: string | null, waitForSize = true): Promise<void> {
	if (shown.get(stage) === html) return Promise.resolve();
	showOnStage(stage, html);
	return ditherImages(stage, waitForSize);
}

/** What each stage shows. */
const shown = new WeakMap<HTMLElement, string | null>();

function showOnStage(stage: HTMLElement, html: string | null): void {
	for (const observer of waiting.get(stage) ?? []) observer.disconnect();
	waiting.delete(stage);
	stage.empty();
	arranging.delete(stage);
	shown.set(stage, html);
	if (html === null) return;
	stage.append(sanitizeHTMLToDom(html));
	arranging.set(stage, arrange(stage));
}

/** A slide's image laid out, until its shape is known. Measuring and dithering wait for it. */
const arranging = new WeakMap<HTMLElement, Promise<void>>();

/**
 * Lays out a slide with one image, as `layoutOf` says: beside its text in two
 * columns, or on its own, filling the room under its title. At once, so the
 * slide is never drawn with its text under the image first. The image's shape
 * decides its width (`styles.css`), and is only known once it's loaded. An
 * image too wide to stand beside the text goes back above or below it, as in
 * the note.
 */
function arrange(stage: HTMLElement): Promise<void> {
	const slide = stage.querySelector<HTMLElement>('.slide');
	if (slide === null) return Promise.resolve();
	const blocks = Array.from(slide.children).filter((child): child is HTMLElement => child.instanceOf(HTMLElement));
	const layout = layoutOf(
		blocks.map((block) => ({ tag: block.tagName.toLowerCase(), image: isImage(block), foot: block.hasClass('slide-foot') })),
		slide.hasClass('references'),
	);
	const imageBlock = layout && blocks[layout.image];
	const image = imageBlock?.querySelector('img');
	if (!layout || !imageBlock || !image) return Promise.resolve();
	const text = layout.kind === 'beside' ? layout.text.flatMap((i) => blocks[i] ?? []) : [];
	const inOrder = blocks.filter((block) => block === imageBlock || text.includes(block));

	const box = createDiv({ cls: layout.kind === 'beside' ? 'slide-split' : 'slide-alone' });
	inOrder[0]?.before(box);
	const imageColumn = box.createDiv({ cls: 'slide-image' });
	imageColumn.append(imageBlock);
	// Leaves room for the caption under the image (`styles.css`).
	imageColumn.toggleClass('slide-captioned', imageBlock.querySelector('figcaption') !== null);
	if (layout.kind === 'beside') {
		const textColumn = createDiv({ cls: 'slide-text' });
		textColumn.append(...text);
		if (inOrder[0] === imageBlock) box.append(textColumn);
		else box.prepend(textColumn);
	}
	const most = widthOf(image.getAttribute('width'));
	if (most !== null) box.setCssProps({ '--take-the-floor-image-most': `${most}px` });

	const shaped = () => {
		if (!box.isConnected || image.naturalWidth === 0) return;
		const ratio = image.naturalWidth / image.naturalHeight;
		if (keepsLayout(layout, ratio)) box.setCssProps({ '--take-the-floor-image-ratio': String(ratio) });
		else box.replaceWith(...inOrder);
	};
	// An image already loaded has its size now, so it's laid out before the slide is drawn.
	if (image.complete) {
		shaped();
		return Promise.resolve();
	}
	return loaded(image).then(shaped);
}

/**
 * Once an image has loaded, or failed to, so its size is known. Not decode(),
 * which waits for as long as its window is out of sight.
 */
function loaded(image: HTMLImageElement): Promise<void> {
	if (image.complete) return Promise.resolve();
	return new Promise((resolve) => {
		image.addEventListener('load', () => resolve(), { once: true });
		image.addEventListener('error', () => resolve(), { once: true });
	});
}

/** Whether a block counts as an image, as `isImageBlock` says. */
function isImage(block: HTMLElement): boolean {
	const children = Array.from(block.childNodes).filter((node) => !(node.nodeType === Node.TEXT_NODE && (node.textContent ?? '').trim() === ''));
	return isImageBlock(
		block.tagName.toLowerCase(),
		children.map((node) => node.nodeName),
		block.querySelector('img') !== null,
	);
}

/** Each photo dithered once, by its address and size, for every stage in every window. */
const ditheredPhotos = new Map<string, Promise<string | null>>();
/** What waits for a stage's photos to get a size, until the stage shows something else. */
const waiting = new WeakMap<HTMLElement, ResizeObserver[]>();

/**
 * Dither the images on a stage that the slide style asks for, through
 * `--take-the-floor-dither: on`. Each keeps the size it was shown at, drawn
 * with sharp pixels, and is out of sight until then, so the room never sees it
 * in colour first. An image from the web, or one that can't be read, stays as
 * it is. `waitForSize` is false for a page being printed, which never gets
 * another layout.
 */
async function ditherImages(stage: HTMLElement, waitForSize = true): Promise<void> {
	const images = Array.from(stage.querySelectorAll('img')).filter((image) =>
		wantsDither(image.win.getComputedStyle(image).getPropertyValue('--take-the-floor-dither'), image.alt),
	);
	// Before the first wait, so before the slide is drawn.
	for (const image of images) image.addClass('take-the-floor-dithering');
	// Its size depends on where it ends up.
	await arranging.get(stage);
	await Promise.all(
		images.map(async (image) => {
			try {
				await ditherImage(stage, image, waitForSize);
			} finally {
				image.removeClass('take-the-floor-dithering');
			}
		}),
	);
}

async function ditherImage(stage: HTMLElement, image: HTMLImageElement, waitForSize: boolean): Promise<void> {
	await loaded(image);
	if (!image.isConnected || image.naturalWidth === 0) return;
	if (!hasSize(image)) {
		// A page being printed has its layout already, so one without a size is never shown.
		if (!waitForSize) return;
		await laidOut(stage, image);
	}
	// Measured once: its tab may go back out of sight while it's dithered.
	const { offsetWidth: width, offsetHeight: height } = image;
	// No larger than it's shown, so a pixel of the pattern is never smaller than one of the slide.
	const size = Math.min(DITHER_SIZE, Math.round(Math.max(width, height)));
	const key = `${size} ${image.currentSrc || image.src}`;
	let photo = ditheredPhotos.get(key);
	if (!photo) {
		photo = ditherPhoto(image.currentSrc || image.src, size);
		ditheredPhotos.set(key, photo);
	}
	const url = await photo;
	if (url === null || !image.isConnected) return;
	image.setCssStyles({ width: `${width}px`, height: `${height}px` });
	image.src = url;
	image.addClass('take-the-floor-dithered');
}

const hasSize = (image: HTMLElement) => image.offsetWidth > 0 && image.offsetHeight > 0;

/** Once the image has a size. In a tab in the background it has none until the tab is shown. */
function laidOut(stage: HTMLElement, image: HTMLImageElement): Promise<void> {
	if (hasSize(image)) return Promise.resolve();
	// From the image's own window, which is the one that lays it out.
	const { ResizeObserver } = image.win as Window & { ResizeObserver: typeof window.ResizeObserver };
	return new Promise((resolve) => {
		const observer = new ResizeObserver(() => {
			if (!hasSize(image)) return;
			observer.disconnect();
			resolve();
		});
		observer.observe(image);
		waiting.set(stage, [...(waiting.get(stage) ?? []), observer]);
	});
}

/**
 * An image dithered, as a PNG address, or null when it isn't a file here or
 * can't be read. Its file is read and decoded again, because Obsidian serves
 * the vault's files from another origin than its windows, and a canvas that
 * draws the image on the slide may not read it back.
 */
async function ditherPhoto(source: string, size: number): Promise<string | null> {
	try {
		const file = imageFile(source);
		if (file === null) return null;
		const bitmap = await createImageBitmap(new Blob([await readFile(file)]));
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
	} catch (error) {
		// Also a photo too large to draw, so it never stops an export.
		console.warn('Take the Floor: this image stays as it is, because its pixels can’t be read.', source, error);
		return null;
	}
}

/** Scale a stage to fill what's around it. */
export function fitStage(stage: HTMLElement, around: HTMLElement): void {
	const { scale, left, top } = fit({ width: around.clientWidth, height: around.clientHeight }, STAGE);
	stage.setCssProps({ '--take-the-floor-scale': String(scale), '--take-the-floor-left': `${left}px`, '--take-the-floor-top': `${top}px` });
}

/**
 * How what's on a stage fits on its slide, once its images have their size.
 * Measured from where the slide's last box ends, and not its `scrollHeight`,
 * which counts the bottom padding and the last box's margin too, so a slide
 * whose text only reaches into the margin would count as cut off.
 */
export async function stageFit(stage: HTMLElement): Promise<Fit> {
	await arranging.get(stage);
	await Promise.all(Array.from(stage.querySelectorAll('img')).map(loaded));
	const slide = stage.querySelector<HTMLElement>('.slide');
	if (slide === null) return 'fits';
	await fontsLoaded(slide);
	// Offsets are before the stage's scale. A box's is from the slide unless the slide isn't positioned.
	const top = (box: HTMLElement) => (box.offsetParent === slide ? box.offsetTop : box.offsetTop - slide.offsetTop);
	// The box around a laid out image keeps its height, and what's in it can run past that.
	const inside = (box: HTMLElement) =>
		box.hasClass('slide-split') || box.hasClass('slide-alone')
			? Math.max(0, ...Array.from(box.querySelectorAll<HTMLElement>(':scope > * > *')).map((child) => top(box) + child.offsetTop + child.offsetHeight))
			: null;
	const boxes = Array.from(slide.children).flatMap((box) => (box.instanceOf(HTMLElement) ? [{ end: top(box) + box.offsetHeight, inside: inside(box) }] : []));
	const height = slide.clientHeight;
	const padding = parseFloat(slide.win.getComputedStyle(slide).paddingBottom) || 0;
	return fitOf(contentEnd(boxes), height - padding, height);
}

/**
 * Once the fonts a slide uses have loaded, so it's measured in them: a
 * template's own font only starts loading when text uses it, which is why the
 * slide is laid out first. At most a few seconds, so a font that never comes
 * can't hold up a talk.
 */
export async function fontsLoaded(el: HTMLElement): Promise<void> {
	el.getBoundingClientRect();
	const doc = el.doc;
	// A font that didn't come a moment ago won't now: a PDF of forty slides doesn't wait forty times.
	if (Date.now() - (gaveUpOn.get(doc) ?? 0) < FONT_GIVE_UP) return;
	const loaded = await Promise.race([doc.fonts.ready.then(() => true), new Promise<false>((resolve) => window.setTimeout(() => resolve(false), FONT_WAIT))]);
	if (!loaded) gaveUpOn.set(doc, Date.now());
}

const FONT_WAIT = 3000;
/** How long a window's fonts aren't waited for again, after they took too long. */
const FONT_GIVE_UP = 60000;
const gaveUpOn = new WeakMap<Document, number>();

/**
 * Once each address has loaded, or failed to, so a picture a template puts in
 * a slide's background is in the PDF. At most a few seconds, like the fonts.
 */
export async function picturesLoaded(urls: string[]): Promise<void> {
	const each = urls.map(
		(url) =>
			new Promise<void>((resolve) => {
				const picture = new Image();
				picture.addEventListener('load', () => resolve(), { once: true });
				picture.addEventListener('error', () => resolve(), { once: true });
				picture.src = url;
			}),
	);
	await Promise.race([Promise.all(each), new Promise((resolve) => window.setTimeout(resolve, FONT_WAIT))]);
}

/** How each slide fits, measured out of sight in `parent`'s window. */
export async function slidesFit(parent: HTMLElement, slides: Slide[]): Promise<Fits> {
	const stage = createStage(parent);
	stage.addClass('take-the-floor-measure');
	const each: Fit[] = [];
	for (const slide of slides) {
		showOnStage(stage, slide.html);
		each.push(await stageFit(stage));
	}
	stage.remove();
	return fitsOf(each);
}

let scopes = 0;

/**
 * A template's rules on the slides inside `els`, until the function this returns
 * takes them off. `els` hold slides and nothing else, so a caption beside a
 * slide keeps Obsidian's look. Through a stylesheet their window adopts, which
 * only that window can make, since a plugin may not add a `<style>` element.
 * Each call has a class of its own, so a talk and a preview with different
 * templates can share a window.
 */
export function applyTemplate(els: HTMLElement | HTMLElement[], template: TemplateRules | null): () => void {
	const all = Array.isArray(els) ? els : [els];
	const first = all[0];
	if (template === null || first === undefined) return () => undefined;
	const scope = `take-the-floor-template-${++scopes}`;
	const doc = first.doc;
	const sheet = new (first.win as Window & { CSSStyleSheet: typeof CSSStyleSheet }).CSSStyleSheet();
	sheet.replaceSync(scopedCss(template.rules, `.${scope}`));
	for (const el of all) el.addClass(scope);
	doc.adoptedStyleSheets = [...doc.adoptedStyleSheets, sheet];
	return () => {
		for (const el of all) el.removeClass(scope);
		doc.adoptedStyleSheets = doc.adoptedStyleSheets.filter((each) => each !== sheet);
	};
}

/**
 * A stage in a frame, inside a box of its own that a template's rules can be
 * put on, with nothing else in it. It takes no room: the stage still lies on
 * the frame.
 */
export function createFramedStage(frame: HTMLElement): { scope: HTMLElement; stage: HTMLElement } {
	const scope = frame.createDiv({ cls: 'take-the-floor-scope' });
	return { scope, stage: createStage(scope) };
}
