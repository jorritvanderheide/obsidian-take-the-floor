// How a slide is laid out, where that's more than its blocks one under another:
// an image beside its text, or an image on its own.

/** One of a slide's blocks, as `stage.ts` reads it from pandoc's HTML. */
export interface Block {
	/** Its tag, in lower case: `h2`, `p`, `figure`, `div`. */
	tag: string;
	/** A figure, or a paragraph that holds one image and nothing else. */
	image: boolean;
	/** The references at the slide's foot. */
	foot: boolean;
}

/**
 * Whether a block counts as an image: a figure with an image in it, or a
 * paragraph that holds one image and nothing else. `children` are the names of
 * what's in it apart from white space, as the browser gives them: `IMG`,
 * `#text`, `A`. An image in a line of text is part of the text.
 */
export function isImageBlock(tag: string, children: string[], containsImage: boolean): boolean {
	if (tag === 'figure') return containsImage;
	return tag === 'p' && children.length === 1 && children[0] === 'IMG';
}

/**
 * - `beside`: `image` is the block that goes beside the text, and `text` the
 *   blocks of the text, in their order.
 * - `alone`: `image` is the only thing on the slide, apart from its title and
 *   its references, and fills the room they leave.
 */
export type Layout = { kind: 'beside'; image: number; text: number[] } | { kind: 'alone'; image: number };

/**
 * How a slide with one image lays it out: beside the rest when there's
 * something else, apart from its title and its references, and on its own
 * when there isn't. The image stays on the side where it is in the note, so
 * before the text means on the left. Null for anything else, and for the title
 * slide, which opens with a level 1 heading, and the closing slide with every
 * reference.
 */
export function layoutOf(blocks: Block[], closing: boolean): Layout | null {
	if (closing || blocks[0]?.tag === 'h1') return null;
	const start = /^h[1-6]$/.test(blocks[0]?.tag ?? '') ? 1 : 0;
	const body = blocks.flatMap((block, i) => (i >= start && !block.foot ? [i] : []));
	const images = body.filter((i) => blocks[i]?.image);
	const text = body.filter((i) => !blocks[i]?.image);
	const image = images[0];
	if (images.length !== 1 || image === undefined) return null;
	return text.length > 0 ? { kind: 'beside', image, text } : { kind: 'alone', image };
}

/**
 * The widest image, width over height, that still goes beside the text. A
 * wider one, like a panorama or a screenshot of a terminal, would be a thin
 * strip there, so it stays above or below the text, as in the note.
 */
export const WIDEST_BESIDE = 2;

export function staysBeside(ratio: number): boolean {
	return ratio <= WIDEST_BESIDE;
}

/** Whether a slide keeps its layout once its image's shape is known: always on its own, and beside text unless it's too wide. */
export function keepsLayout(layout: Layout, ratio: number): boolean {
	return layout.kind === 'alone' || staysBeside(ratio);
}

/** The most an image may take, from a width written in the note (`![[photo.jpg|500]]`), or null. */
export function widthOf(attribute: string | null): number | null {
	if (attribute === null || !/^\d+$/.test(attribute.trim())) return null;
	const width = Number(attribute);
	return width > 0 ? width : null;
}
