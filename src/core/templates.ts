// Templates: the CSS files in the template folder, each named after its file,
// which a note picks with its `presentation` property. Which ones there are,
// which one a note gets, and how its CSS is kept to the slides.

export interface Template {
	/** What a note's `presentation` property says to use it: the file's name without `.css`. */
	name: string;
	/** The CSS file, as a path in the vault. */
	css: string;
}

/** A template read from its file: its rules as the browser serialised them, with their addresses made whole. */
export interface TemplateRules {
	rules: string[];
}

/**
 * What to do about a note's template, from its `presentation` property:
 * - `use`: this one, or null for the theme alone.
 * - `ask`: there are templates and the note doesn't name one of them. `missing` is
 *   the name it gave, if any, so the picker can say it's not there.
 * - `unknown`: the note names a template and there are none at all, or, when
 *   nothing may be asked, it names one that isn't there.
 */
export type TemplateChoice = { kind: 'use'; template: Template | null } | { kind: 'ask'; missing: string | null } | { kind: 'unknown'; name: string };

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/**
 * What every path in `folder` starts with, without minding slashes around it,
 * in lower case: nothing for the vault itself. The folder is found without
 * minding capitals, since on macOS and Windows a folder typed with other
 * capitals is the same folder.
 */
function folderPrefix(folder: string): string {
	const base = folder.replace(/^\/+|\/+$/g, '').toLowerCase();
	return base === '' ? '' : `${base}/`;
}

/** Whether `path` is the folder itself or anything in it. */
export function inFolder(path: string, folder: string): boolean {
	return `${path}/`.toLowerCase().startsWith(folderPrefix(folder));
}

/** Whether two folders are the same one, without minding slashes around them or capitals. */
export function sameFolder(a: string, b: string): boolean {
	return folderPrefix(a) === folderPrefix(b);
}

/**
 * Whether Obsidian leaves a folder out of the vault, as it does one whose name,
 * or the name of a folder around it, starts with a dot. Templates there can't
 * be found, and the plugin writes nothing there.
 */
export function hiddenFolder(folder: string): boolean {
	return folder.split(/[/\\]/).some((part) => part.startsWith('.'));
}

/** What the settings tab says about the template folder: whether it's there, and which templates it holds. */
export function templateFolderStatus(folder: string, exists: boolean, names: string[]): string {
	if (hiddenFolder(folder)) return `⚠ Obsidian doesn't show folders whose name starts with a dot, so Take the Floor can't find templates in ${folder}. Choose a folder in your vault.`;
	if (!exists) return `There's no folder at ${folder} yet. Take the Floor makes it the first time you present or export a PDF, with ${DEFAULT_TEMPLATE.file} in it.`;
	if (names.length === 0) return 'It has no CSS files yet, so every talk looks like your theme.';
	return `Templates in it now: ${names.join(', ')}.`;
}

/**
 * Whether a change at `path` can change which templates there are: the
 * template folder itself, anything in it, or a folder around it.
 */
export function changesTemplates(path: string, folder: string): boolean {
	return inFolder(path, folder) || inFolder(folder, path);
}

/**
 * What `presentation` says for your theme without a template, as **No
 * template** in the picker writes it, so that note isn't asked again.
 */
export const THEME = 'theme';

/** Words the `presentation` property already has a meaning for, so no template can be called them. */
const TAKEN = ['true', 'false', THEME];

/**
 * The templates in `folder`, from the paths of the vault's files: each CSS file
 * directly in it, sorted by name. `true.css`, `false.css` and `theme.css` are
 * left out, because the property already means something by those words. Of
 * two files whose names differ only in capitals, the first is used.
 */
export function templatesIn(paths: string[], folder: string): Template[] {
	const prefix = folderPrefix(folder);
	const found: Template[] = [];
	for (const css of paths) {
		if (!css.toLowerCase().startsWith(prefix)) continue;
		const name = /^([^/]+)\.css$/i.exec(css.slice(prefix.length))?.[1]?.trim() ?? '';
		if (name === '' || TAKEN.some((word) => same(name, word))) continue;
		found.push({ name, css });
	}
	found.sort((a, b) => a.name.localeCompare(b.name) || a.css.localeCompare(b.css));
	return found.filter((template, i) => !found.slice(0, i).some((other) => same(other.name, template.name)));
}

/**
 * What to say when `note` asks for the template `name` and it can't be had:
 * the folder is one Obsidian doesn't show, the name isn't among `templates`
 * templates, or there are none yet.
 */
export function missingTemplate(note: string, name: string, folder: string, templates: number): string {
	if (hiddenFolder(folder)) {
		return `${note} asks for the template ${name}, and Take the Floor can't find templates in ${folder}, because Obsidian doesn't show folders whose name starts with a dot. Choose another folder in Settings → Take the Floor → Template folder.`;
	}
	if (templates > 0) return `${note} asks for the template ${name}, and there's no template by that name. Fix the name in the note's presentation property, or press Present to pick one.`;
	return `${note} asks for the template ${name}, and your template folder has no CSS files yet. Add ${name}.css to ${folder}, or take the name out of the note's presentation property.`;
}

/**
 * What the picker writes in a note's `presentation` property for a template:
 * its name in lower case, like a property's other values. Matching ignores
 * capitals, so `Weinig.css` is still the template a note with
 * `presentation: weinig` uses.
 */
export function writtenName(template: Template): string {
	return template.name.toLowerCase();
}

/**
 * `presentation: true`, or no property, asks when there are templates. So do
 * the words true and false, which is how a property typed as text holds them.
 * `presentation: theme` is your theme without a template, and never asks, and
 * so is `presentation: false`, a note that said it isn't a talk, which Present
 * shows anyway without writing anything. A name is matched without minding
 * capitals. A number counts as a name, since
 * that's how YAML reads `presentation: 2024`.
 */
export function templateFor(value: unknown, templates: Template[], ask = true): TemplateChoice {
	const written = typeof value === 'string' || typeof value === 'number' ? String(value).trim() : '';
	if (same(written, THEME) || value === false || same(written, 'false')) return { kind: 'use', template: null };
	const name = same(written, 'true') ? '' : written;
	// Without asking, as in the preview, a note that names none shows in the theme.
	if (name === '') return templates.length > 0 && ask ? { kind: 'ask', missing: null } : { kind: 'use', template: null };
	const found = templates.find((template) => same(template.name, name));
	if (found) return { kind: 'use', template: found };
	return templates.length > 0 && ask ? { kind: 'ask', missing: name } : { kind: 'unknown', name };
}

/**
 * The template Take the Floor writes into the template folder when the folder
 * isn't there, the first time a talk needs it. After that the file is yours:
 * edits stick, and deleting it leaves it deleted as long as the folder stays.
 * Plain on purpose, so it reads well on any projector and shows the names a
 * template can use.
 */
export const DEFAULT_TEMPLATE = {
	file: 'Default.css',
	content: `/*
 * Default: black on white, in your computer's own font. A note uses it with
 * presentation: default in its properties.
 *
 * This file is yours to change. Every CSS file in this folder is a template,
 * named after the file, so copy this one under another name for a second look.
 * Its rules only reach the slides of talks that use it. The names you can use
 * are in section 6.3 of Take the Floor's README. A slide is laid out at 1920 by
 * 1080 pixels, so the sizes here are the same on every screen.
 */

/* The slide: light whatever your theme, because many projectors show dark
 * slides badly. The variables are your theme's colours, set for the slides only. */
.take-the-floor-stage {
  background: #ffffff;
  color: #1a1a1a;
  --font-text: system-ui, sans-serif;
  font-family: var(--font-text);

  --background-primary: #ffffff;
  --background-secondary: #f2f2f2;
  --background-modifier-border: #d0d0d0;
  --text-normal: #1a1a1a;
  --text-muted: #5c5c5c;
  --text-faint: #8a8a8a;
  --text-accent: #1f4e9c;
  --bold-color: inherit;
  --italic-color: inherit;
  --h1-color: #1a1a1a;
  --h2-color: #1a1a1a;
  --h3-color: #1a1a1a;
  --h4-color: #1a1a1a;
  --link-color: #1f4e9c;
  --link-external-color: #1f4e9c;
  --link-unresolved-color: #1f4e9c;
  --list-marker-color: #5c5c5c;
  --blockquote-color: #5c5c5c;
  --blockquote-border-color: #d0d0d0;
  --hr-color: #d0d0d0;
  --table-border-color: #d0d0d0;
  --table-header-background: transparent;
  --table-text-size: 1em;
  --table-header-size: 1em;
  --table-header-color: #1a1a1a;
  --table-header-weight: 700;
  --code-background: #f2f2f2;
  --code-normal: #1a1a1a;
}

/* Around the slide, on a screen that isn't 16:9. */
.take-the-floor-room {
  background: #ffffff;
}

/* A slide's title: its first heading, at the top. */
.take-the-floor-stage .slide > :is(h2, h3):first-child {
  margin-top: 0;
  margin-bottom: 40px;
  font-size: 72px;
  line-height: 1.1;
}

/* A slide that starts with a level 1 heading is the title slide: the title
 * large, in the middle, with the lines under it smaller. */
.take-the-floor-stage .slide:not(.references):has(> h1) {
  justify-content: center;
}

.take-the-floor-stage .slide > h1 {
  margin: 0 0 32px;
  font-size: 112px;
  line-height: 1.05;
}

.take-the-floor-stage .slide > h1 ~ p {
  margin: 0;
  color: var(--text-muted);
}
`,
};

/**
 * Kept at the top: they name something for the whole window, and inside a
 * style rule they'd be dropped. Not `@property`, which would change a
 * variable of Obsidian's everywhere in the window, so nested it's dropped.
 */
const WINDOW_WIDE = /^@(?:font-face|keyframes|counter-style|font-feature-values|font-palette-values)\b/i;

/**
 * A template's rules, each as the browser serialised it, applied only inside
 * elements with `scope`. Each is nested under it, so `.take-the-floor-stage`
 * matches only a stage in there, and `.theme-dark & .slide` still works. An
 * `@page` nested like this is dropped, so a template can't change Obsidian's
 * own Export to PDF.
 */
export function scopedCss(rules: string[], scope: string): string {
	return rules.map((rule) => (WINDOW_WIDE.test(rule) ? rule : `${scope} { ${rule} }`)).join('\n');
}

/**
 * The addresses a template's rules load, as `absoluteUrls` left them, each
 * once, so a PDF can wait for its pictures before it's printed. Not one to an
 * element in the page (`url(#gradient)`).
 */
export function urlsIn(rules: string[]): string[] {
	const urls = rules.flatMap((rule) => Array.from(rule.matchAll(/url\("((?:[^"\\]|\\.)*)"\)/g), (match) => (match[1] ?? '').replace(/\\(.)/g, '$1')));
	return [...new Set(urls.filter((url) => url !== '' && !url.startsWith('#')))];
}

/**
 * A rule with its relative `url()`s made absolute from `base`, so a logo next
 * to the CSS file is found from any window. The browser serialises every one as
 * `url("…")`. One to an element in the page (`url(#gradient)`) stays as it is.
 */
export function absoluteUrls(rule: string, base: string): string {
	return rule.replace(/url\("((?:[^"\\]|\\.)*)"\)/g, (whole, written: string) => {
		const url = written.replace(/\\(.)/g, '$1');
		if (url.startsWith('#')) return whole;
		try {
			return `url("${new URL(url, base).href}")`;
		} catch {
			return whole;
		}
	});
}

/**
 * The folder a file is in, as the address a window loads it from: `prefix` is
 * Obsidian's (`app://<id>/`), and on Windows the path starts with its drive,
 * `app://…/C:/…`, as `imageFile` in dither.ts reads it back.
 */
export function folderAddress(prefix: string, file: string): string {
	const parts = file.replace(/\\/g, '/').split('/').slice(0, -1);
	const path = parts.map((part) => encodeURIComponent(part).replace(/%3A/gi, ':')).join('/');
	return `${prefix}${path.replace(/^\//, '')}/`;
}
