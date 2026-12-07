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

describe('loadSettings templates', () => {
	it('has none at first', () => {
		expect(loadSettings(null).templates).toEqual([]);
	});

	it('keeps them in their order, trimmed', () => {
		expect(loadSettings({ templates: [{ name: ' Conference ', css: ' Templates/conference.css ' }, { name: 'Lab', css: 'lab.css' }] }).templates).toEqual([
			{ name: 'Conference', css: 'Templates/conference.css' },
			{ name: 'Lab', css: 'lab.css' },
		]);
	});

	it('keeps one whose name is being typed again, with its file', () => {
		expect(loadSettings({ templates: [{ name: '', css: 'a.css' }] }).templates).toEqual([{ name: '', css: 'a.css' }]);
	});

	it('drops what is not a template, and reads a wrong value as empty', () => {
		expect(loadSettings({ templates: [null, 'x', { name: 3 }] }).templates).toEqual([{ name: '', css: '' }]);
		expect(loadSettings({ templates: 'Conference' }).templates).toEqual([]);
	});
});
