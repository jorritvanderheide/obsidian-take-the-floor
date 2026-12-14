import { describe, expect, it } from 'vitest';
import { slideArgs, slideAt, slideMetadata, slidesOf } from '../src/core/slides';

const BREAK = '\n\n::: {.slide-break}\n:::\n\n';

describe('slidesOf', () => {
	it('splits at a --- with a blank line above it', () => {
		const { text, notes } = slidesOf('One\n\n---\n\nTwo\n');
		expect(text).toBe(`One\n\n${BREAK}\n\nTwo\n`);
		expect(notes).toEqual(['', '']);
	});

	it('keeps the properties in front, and a --- in them is no break', () => {
		const { text, notes } = slidesOf('---\ntitle: Talk\n---\nOne\n');
		expect(text).toBe('---\ntitle: Talk\n---\nOne\n');
		expect(notes).toEqual(['']);
	});

	it('splits under a heading, where --- can only be a rule', () => {
		expect(slidesOf('# One\n---\nTwo').notes).toHaveLength(2);
	});

	it.each([
		['under a line of text, which it makes a heading', 'A title\n---\nTwo'],
		['indented, which can belong to a list', '- Item\n\n  ---\n\n  More'],
		['in a quote', '> One\n>\n> ---\n>\n> Two'],
		['in a fenced code block', '```\n\n---\n\n```'],
		['in an unclosed code block', 'One\n\n```\n\n---\n\nStill code'],
		['in a comment', 'One\n\n%%\n\n---\n\n%%\n\nStill one'],
		['followed by words', 'One\n\n--- two'],
		['too short', 'One\n\n--\n\nTwo'],
		['spelled ***', 'One\n\n***\n\nStill one'],
		['spelled ___', 'One\n\n___\n\nStill one'],
		['spaced', 'One\n\n- - -\n\nStill one'],
		['in a ::: block', '::: note\n\nA\n\n---\n\nB\n\n:::'],
		['in an unclosed ::: block', '::: note\n\nA\n\n---\n\nB'],
	])('leaves a --- alone %s', (_, note) => {
		expect(slidesOf(note).notes).toHaveLength(1);
	});

	it('reads a longer break, and one with spaces after it', () => {
		expect(slidesOf('One\n\n-----\n\nTwo\n\n--- \n\nThree').notes).toHaveLength(3);
	});

	it('reads Windows line endings', () => {
		const { notes } = slidesOf('---\r\ntitle: Talk\r\n---\r\nOne %%first%%\r\n\r\n---\r\n\r\nTwo %%second%%\r\n');
		expect(notes).toEqual(['first', 'second']);
	});

	it('splits after a code block, right under its closing fence', () => {
		expect(slidesOf('```\ncode\n```\n---\nTwo').notes).toHaveLength(2);
	});

	it('reads breaks again after a ::: block', () => {
		expect(slidesOf('::: note\n\nA\n\n:::\n\n---\n\nB').notes).toHaveLength(2);
	});

	it.each([
		['empty', ''],
		['with only properties', '---\ntitle: Talk\n---\n'],
		['with only a comment of yours', '<!-- x -->'],
		['with only breaks', 'a\n\n---\n\n---\n'.replace('a', '')],
	])('is one slide when a note is %s, as pandoc makes it', (_, note) => {
		expect(slidesOf(note).notes).toEqual(['']);
	});

	it('drops a slide with nothing on it', () => {
		const { text, notes } = slidesOf('---\n\n---\n\nOne\n\n---\n\n---\n\nTwo\n\n---\n');
		expect(notes).toEqual(['', '']);
		expect(text.split(BREAK)).toHaveLength(2);
	});

	it('keeps a slide with only notes, to say something over', () => {
		expect(slidesOf('One\n\n---\n\n%%Pause here.%%\n\n---\n\nTwo').notes).toEqual(['', 'Pause here.', '']);
	});

	describe('notes', () => {
		it('come from the comments on each slide, and leave the text', () => {
			const { text, notes } = slidesOf('One %%say this%%\n\n---\n\nTwo\n\n%%say\nthat%%\n');
			expect(notes).toEqual(['say this', 'say\nthat']);
			expect(text).not.toContain('say');
		});

		it('are joined when a slide has several', () => {
			expect(slidesOf('%%a%% One %%b%%').notes).toEqual(['a\n\nb']);
		});

		it('keep links and code as written', () => {
			expect(slidesOf('One %%see [[marsh2024]] and `a %% b`%%').notes).toEqual(['see [[marsh2024]] and `a %% b`']);
		});

		it('run to the end of the note when left open, as a comment does', () => {
			const { notes, text } = slidesOf('One\n\n---\n\nTwo %%open\n\n---\n\nThree');
			expect(notes).toEqual(['', 'open\n\n---\n\nThree']);
			expect(text).not.toContain('Three');
		});

		it('are never an HTML comment, which is yours alone', () => {
			const { notes, text } = slidesOf('One <!-- private -->');
			expect(notes).toEqual(['']);
			expect(text).not.toContain('private');
		});

		it('leave a %% in code alone', () => {
			const { notes, text } = slidesOf('`%%code%%` and\n\n```\n%%more%%\n```\n');
			expect(notes).toEqual(['']);
			expect(text).toContain('%%code%%');
			expect(text).toContain('%%more%%');
		});

		it('go with the slide after a break on their own line', () => {
			expect(slidesOf('One %%first%%\n\n---%%second%%\n\nTwo').notes).toEqual(['first', 'second']);
		});
	});
});

describe('slideMetadata', () => {
	it('takes the title from the heading first, then the property, then the name', () => {
		expect(slideMetadata({ title: 'Property' }, 'Heading', 'name', false).title).toBe('Heading');
		expect(slideMetadata({ title: 'Property' }, null, 'name', false).title).toBe('Property');
		expect(slideMetadata({ title: ' ' }, null, 'name', false).title).toBe('name');
	});

	it('heads the references References, Bibliography under a style that cites in footnotes, or as the note says, and passes nothing else on but the language', () => {
		expect(slideMetadata({ tags: ['secret'], author: 'A', lang: 'nl' }, 'T', 'n', false)).toEqual({ title: 'T', 'reference-section-title': 'References', lang: 'nl' });
		expect(slideMetadata(null, null, 'n', true)['reference-section-title']).toBe('Bibliography');
		expect(slideMetadata({ 'reference-section-title': 'Bronnen' }, null, 'n', true)['reference-section-title']).toBe('Bronnen');
	});
});

describe('slideArgs', () => {
	const run = { obsidian: 'o.lua', filter: 'f.lua', metadata: 'm.json', bibliography: 'b.bib', resourcePath: '.', hardLineBreaks: false, afterCiteproc: 'a.lua', slides: 's.lua', csl: null, output: 'out.html' };

	it('makes the slides out of what citeproc wrote, after its paths are cleared', () => {
		const args = slideArgs(run);
		const at = (arg: string) => args.indexOf(arg);
		expect(at('--lua-filter=f.lua')).toBeLessThan(at('--citeproc'));
		expect(at('--citeproc')).toBeLessThan(at('--lua-filter=a.lua'));
		expect(at('--lua-filter=a.lua')).toBeLessThan(at('--lua-filter=s.lua'));
		expect(args.at(-1)).toBe('--output=out.html');
	});

	it('passes a style only when there is one', () => {
		expect(slideArgs(run).some((arg) => arg.startsWith('--csl'))).toBe(false);
		expect(slideArgs({ ...run, csl: 'apa.csl' })).toContain('--csl=apa.csl');
	});
});

describe('slideAt', () => {
	const at = (note: string, marker = '|') => slideAt(note.replace(marker, ''), note.indexOf(marker));

	it('finds the slide the cursor is on, counted from 0', () => {
		const note = 'One\n\n---\n\nTwo |words\n\n---\n\nThree\n';
		expect(at(note)).toBe(1);
		expect(at('One |\n\n---\n\nTwo\n')).toBe(0);
		expect(at('One\n\n---\n\nTwo\n\n---\n\nThree|\n')).toBe(2);
	});

	it('counts the first slide for the properties, and reads past them', () => {
		expect(at('---\ntitle: |Talk\n---\nOne\n\n---\n\nTwo\n')).toBe(0);
		expect(at('---\ntitle: Talk\n---\nOne\n\n---\n\nT|wo\n')).toBe(1);
	});

	it('skips what a comment hides, so a --- in one is no break', () => {
		expect(at('One %%\n\n---\n\nnot a slide%%\n\n---\n\nTw|o\n')).toBe(1);
		expect(at('One\n\n---\n\n%%a no|te%% Two\n')).toBe(1);
	});

	it('counts a break line to the slide it starts, and an empty piece to the slide after it', () => {
		expect(at('One\n\n--|-\n\nTwo\n')).toBe(1);
		expect(at('One\n\n---\n\n|\n\n---\n\nTwo\n')).toBe(1);
		expect(at('One\n\n---\n\nTwo\n\n---\n\n|')).toBe(1);
	});

	it('agrees with slidesOf on how many slides there are', () => {
		const note = 'One\n\n---\n\n---\n\nTwo\n\n---\n\nThree\n';
		const end = slideAt(note, note.length);
		expect(end).toBe(slidesOf(note).notes.length - 1);
	});
});
