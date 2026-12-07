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
		expect(loadSettings({ pandocPath: ' ', literatureFolder: '  ', keyProperty: '' })).toMatchObject({
			pandocPath: 'pandoc',
			literatureFolder: 'Literature',
			keyProperty: 'citekey',
		});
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

describe('loadSettings templateFolder', () => {
	it('looks in Templates/Take the Floor at first', () => {
		expect(loadSettings(null).templateFolder).toBe('Templates/Take the Floor');
	});

	it('keeps a folder of your own, trimmed, and falls back when it is blanked', () => {
		expect(loadSettings({ templateFolder: ' Slides ' }).templateFolder).toBe('Slides');
		expect(loadSettings({ templateFolder: ' ' }).templateFolder).toBe('Templates/Take the Floor');
	});
});
