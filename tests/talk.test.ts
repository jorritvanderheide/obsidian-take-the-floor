import { describe, expect, it } from 'vitest';
import { clock, contentEnd, endedEarly, fit, fitMessage, fitOf, fitsOf, holdsKey, keyAction, isPresentation, moved, withNotes, within } from '../src/core/talk';

describe('withNotes', () => {
	const slide = (html: string, closing = false) => ({ html, closing });

	it('pairs each slide with its notes', () => {
		expect(withNotes([slide('a'), slide('b')], ['first', ''])).toEqual([
			{ html: 'a', notes: 'first' },
			{ html: 'b', notes: '' },
		]);
	});

	it('gives the reference list no notes', () => {
		expect(withNotes([slide('a'), slide('list', true)], ['first'])).toEqual([
			{ html: 'a', notes: 'first' },
			{ html: 'list', notes: '' },
		]);
	});

	it('refuses when they disagree, because a note would show over the wrong slide', () => {
		expect(withNotes([slide('a')], ['first', 'second'])).toBeNull();
		expect(withNotes([slide('a'), slide('b')], ['first'])).toBeNull();
	});
});

describe('moved', () => {
	it('moves by the step', () => {
		expect(moved(1, 1, 3)).toBe(2);
		expect(moved(1, -1, 3)).toBe(0);
	});

	it('stays on the first and the last', () => {
		expect(moved(2, 1, 3)).toBe(2);
		expect(moved(0, -1, 3)).toBe(0);
	});
});

describe('within', () => {
	it('keeps a slide that is there', () => {
		expect(within(1, 3)).toBe(1);
	});

	it('is the last slide for one past the end, as when the note got shorter', () => {
		expect(within(5, 3)).toBe(2);
	});

	it('is the first for none at all', () => {
		expect(within(0, 0)).toBe(0);
	});
});

describe('endedEarly', () => {
	it('is a slide in the middle', () => {
		expect(endedEarly(1, 3)).toBe(true);
	});

	it('is not the first, which is starting again, nor the last', () => {
		expect(endedEarly(0, 3)).toBe(false);
		expect(endedEarly(2, 3)).toBe(false);
	});
});

describe('fit', () => {
	const slide = { width: 1920, height: 1080 };

	it('fills a screen of the same shape', () => {
		expect(fit({ width: 3840, height: 2160 }, slide)).toEqual({ scale: 2, left: 0, top: 0 });
	});

	it('leaves room at the sides of a wider screen', () => {
		expect(fit({ width: 2160, height: 1080 }, slide)).toEqual({ scale: 1, left: 120, top: 0 });
	});

	it('leaves room above and below on a taller screen', () => {
		expect(fit({ width: 1920, height: 1280 }, slide)).toEqual({ scale: 1, left: 0, top: 100 });
	});
});

describe('isPresentation', () => {
	it('says yes to a note with the property on', () => {
		expect(isPresentation({ presentation: true, tags: ['type/record'] })).toBe(true);
	});

	it('says yes to one that names its template', () => {
		expect(isPresentation({ presentation: 'Conference' })).toBe(true);
		expect(isPresentation({ presentation: 2024 })).toBe(true);
	});

	it('says no to one with it off, empty, or anything else in it', () => {
		expect(isPresentation({ presentation: false })).toBe(false);
		expect(isPresentation({ presentation: ' ' })).toBe(false);
		expect(isPresentation({ presentation: null })).toBe(false);
		expect(isPresentation({ presentation: ['Conference'] })).toBe(false);
	});

	it('reads the words true and false as the values', () => {
		expect(isPresentation({ presentation: 'true' })).toBe(true);
		expect(isPresentation({ presentation: 'False' })).toBe(false);
	});

	it('says no to one without, and while Obsidian has not read the note yet', () => {
		expect(isPresentation({ tags: [] })).toBe(false);
		expect(isPresentation(undefined)).toBe(false);
	});
});

describe('clock', () => {
	it.each([
		[0, '0:00'],
		[999, '0:00'],
		[7000, '0:07'],
		[247000, '4:07'],
		[3723000, '1:02:03'],
		[-5000, '0:00'],
	])('shows %i ms as %s', (ms, shown) => {
		expect(clock(ms)).toBe(shown);
	});
});

describe('contentEnd', () => {
	it('is the end of the last box when nothing runs past one', () => {
		expect(contentEnd([{ end: 200, inside: null }, { end: 900, inside: 700 }, { end: 1000, inside: null }])).toBe(1000);
	});

	it('counts text running past its box, even with nothing after it', () => {
		expect(contentEnd([{ end: 200, inside: null }, { end: 1000, inside: 1100 }])).toBe(1100);
	});

	it('pushes the references down by as much as the text above runs over them', () => {
		expect(contentEnd([{ end: 200, inside: null }, { end: 900, inside: 1000 }, { end: 1000, inside: null }])).toBe(1100);
	});

	it('is nothing for an empty slide', () => {
		expect(contentEnd([])).toBe(0);
	});
});

describe('fitOf', () => {
	// A 1080 pixel slide whose bottom margin starts at 1000.
	it('fits when the content ends above the margin, even ending on it', () => {
		expect(fitOf(726, 1000, 1080)).toBe('fits');
		expect(fitOf(1000, 1000, 1080)).toBe('fits');
	});

	it('runs into the margin when the content ends in it, still on the slide', () => {
		expect(fitOf(1052, 1000, 1080)).toBe('margin');
		expect(fitOf(1080, 1000, 1080)).toBe('margin');
	});

	it('is cut off when the content ends past the edge', () => {
		expect(fitOf(1134, 1000, 1080)).toBe('cut');
	});

	it('leaves a pixel for rounding at both lines', () => {
		expect(fitOf(1001, 1000, 1080)).toBe('fits');
		expect(fitOf(1002, 1000, 1080)).toBe('margin');
		expect(fitOf(1081, 1000, 1080)).toBe('margin');
		expect(fitOf(1082, 1000, 1080)).toBe('cut');
	});

	it('has no margin to run into when the slide has none', () => {
		expect(fitOf(1080, 1080, 1080)).toBe('fits');
		expect(fitOf(1090, 1080, 1080)).toBe('cut');
	});
});

describe('fitsOf', () => {
	it('numbers the slides from 1', () => {
		expect(fitsOf(['fits', 'margin', 'cut', 'fits', 'margin'])).toEqual({ cut: [3], margin: [2, 5] });
		expect(fitsOf([])).toEqual({ cut: [], margin: [] });
	});
});

describe('fitMessage', () => {
	it('says nothing when they all fit', () => {
		expect(fitMessage({ cut: [], margin: [] })).toBe('');
	});

	it('names one cut off', () => {
		expect(fitMessage({ cut: [3], margin: [] })).toBe('Slide 3 is too long, so its end is cut off.');
	});

	it('names several cut off', () => {
		expect(fitMessage({ cut: [3, 7], margin: [] })).toBe('Slides 3 and 7 are too long, so their ends are cut off.');
		expect(fitMessage({ cut: [1, 3, 7], margin: [] })).toBe('Slides 1, 3 and 7 are too long, so their ends are cut off.');
	});

	it('names those in the margin', () => {
		expect(fitMessage({ cut: [], margin: [4] })).toBe('Slide 4 runs into the bottom margin. It all shows, but close to the edge.');
		expect(fitMessage({ cut: [], margin: [4, 6] })).toBe('Slides 4 and 6 run into the bottom margin. They all show, but close to the edge.');
	});

	it('says what is cut off first', () => {
		expect(fitMessage({ cut: [6], margin: [5, 8] })).toBe('Slide 6 is too long, so its end is cut off. Slides 5 and 8 run into the bottom margin. They all show, but close to the edge.');
	});
});

describe('holdsKey', () => {
	it('keeps a held key of the talk’s from the rest of Obsidian', () => {
		expect(holdsKey('PageDown', false, true)).toBe(true);
		expect(holdsKey('b', false, true)).toBe(true);
	});

	it('keeps held B from typing into the note it just released', () => {
		expect(holdsKey('b', true, true)).toBe(true);
	});

	it('lets a held letter type while the slides are hidden', () => {
		expect(holdsKey('f', true, true)).toBe(false);
	});

	it('leaves held Esc to Vim while hidden', () => {
		expect(holdsKey('Escape', true, true, true)).toBe(false);
		expect(holdsKey('Escape', true, true)).toBe(true);
	});

	it('leaves keys that aren’t the talk’s alone', () => {
		expect(holdsKey('x', false, true)).toBe(false);
	});
});

describe('keyAction', () => {
	it('leaves Esc to Vim while the slides are hidden, and keeps the clicker’s keys', () => {
		expect(keyAction('Escape', true, true, true)).toBeNull();
		expect(keyAction('PageDown', true, true, true)).toBe('reveal');
		expect(keyAction('Escape', false, true, true)).toBe('end');
	});

	it.each(['PageDown', 'ArrowRight', 'ArrowDown', ' '])('goes on with %j', (key) => {
		expect(keyAction(key, false, true)).toBe('next');
	});

	it.each(['PageUp', 'ArrowLeft', 'ArrowUp'])('goes back with %s', (key) => {
		expect(keyAction(key, false, true)).toBe('previous');
	});

	it('ends with Esc, hides with what a clicker sends, and fills the screen with F', () => {
		expect(keyAction('Escape', false, true)).toBe('end');
		expect(keyAction('b', false, true)).toBe('hide');
		expect(keyAction('.', false, true)).toBe('hide');
		expect(keyAction('f', false, true)).toBe('fullscreen');
	});

	it('leaves other keys alone, so your typing and hotkeys still work', () => {
		expect(keyAction('x', false, true)).toBeNull();
		expect(keyAction('Enter', false, true)).toBeNull();
	});

	it.each(['PageDown', 'PageUp', 'Escape'])('brings hidden slides back with %s', (key) => {
		expect(keyAction(key, true, true)).toBe('reveal');
	});

	it.each([' ', 'b', '.', 'f', 'ArrowRight', 'ArrowLeft', 'x'])('leaves %j to your note while they are hidden', (key) => {
		expect(keyAction(key, true, true)).toBeNull();
	});

	it("changes slides with a clicker's keys from another tab", () => {
		expect(keyAction('PageDown', false, false)).toBe('next');
		expect(keyAction('PageUp', false, false)).toBe('previous');
	});

	it.each(['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp', ' ', 'b', '.', 'f', 'Escape'])('leaves %j to another tab', (key) => {
		expect(keyAction(key, false, false)).toBeNull();
	});

	// Editing the deck while the slides are hidden happens in another tab.
	it.each(['PageDown', 'PageUp', 'Escape'])('brings hidden slides back with %s from another tab', (key) => {
		expect(keyAction(key, true, false)).toBe('reveal');
	});
});
