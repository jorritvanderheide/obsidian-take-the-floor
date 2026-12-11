import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, SETTINGS_VERSION, loadSettings } from '../src/core/settings';

describe('loadSettings', () => {
	it('fills in defaults', () => {
		expect(loadSettings(null)).toEqual(DEFAULT_SETTINGS);
	});

	it('trims, because a stray space in a path is a silent miss', () => {
		expect(loadSettings({ bibliography: ' ~/library.bib ' }).bibliography).toBe('~/library.bib');
	});

	it('falls back when an address is blanked, rather than pointing at nothing', () => {
		expect(loadSettings({ pandocPath: ' ', keyProperty: '' })).toMatchObject({
			pandocPath: 'pandoc',
			keyProperty: 'citekey',
		});
	});

	it('drops the papers folder 0.3 had, which nothing reads now', () => {
		expect(loadSettings({ literatureFolder: 'Literature' })).not.toHaveProperty('literatureFolder');
	});

	it('has no bibliography at first, so a fresh install can present', () => {
		expect(loadSettings(null).bibliography).toBe('');
	});

	it('keeps an empty bibliography and style, where empty is an answer', () => {
		expect(loadSettings({ bibliography: '', csl: '' })).toMatchObject({ bibliography: '', csl: '' });
	});

	it('drops what is not a string, and keys it does not know', () => {
		const settings = loadSettings({ csl: 3, retired: true });
		expect(settings.csl).toBe('');
		expect(settings).not.toHaveProperty('retired');
	});

	it('stamps the current version', () => {
		expect(loadSettings({ version: 0 }).version).toBe(SETTINGS_VERSION);
	});
});

describe('loadSettings yourScreens', () => {
	it('has none at first', () => {
		expect(loadSettings(null).yourScreens).toEqual([]);
	});

	it('keeps each screen once, trimmed, with its key as its name when it has none', () => {
		expect(
			loadSettings({
				yourScreens: [{ key: ' LG 210 ', label: ' LG (DP-4) ' }, { key: 'LG 210', label: 'again' }, { key: 'Epson' }],
			}).yourScreens,
		).toEqual([
			{ key: 'LG 210', label: 'LG (DP-4)' },
			{ key: 'Epson', label: 'Epson' },
		]);
	});

	it('drops what is not a screen', () => {
		expect(loadSettings({ yourScreens: [null, 'LG', { label: 'no key' }, { key: ' ' }] }).yourScreens).toEqual([]);
		expect(loadSettings({ yourScreens: 'LG' }).yourScreens).toEqual([]);
	});
});

describe('loadSettings templateFolder', () => {
	it('looks in Templates/Take the Floor at first', () => {
		expect(loadSettings(null).templateFolder).toBe('Templates/Take the Floor');
	});

	it('keeps a folder of your own, trimmed, and falls back when it is blanked', () => {
		expect(loadSettings({ templateFolder: ' Slides ' }).templateFolder).toBe('Slides');
		expect(loadSettings({ templateFolder: ' ' }).templateFolder).toBe('Templates/Take the Floor');
	});
});

describe('the style list\'s Another .csl file…', () => {
	it('never loads as a style, which would leave nothing to pick again', () => {
		expect(loadSettings({ csl: '<another .csl file>' }).csl).toBe('');
		expect(loadSettings({ csl: '/home/a/styles/journal.csl' }).csl).toBe('/home/a/styles/journal.csl');
	});
});
