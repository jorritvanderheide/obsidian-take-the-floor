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
	name: string;
	rules: string[];
}

/**
 * What to do about a note's template, from its `presentation` property:
 * - `use`: this one, or null for the theme alone.
 * - `ask`: there are templates and the note doesn't name one of them. `missing` is
 *   the name it gave, if any, so the picker can say it's not there.
 * - `unknown`: the note names a template and there are none at all.
 */
export type TemplateChoice = { kind: 'use'; template: Template | null } | { kind: 'ask'; missing: string | null } | { kind: 'unknown'; name: string };

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** What every path in `folder` starts with, without minding slashes around it: nothing for the vault itself. */
function folderPrefix(folder: string): string {
	const base = folder.replace(/^\/+|\/+$/g, '');
	return base === '' ? '' : `${base}/`;
}

/** Whether `path` is the folder itself or anything in it, so a change there can change which templates there are. */
export function inFolder(path: string, folder: string): boolean {
	const prefix = folderPrefix(folder);
	return `${path}/`.startsWith(prefix);
}

/**
 * The templates in `folder`, from the paths of the vault's files: each CSS file
 * directly in it, sorted by name. `true.css` and `false.css` are left out,
 * because `presentation: true` already means a note is a presentation. Of two
 * files whose names differ only in capitals, the first is used.
 */
export function templatesIn(paths: string[], folder: string): Template[] {
	const prefix = folderPrefix(folder);
	const found: Template[] = [];
	for (const css of paths) {
		if (!css.startsWith(prefix)) continue;
		const name = /^([^/]+)\.css$/i.exec(css.slice(prefix.length))?.[1]?.trim() ?? '';
		if (name === '' || same(name, 'true') || same(name, 'false')) continue;
		found.push({ name, css });
	}
	found.sort((a, b) => a.name.localeCompare(b.name) || a.css.localeCompare(b.css));
	return found.filter((template, i) => !found.slice(0, i).some((other) => same(other.name, template.name)));
}

/**
 * `presentation: true`, or no property, asks when there are templates. A name
 * is matched without minding capitals. A number counts as a name, since that's
 * how YAML reads `presentation: 2024`.
 */
export function templateFor(value: unknown, templates: Template[]): TemplateChoice {
	const name = typeof value === 'string' || typeof value === 'number' ? String(value).trim() : '';
	if (name === '') return templates.length > 0 ? { kind: 'ask', missing: null } : { kind: 'use', template: null };
	const found = templates.find((template) => same(template.name, name));
	if (found) return { kind: 'use', template: found };
	return templates.length > 0 ? { kind: 'ask', missing: name } : { kind: 'unknown', name };
}

/** Kept at the top: they name something for the whole window, and inside a style rule they'd be dropped. */
const WINDOW_WIDE = /^@(?:font-face|keyframes|property|counter-style|font-feature-values|font-palette-values)\b/i;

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
