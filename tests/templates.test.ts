import { describe, expect, it } from 'vitest';
import { absoluteUrls, folderAddress, nameProblem, newName, scopedCss, templateFor, type Template } from '../src/core/templates';

const conference: Template = { name: 'Conference', css: 'Templates/conference.css' };
const lab: Template = { name: 'Lab meeting', css: 'Templates/lab.css' };

describe('templateFor', () => {
	it('uses the template a note names, whatever its capitals and spaces', () => {
		expect(templateFor(' conference ', [lab, conference])).toEqual({ kind: 'use', template: conference });
	});

	it('asks a note that only says it is a presentation, or says nothing, when there are templates', () => {
		expect(templateFor(true, [conference])).toEqual({ kind: 'ask', missing: null });
		expect(templateFor(undefined, [conference])).toEqual({ kind: 'ask', missing: null });
		expect(templateFor('  ', [conference])).toEqual({ kind: 'ask', missing: null });
	});

	it('uses the theme alone when there are no templates', () => {
		expect(templateFor(true, [])).toEqual({ kind: 'use', template: null });
		expect(templateFor(undefined, [])).toEqual({ kind: 'use', template: null });
	});

	it('asks again for a name no template has, and says which', () => {
		expect(templateFor('Defence', [conference])).toEqual({ kind: 'ask', missing: 'Defence' });
	});

	it('stops for a name when there are no templates, rather than quietly using the theme', () => {
		expect(templateFor('Conference', [])).toEqual({ kind: 'unknown', name: 'Conference' });
	});

	it('reads a number as the name YAML made it', () => {
		const year: Template = { name: '2024', css: 'a.css' };
		expect(templateFor(2024, [year])).toEqual({ kind: 'use', template: year });
	});

	it('ignores a template that has no name yet', () => {
		expect(templateFor(true, [{ name: '', css: 'a.css' }])).toEqual({ kind: 'use', template: null });
		expect(templateFor('', [{ name: '', css: 'a.css' }, conference])).toEqual({ kind: 'ask', missing: null });
	});
});

describe('nameProblem', () => {
	it('accepts a new name', () => {
		expect(nameProblem('Defence', 2, [conference, lab, { name: '', css: '' }])).toBeNull();
	});

	it('accepts the name a template already has', () => {
		expect(nameProblem('Conference', 0, [conference, lab])).toBeNull();
	});

	it('wants a name', () => {
		expect(nameProblem(' ', 0, [conference])).toMatch(/needs a name/);
	});

	it('refuses true and false, which the property already means', () => {
		expect(nameProblem('True', 0, [conference])).toMatch(/true or false/);
		expect(nameProblem('false', 0, [conference])).toMatch(/true or false/);
	});

	it('refuses a name another template has, whatever its capitals', () => {
		expect(nameProblem('lab meeting ', 0, [conference, lab])).toBe('Another template is already called lab meeting.');
	});
});

describe('newName', () => {
	it('counts on from the templates there are', () => {
		expect(newName([])).toBe('Template 1');
		expect(newName([conference])).toBe('Template 2');
	});

	it('skips a name that is taken', () => {
		expect(newName([{ name: 'template 2', css: '' }])).toBe('Template 3');
	});
});

describe('scopedCss', () => {
	it('nests each rule under the scope', () => {
		expect(scopedCss(['.slide h1 { color: red; }', '@media print {\n  .slide { color: black; }\n}'], '.t1')).toBe('.t1 { .slide h1 { color: red; } }\n.t1 { @media print {\n  .slide { color: black; }\n} }');
	});

	it('keeps fonts and animations for the whole window, where they work', () => {
		const font = '@font-face { font-family: Uni; src: url("uni.woff2"); }';
		const spin = '@keyframes spin { \n  0% { opacity: 0; }\n}';
		expect(scopedCss([font, spin], '.t1')).toBe(`${font}\n${spin}`);
	});

	it('nests @page too, where the browser drops it, so Obsidian’s own Export to PDF keeps its page', () => {
		expect(scopedCss(['@page { size: a4; }'], '.t1')).toBe('.t1 { @page { size: a4; } }');
	});
});

describe('absoluteUrls', () => {
	const base = 'app://abc/home/me/vault/Templates/';

	it('finds a relative file from the CSS file’s folder', () => {
		expect(absoluteUrls('.slide { background: url("logo.png"); }', base)).toBe('.slide { background: url("app://abc/home/me/vault/Templates/logo.png"); }');
		expect(absoluteUrls('.slide { background: url("../Images/my logo.png"); }', base)).toBe('.slide { background: url("app://abc/home/me/vault/Images/my%20logo.png"); }');
	});

	it('leaves an address that is already whole', () => {
		const rule = '.slide { background: url("https://example.org/a.png"), url("data:image/png;base64,AAAA"); }';
		expect(absoluteUrls(rule, base)).toBe(rule);
	});

	it('leaves a reference to something in the page', () => {
		expect(absoluteUrls('.slide img { filter: url("#grain"); }', base)).toBe('.slide img { filter: url("#grain"); }');
	});

	it('reads an escaped quote', () => {
		expect(absoluteUrls('.a { background: url("say\\"hi.png"); }', base)).toBe('.a { background: url("app://abc/home/me/vault/Templates/say%22hi.png"); }');
	});
});

describe('folderAddress', () => {
	it('gives the folder of a file as Obsidian serves it', () => {
		expect(folderAddress('app://abc/', '/home/me/vault/Templates/talk.css')).toBe('app://abc/home/me/vault/Templates/');
	});

	it('keeps the drive of a Windows path, the way imageFile reads it back', () => {
		expect(folderAddress('app://abc/', 'C:\\Users\\me\\Vault\\talk.css')).toBe('app://abc/C:/Users/me/Vault/');
	});

	it('escapes what would end the path early', () => {
		expect(folderAddress('app://abc/', '/home/me/talks #1/a.css')).toBe('app://abc/home/me/talks%20%231/');
	});
});
