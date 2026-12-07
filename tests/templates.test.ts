import { describe, expect, it } from 'vitest';
import { absoluteUrls, changesTemplates, DEFAULT_TEMPLATE, missingTemplate, writtenName, folderAddress, hiddenFolder, inFolder, sameFolder, templateFolderStatus, urlsIn, scopedCss, templateFor, templatesIn, type Template } from '../src/core/templates';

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

	it('reads the words true and false as the values, as a property typed as text holds them', () => {
		expect(templateFor('true', [conference])).toEqual({ kind: 'ask', missing: null });
		expect(templateFor(' False ', [conference])).toEqual({ kind: 'use', template: null });
		expect(templateFor('true', [])).toEqual({ kind: 'use', template: null });
	});

	it('asks nothing when it may not, showing the theme or saying the name is not there', () => {
		expect(templateFor(true, [conference], false)).toEqual({ kind: 'use', template: null });
		expect(templateFor('Defence', [conference], false)).toEqual({ kind: 'unknown', name: 'Defence' });
		expect(templateFor('conference', [conference], false)).toEqual({ kind: 'use', template: conference });
	});

	it('shows a note that says presentation: false in the theme, and asks nothing', () => {
		expect(templateFor(false, [conference])).toEqual({ kind: 'use', template: null });
		expect(templateFor('false', [conference])).toEqual({ kind: 'use', template: null });
	});

	it('uses the theme for presentation: theme, whatever the templates, and never asks', () => {
		expect(templateFor('theme', [conference])).toEqual({ kind: 'use', template: null });
		expect(templateFor(' Theme ', [])).toEqual({ kind: 'use', template: null });
		expect(templateFor('theme', [conference], false)).toEqual({ kind: 'use', template: null });
	});

	it('reads a number as the name YAML made it', () => {
		const year: Template = { name: '2024', css: 'a.css' };
		expect(templateFor(2024, [year])).toEqual({ kind: 'use', template: year });
	});
});

describe('missingTemplate', () => {
	it('says a hidden folder is why, first', () => {
		expect(missingTemplate('Talk', 'lab', '.slides', 3)).toMatch(/can't find templates in \.slides, because Obsidian doesn't show folders/);
	});

	it('says the name is not there when there are other templates', () => {
		expect(missingTemplate('Talk', 'lab', 'Templates/Take the Floor', 2)).toBe("Talk asks for the template lab, and there's no template by that name. Fix the name in the note's presentation property, or press Present to pick one.");
	});

	it('says the folder is empty when there are none', () => {
		expect(missingTemplate('Talk', 'lab', 'Slides', 0)).toBe("Talk asks for the template lab, and your template folder has no CSS files yet. Add lab.css to Slides, or take the name out of the note's presentation property.");
	});
});

describe('writtenName', () => {
	it('writes the name in lower case, which still finds the template', () => {
		const weinig: Template = { name: 'Weinig', css: 'Templates/Take the Floor/Weinig.css' };
		expect(writtenName(weinig)).toBe('weinig');
		expect(templateFor(writtenName(weinig), [weinig])).toEqual({ kind: 'use', template: weinig });
	});
});

describe('templatesIn', () => {
	const folder = 'Templates/Take the Floor';

	it('makes a template of each CSS file in the folder, named after the file and sorted by name', () => {
		expect(templatesIn(['Templates/Take the Floor/Lab meeting.css', 'Templates/Take the Floor/Conference.CSS', 'Templates/Take the Floor/logo.png', 'Talk.md'], folder)).toEqual([
			{ name: 'Conference', css: 'Templates/Take the Floor/Conference.CSS' },
			{ name: 'Lab meeting', css: 'Templates/Take the Floor/Lab meeting.css' },
		]);
	});

	it('leaves out files in a folder inside it, and in folders that only start the same', () => {
		expect(templatesIn(['Templates/Take the Floor/fonts/inter.css', 'Templates/Take the Floor 2/Other.css', 'Templates/Conference.css'], folder)).toEqual([]);
	});

	it('reads the folder without minding slashes around it', () => {
		expect(templatesIn(['Templates/Take the Floor/Lab.css'], '/Templates/Take the Floor/')).toEqual([{ name: 'Lab', css: 'Templates/Take the Floor/Lab.css' }]);
	});

	it('finds the folder without minding capitals', () => {
		expect(templatesIn(['Templates/Take the Floor/Lab.css'], 'templates/take the floor')).toEqual([{ name: 'Lab', css: 'Templates/Take the Floor/Lab.css' }]);
	});

	it('takes the vault itself when the folder is only a slash', () => {
		expect(templatesIn(['Lab.css', 'Templates/Conference.css'], '/')).toEqual([{ name: 'Lab', css: 'Lab.css' }]);
	});

	it('leaves out true, false and theme, which the property already means, and a file with no name', () => {
		expect(templatesIn(['Templates/Take the Floor/True.css', 'Templates/Take the Floor/false.css', 'Templates/Take the Floor/Theme.css', 'Templates/Take the Floor/.css'], folder)).toEqual([]);
	});

	it('uses one of two names that differ only in capitals', () => {
		expect(templatesIn(['Templates/Take the Floor/lab.css', 'Templates/Take the Floor/Lab.css'], folder)).toHaveLength(1);
	});
});

describe('inFolder', () => {
	it('counts the folder itself and anything in it, however deep', () => {
		expect(inFolder('Templates/Take the Floor', 'Templates/Take the Floor/')).toBe(true);
		expect(inFolder('Templates/Take the Floor/Conference.css', 'Templates/Take the Floor')).toBe(true);
		expect(inFolder('Templates/Take the Floor/fonts/inter.css', 'Templates/Take the Floor')).toBe(true);
	});

	it('leaves out a folder that only starts the same, and the folder around it', () => {
		expect(inFolder('Templates/Take the Floor 2/Other.css', 'Templates/Take the Floor')).toBe(false);
		expect(inFolder('Templates', 'Templates/Take the Floor')).toBe(false);
	});
});

describe('sameFolder', () => {
	it('is the same folder whatever the capitals and slashes', () => {
		expect(sameFolder('Templates/Take the Floor', '/templates/take the floor/')).toBe(true);
	});

	it('tells two folders apart', () => {
		expect(sameFolder('Templates/Take the Floor', 'Templates')).toBe(false);
	});
});

describe('changesTemplates', () => {
	it('counts the folder, what is in it, and a folder around it', () => {
		expect(changesTemplates('Templates/Take the Floor/Lab.css', 'Templates/Take the Floor')).toBe(true);
		expect(changesTemplates('Templates', 'Templates/Take the Floor')).toBe(true);
	});

	it('leaves out a folder beside it', () => {
		expect(changesTemplates('Notes', 'Templates/Take the Floor')).toBe(false);
		expect(changesTemplates('Templates/Loose Ends/Draft.md', 'Templates/Take the Floor')).toBe(false);
	});
});

describe('hiddenFolder', () => {
	it('knows a folder Obsidian leaves out, or one inside it', () => {
		expect(hiddenFolder('.slides')).toBe(true);
		expect(hiddenFolder('.config/snippets')).toBe(true);
		expect(hiddenFolder('Templates/.drafts')).toBe(true);
	});

	it('takes any other folder, a dot inside a name included', () => {
		expect(hiddenFolder('Templates/Take the Floor')).toBe(false);
		expect(hiddenFolder('Talks v2.0')).toBe(false);
	});
});

describe('urlsIn', () => {
	it('lists each address a template loads once', () => {
		const rules = ['.a { background: url("app://x/logo.png"); }', '@font-face { src: url("app://x/f.woff2"); }', '.b { background: url("app://x/logo.png"), url(#grad); }'];
		expect(urlsIn(rules)).toEqual(['app://x/logo.png', 'app://x/f.woff2']);
	});

	it('leaves out an address in the page', () => {
		expect(urlsIn(['.a { fill: url("#gradient"); }'])).toEqual([]);
	});
});

describe('templateFolderStatus', () => {
	it('warns about a folder Obsidian leaves out', () => {
		expect(templateFolderStatus('.slides', true, [])).toMatch(/^⚠ Obsidian doesn't show folders whose name starts with a dot/);
	});

	it('says the folder comes on first use when it is not there', () => {
		expect(templateFolderStatus('Slides', false, [])).toBe("There's no folder at Slides yet. Take the Floor makes it the first time you present or export a PDF, with Default.css in it.");
	});

	it('says an empty folder leaves every talk in the theme', () => {
		expect(templateFolderStatus('Slides', true, [])).toMatch(/no CSS files yet/);
	});

	it('names the templates it holds', () => {
		expect(templateFolderStatus('Slides', true, ['Default', 'Weinig'])).toBe('Templates in it now: Default, Weinig.');
	});
});

describe('DEFAULT_TEMPLATE', () => {
	it('is found in the folder it is written to, as Default', () => {
		expect(templatesIn([`Templates/Take the Floor/${DEFAULT_TEMPLATE.file}`], 'Templates/Take the Floor')).toEqual([{ name: 'Default', css: 'Templates/Take the Floor/Default.css' }]);
	});

	it('starts every rule from a name the README promises', () => {
		const selectors = DEFAULT_TEMPLATE.content
			.replace(/\/\*[\s\S]*?\*\//g, '')
			.replace(/\{[^}]*\}/g, '\n')
			.split('\n')
			.map((line) => line.trim())
			.filter((line) => line !== '');
		expect(selectors.length).toBeGreaterThan(0);
		for (const selector of selectors) expect(selector).toMatch(/^\.take-the-floor-(stage|room)\b/);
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

	it('nests @property, where the browser drops it, so a template can’t change a variable of the whole window', () => {
		expect(scopedCss(['@property --text-normal { syntax: "<color>"; inherits: false; initial-value: red; }'], '.t1')).toMatch(/^\.t1 \{ @property/);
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
