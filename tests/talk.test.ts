import { describe, expect, it } from 'vitest';
import { clock, fit, keyAction, isPresentation, isTooLong, moved, tooLongMessage, withNotes } from '../src/core/talk';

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

describe('isTooLong', () => {
	it('leaves a pixel for rounding', () => {
		expect(isTooLong(1081, 1080)).toBe(false);
		expect(isTooLong(1082, 1080)).toBe(true);
	});
});

describe('tooLongMessage', () => {
	it('says nothing when they all fit', () => {
		expect(tooLongMessage([])).toBe('');
	});

	it('names one', () => {
		expect(tooLongMessage([3])).toBe('Slide 3 is too long, so its end is cut off.');
	});

	it('names several', () => {
		expect(tooLongMessage([3, 7])).toBe('Slides 3 and 7 are too long, so their ends are cut off.');
		expect(tooLongMessage([1, 3, 7])).toBe('Slides 1, 3 and 7 are too long, so their ends are cut off.');
	});
});

describe('keyAction', () => {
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
