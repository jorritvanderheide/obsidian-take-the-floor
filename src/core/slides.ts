// A note read as slides: where one ends, what you say over each, the
// metadata a talk gets, and pandoc's arguments for it. What is code and what
// is a comment are the core's rules (`segments`, `splitComments`), so a
// slide breaks where the rest of the core reads the note the same way.
import { readingArgs, segments, splitComments, splitFrontmatter, type Reading } from 'obsidian-citation-core';

/** What takes the place of a break for pandoc, which `slides.lua` splits the note at. */
const SLIDE_BREAK = '::: {.slide-break}\n:::';

export interface Deck {
	/** The note with its breaks marked and its comments gone, for `prepare`. */
	text: string;
	/** What you say over each slide, from its `%%comments%%`, and empty for a slide without. */
	notes: string[];
}

const LINE = /^.*$/gm;
const BREAK = /^-{3,}[ \t]*\r?$/;
const DIV_OPEN = /^:{3,}[ \t]*[^:\s]/;
const DIV_CLOSE = /^:{3,}[ \t]*\r?$/;
const BLANK = /^[ \t]*\r?$/;
const HEADING = /^ {0,3}#{1,6}(?:[ \t]|\r?$)/;

/**
 * Where each break starts in `text`. A break is `---` alone at the start of a
 * line, with a blank line or a heading above it, or nothing at all. Directly
 * under a line of text it makes that line a heading, indented it can belong to
 * a list, in code it is code, and in a `:::` block it stays a rule, because a
 * slide can't end inside one. `***` stays a rule on its slide. In an HTML block a
 * break is still read, and a plugin finds that pandoc made fewer slides.
 */
function breaksIn(text: string): { start: number; end: number }[] {
	const found: { start: number; end: number }[] = [];
	let offset = 0;
	let depth = 0;
	for (const segment of segments(text, false)) {
		if (!segment.code) {
			for (const match of segment.text.matchAll(LINE)) {
				if (DIV_CLOSE.test(match[0])) {
					depth = Math.max(0, depth - 1);
					continue;
				}
				if (DIV_OPEN.test(match[0])) {
					depth++;
					continue;
				}
				if (depth > 0 || !BREAK.test(match[0])) continue;
				const above = segment.text.slice(0, match.index).split('\n').at(-2);
				if (above === undefined || BLANK.test(above) || HEADING.test(above)) {
					found.push({ start: offset + match.index, end: offset + match.index + match[0].length });
				}
			}
		}
		offset += segment.text.length;
	}
	return found;
}

/**
 * The note as slides.
 *
 * This is the one place a note is split. The notes have to land on the right
 * slide, which pandoc can't help with because comments never reach it, so
 * pandoc is told where the breaks are and doesn't look for them itself. A
 * comment is taken out first: a `---` in one is no break, and a comment left
 * open hides the rest of the note, as Obsidian shows it.
 *
 * A slide with no words and no notes is dropped: that's a `---` at the very
 * end of a note, or two in a row. A note with nothing on it is still one slide,
 * as pandoc makes it. A slide meant to be blank is the slideshow's to show. At
 * the very top, `---` starts the properties, as it does in Obsidian.
 *
 * Notes leave here on their own and never go through pandoc, so they can't
 * end up on a slide or in a file.
 */
export function slidesOf(note: string): Deck {
	const { properties, slides } = pieces(note);
	const kept = slides.filter((slide) => slide.kept);
	if (kept.length === 0) kept.push({ from: 0, to: 0, text: '', notes: '', kept: true });
	return {
		text: properties + kept.map((slide) => slide.text).join(`\n\n${SLIDE_BREAK}\n\n`),
		notes: kept.map((slide) => slide.notes),
	};
}

/** A piece of the note between two breaks: where it is in the note without its comments, its text and notes, and whether it's a slide. */
interface Piece {
	from: number;
	to: number;
	text: string;
	notes: string;
	/** Whether it has words or notes, and so is a slide. */
	kept: boolean;
}

/** The note split at its breaks, the way `slidesOf` and `slideAt` both read it. */
function pieces(note: string): { properties: string; body: string; slides: Piece[] } {
	const { body } = splitFrontmatter(note);
	const properties = note.slice(0, note.length - body.length);
	const { visible, comments } = splitComments(body);
	const breaks = breaksIn(visible);
	const slides = [...breaks, null].map((next, index) => {
		const from = breaks[index - 1]?.end ?? 0;
		const to = next?.start ?? visible.length;
		const text = visible.slice(from, to);
		const notes = comments
			// One after a break on its line belongs to the slide that follows.
			.filter(({ at }) => breaks.filter(({ start }) => start < at).length === index)
			.map((comment) => comment.text.trim())
			.filter((words) => words !== '')
			.join('\n\n');
		return { from, to, text, notes, kept: text.trim() !== '' || notes !== '' };
	});
	return { properties, body, slides };
}

/**
 * The slide the cursor is on, counted from 0 as `slidesOf` counts them, with
 * `offset` the cursor's place in `note`. In the properties it's the first. On
 * a break it's the slide the break starts, and on a piece with nothing on it,
 * which isn't a slide, the next slide, or the last.
 */
export function slideAt(note: string, offset: number): number {
	const { properties, body, slides } = pieces(note);
	if (offset <= properties.length) return 0;
	// Where the cursor is in the note without its comments: the visible part of
	// what's before it, which a left-to-right reading makes the same.
	const at = splitComments(body.slice(0, offset - properties.length)).visible.length;
	const here = slides.findIndex((slide) => at <= slide.to);
	const from = here === -1 ? slides.length - 1 : here;
	const kept = slides.filter((slide) => slide.kept);
	const next = slides.slice(from).find((slide) => slide.kept);
	return next === undefined ? Math.max(kept.length - 1, 0) : kept.indexOf(next);
}

/**
 * A talk's metadata for pandoc, for `prepare`: its title, the leading H1, then
 * a `title` property, then the note's name; the language, which citeproc
 * writes the references in; and the reference list's heading, References, or
 * Bibliography under a style that cites in footnotes, unless the note says.
 */
export function slideMetadata(frontmatter: unknown, heading: string | null, name: string, noteStyle: boolean): Record<string, unknown> {
	const properties = frontmatter !== null && typeof frontmatter === 'object' ? (frontmatter as Record<string, unknown>) : {};
	const title = typeof properties.title === 'string' ? properties.title.trim() : '';
	const referenceHeading = properties['reference-section-title'];
	const metadata: Record<string, unknown> = {
		title: heading ?? (title || name),
		'reference-section-title': referenceHeading !== undefined && referenceHeading !== null ? referenceHeading : noteStyle ? 'Bibliography' : 'References',
	};
	if (properties.lang !== undefined && properties.lang !== null) metadata.lang = properties.lang;
	return metadata;
}

export interface SlideRun extends Reading {
	/** The filter that clears the bibliography's and the style's paths after citeproc, on disk. */
	afterCiteproc: string;
	/** `slides.lua`, which makes the slides, on disk. */
	slides: string;
	/** A `.csl` file, or null for pandoc's built-in style. */
	csl: string | null;
	output: string;
}

/**
 * Pandoc's arguments for a note read as slides, from `slidesOf`. The note is
 * read as every plugin reads it (the core's `readingArgs`), and so are its
 * citations; then `slides.lua` makes each slide, and its foot, out of what
 * citeproc wrote.
 *
 * - The writer is `html5`, which keeps math as math: the core's
 *   `obsidian.lua` writes it as code for `html`, a post, because a site draws
 *   none.
 * - No template: the slides show in a window of their own.
 */
export function slideArgs(run: SlideRun): string[] {
	const args = readingArgs(run);
	args.push('--to=html5', '--wrap=none', '--citeproc', `--lua-filter=${run.afterCiteproc}`, `--lua-filter=${run.slides}`);
	if (run.csl) args.push(`--csl=${run.csl}`);
	args.push(`--output=${run.output}`);
	return args;
}
