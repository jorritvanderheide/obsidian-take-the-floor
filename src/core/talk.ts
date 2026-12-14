// A talk: its slides with what you say over each, and how to move through them.

export interface Slide {
	/** The slide as HTML, as `pandoc/slides.lua` in the core made it. */
	html: string;
	/** What you say over it, as Markdown. Empty for a slide without notes. */
	notes: string;
}

/**
 * The slides pandoc made, paired with the notes `slidesOf` kept apart: one set
 * of notes for each slide, and none for the reference list, which pandoc adds at
 * the end. Null when the two don't agree on how many slides there are, because
 * then a note would show over the wrong slide.
 */
export function withNotes(slides: { html: string; closing: boolean }[], notes: string[]): Slide[] | null {
	const written = slides.filter((slide) => !slide.closing);
	if (written.length !== notes.length) return null;
	let next = 0;
	return slides.map(({ html, closing }) => ({ html, notes: closing ? '' : (notes[next++] ?? '') }));
}

/** The slide `step` away from `index`, staying on the first and the last: a clicker pressed once too often does nothing. */
export function moved(index: number, step: number, count: number): number {
	return within(index + step, count);
}

/** Slide `index` of `count`, or the last when there are fewer, as when a talk starts from a slide or its note got shorter. */
export function within(index: number, count: number): number {
	return Math.max(0, Math.min(count - 1, index));
}

/** Whether a talk that ended on slide `index` of `count` is worth going on from: not from the first, which is starting again, nor from the last. */
export function endedEarly(index: number, count: number): boolean {
	return index > 0 && index < count - 1;
}

/** How much a slide of `slide` pixels has to scale to fill `room` without leaving it, and where it starts so it stays centred. */
export function fit(room: { width: number; height: number }, slide: { width: number; height: number }): { scale: number; left: number; top: number } {
	const scale = Math.min(room.width / slide.width, room.height / slide.height);
	return { scale, left: (room.width - slide.width * scale) / 2, top: (room.height - slide.height * scale) / 2 };
}

/**
 * Whether a note says it's a presentation, for showing it a Present button:
 * `presentation: true`, or the name of a template (`templateFor` reads it). The
 * words true and false count as the values, since a property typed as text
 * holds them that way.
 * Its `---` lines can't say so, because a normal note uses them as dividers.
 * This only decides what to offer: Present works on any note.
 */
export function isPresentation(frontmatter: Record<string, unknown> | undefined): boolean {
	const value = frontmatter?.presentation;
	if (typeof value === 'string') return !['', 'false'].includes(value.trim().toLowerCase());
	return value === true || typeof value === 'number';
}

/** Time passed, as a clock shows it: `4:07`, and `1:02:03` past the hour. */
export function clock(ms: number): string {
	const seconds = Math.max(0, Math.floor(ms / 1000));
	const two = (value: number) => String(value).padStart(2, '0');
	const minutes = Math.floor(seconds / 60);
	if (minutes < 60) return `${minutes}:${two(seconds % 60)}`;
	return `${Math.floor(minutes / 60)}:${two(minutes % 60)}:${two(seconds % 60)}`;
}

/**
 * How a slide's content sits on it: it fits, it runs into the bottom margin
 * (all of it shows, but close to the edge), or it goes past the edge and its
 * end is cut off.
 */
export type Fit = 'fits' | 'margin' | 'cut';

/**
 * Where a slide's content would end with room for all of it, from its boxes in
 * order: `end` is the bottom of each, and `inside` the bottom of what's in it
 * when the box keeps its height whatever it holds, like an image beside text.
 * What runs past such a box is drawn over what comes after it, such as the
 * references, so it pushes their end down by as much.
 */
export function contentEnd(boxes: { end: number; inside: number | null }[]): number {
	let push = 0;
	let most = 0;
	for (const { end, inside } of boxes) {
		most = Math.max(most, end + push);
		if (inside !== null && inside > end) {
			most = Math.max(most, inside + push);
			push += inside - end;
		}
	}
	return most;
}

/**
 * Where a slide's content ends, against its own edges, all in the slide's
 * pixels: `end` is the bottom of its last box, `margin` where its bottom
 * padding starts, `height` its height. A pixel is allowed for rounding.
 */
export function fitOf(end: number, margin: number, height: number): Fit {
	if (end > height + 1) return 'cut';
	if (end > margin + 1) return 'margin';
	return 'fits';
}

/** The slides that don't fit, by their numbers from 1. */
export interface Fits {
	cut: number[];
	margin: number[];
}

/** Each slide's fit, in order, as the numbers of those that don't. */
export function fitsOf(each: Fit[]): Fits {
	const numbers = (fit: Fit) => each.flatMap((one, index) => (one === fit ? [index + 1] : []));
	return { cut: numbers('cut'), margin: numbers('margin') };
}

/** `3`, `3 and 7`, `1, 3 and 7`. */
function listed(numbers: number[]): string {
	return numbers.length === 1 ? String(numbers[0]) : `${numbers.slice(0, -1).join(', ')} and ${numbers[numbers.length - 1]}`;
}

/** What to say about the slides that don't fit, or nothing when they all do. What's cut off comes first. */
export function fitMessage({ cut, margin }: Fits): string {
	const said: string[] = [];
	if (cut.length === 1) said.push(`Slide ${listed(cut)} is too long, so its end is cut off.`);
	if (cut.length > 1) said.push(`Slides ${listed(cut)} are too long, so their ends are cut off.`);
	if (margin.length === 1) said.push(`Slide ${listed(margin)} runs into the bottom margin. It all shows, but close to the edge.`);
	if (margin.length > 1) said.push(`Slides ${listed(margin)} run into the bottom margin. They all show, but close to the edge.`);
	return said.join(' ');
}

/**
 * Whether a key held down is kept from the rest of Obsidian, so it does its one
 * thing once: holding Esc can't reveal and then end, and holding B doesn't go on
 * to type into the note it just released.
 */
export function holdsKey(key: string, blank: boolean, onTalk: boolean, vimEditing = false): boolean {
	const shown = keyAction(key, false, onTalk);
	return shown !== null && (!blank || shown === 'hide' || keyAction(key, true, onTalk, vimEditing) !== null);
}

/** What a key does during a talk. */
export type KeyAction = 'next' | 'previous' | 'end' | 'hide' | 'reveal' | 'fullscreen';

/**
 * What a key does, or null for one that isn't the talk's. `onTalk` is whether you're in
 * the notes or the slideshow. There all these keys are the talk's. In another tab,
 * such as a paper you opened during questions, only a clicker's Page Down and Page Up
 * are, so a clicker always works and the rest of the keyboard is yours. While the
 * slides are hidden the keyboard is yours everywhere, for editing, and only a
 * clicker's keys and Esc bring them back. With Vim's keys on in the note you're
 * editing (`vimEditing`), Esc stays Vim's, and only the clicker's keys do.
 */
export function keyAction(key: string, blank: boolean, onTalk: boolean, vimEditing = false): KeyAction | null {
	if (blank) return key === 'PageDown' || key === 'PageUp' || (key === 'Escape' && !vimEditing) ? 'reveal' : null;
	if (!onTalk && key !== 'PageDown' && key !== 'PageUp') return null;
	switch (key) {
		case 'PageDown':
		case 'ArrowRight':
		case 'ArrowDown':
		case ' ':
			return 'next';
		case 'PageUp':
		case 'ArrowLeft':
		case 'ArrowUp':
			return 'previous';
		case 'Escape':
			return 'end';
		// Some clickers have a button for this, which sends one of these.
		case 'b':
		case 'B':
		case '.':
			return 'hide';
		case 'f':
		case 'F':
			return 'fullscreen';
		default:
			return null;
	}
}
