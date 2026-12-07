import { describe, expect, it } from 'vitest';
import { isImageBlock, keepsLayout, layoutOf, staysBeside, widthOf, type Block } from '../src/core/layout';

const heading: Block = { tag: 'h2', image: false, foot: false };
const title: Block = { tag: 'h1', image: false, foot: false };
const image: Block = { tag: 'p', image: true, foot: false };
const figure: Block = { tag: 'figure', image: true, foot: false };
const text: Block = { tag: 'p', image: false, foot: false };
const list: Block = { tag: 'ul', image: false, foot: false };
const foot: Block = { tag: 'div', image: false, foot: true };

describe('layoutOf', () => {
	it('puts one image beside the text under a title', () => {
		expect(layoutOf([heading, image, text, list], false)).toEqual({ kind: 'beside', image: 1, text: [2, 3] });
	});

	it('keeps the image on the side where it is in the note', () => {
		expect(layoutOf([heading, text, image], false)).toEqual({ kind: 'beside', image: 2, text: [1] });
	});

	it('does it without a title too, and with a captioned figure', () => {
		expect(layoutOf([figure, text], false)).toEqual({ kind: 'beside', image: 0, text: [1] });
	});

	it('leaves the title and the references where they are', () => {
		expect(layoutOf([heading, image, text, foot], false)).toEqual({ kind: 'beside', image: 1, text: [2] });
	});

	it('counts a later heading as part of the text', () => {
		expect(layoutOf([heading, image, { tag: 'h3', image: false, foot: false }, text], false)).toEqual({ kind: 'beside', image: 1, text: [2, 3] });
	});

	it('lets an image alone fill the slide, with or without a title and references', () => {
		expect(layoutOf([heading, image], false)).toEqual({ kind: 'alone', image: 1 });
		expect(layoutOf([heading, image, foot], false)).toEqual({ kind: 'alone', image: 1 });
		expect(layoutOf([figure], false)).toEqual({ kind: 'alone', image: 0 });
	});

	it('does nothing with two images, or none', () => {
		expect(layoutOf([heading, image, text, image], false)).toBeNull();
		expect(layoutOf([heading, image, image], false)).toBeNull();
		expect(layoutOf([heading, text], false)).toBeNull();
	});

	it('does nothing on the title slide or the closing slide', () => {
		expect(layoutOf([title, image, text], false)).toBeNull();
		expect(layoutOf([heading, image, text], true)).toBeNull();
	});
});

describe('isImageBlock', () => {
	it('counts a paragraph with one image and nothing else', () => {
		expect(isImageBlock('p', ['IMG'], true)).toBe(true);
	});

	it('leaves an image in a line of text to the text', () => {
		expect(isImageBlock('p', ['#text', 'IMG'], true)).toBe(false);
		expect(isImageBlock('p', ['IMG', 'IMG'], true)).toBe(false);
		expect(isImageBlock('p', ['A'], true)).toBe(false);
	});

	it('counts a figure with an image in it, caption and all', () => {
		expect(isImageBlock('figure', ['IMG', 'FIGCAPTION'], true)).toBe(true);
		expect(isImageBlock('figure', ['FIGCAPTION'], false)).toBe(false);
	});

	it('counts nothing else', () => {
		expect(isImageBlock('ul', ['LI'], true)).toBe(false);
	});
});

describe('staysBeside', () => {
	it('keeps portraits, photos and screenshots beside the text', () => {
		expect(staysBeside(2 / 3)).toBe(true);
		expect(staysBeside(16 / 9)).toBe(true);
		expect(staysBeside(2)).toBe(true);
	});

	it('puts a panorama above or below it', () => {
		expect(staysBeside(3)).toBe(false);
	});
});

describe('keepsLayout', () => {
	it('keeps an image alone whatever its shape', () => {
		expect(keepsLayout({ kind: 'alone', image: 1 }, 3)).toBe(true);
	});

	it('keeps an image beside text unless it is too wide', () => {
		expect(keepsLayout({ kind: 'beside', image: 1, text: [2] }, 1.5)).toBe(true);
		expect(keepsLayout({ kind: 'beside', image: 1, text: [2] }, 3)).toBe(false);
	});
});

describe('widthOf', () => {
	it('reads the width written in the note', () => {
		expect(widthOf('500')).toBe(500);
	});

	it('ignores no width, a zero and anything else', () => {
		expect(widthOf(null)).toBeNull();
		expect(widthOf('0')).toBeNull();
		expect(widthOf('50%')).toBeNull();
	});
});
