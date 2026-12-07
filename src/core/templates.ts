// Templates: a name and a CSS file, which a note picks with its `presentation`
// property. Which one a note gets, and how its CSS is kept to the slides.

export interface Template {
	/** What a note's `presentation` property says to use it. */
	name: string;
	/** The CSS file: a path relative to the vault, or an absolute one or one starting with `~`. */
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

/**
 * `presentation: true`, or no property, asks when there are templates. A name
 * is matched without minding capitals. A number counts as a name, since that's
 * how YAML reads `presentation: 2024`.
 */
export function templateFor(value: unknown, templates: Template[]): TemplateChoice {
	const named = templates.filter((template) => template.name !== '');
	const name = typeof value === 'string' || typeof value === 'number' ? String(value).trim() : '';
	if (name === '') return named.length > 0 ? { kind: 'ask', missing: null } : { kind: 'use', template: null };
	const found = named.find((template) => same(template.name, name));
	if (found) return { kind: 'use', template: found };
	return named.length > 0 ? { kind: 'ask', missing: name } : { kind: 'unknown', name };
}

/** What's wrong with a template's name, for the settings tab, or null when nothing is. */
export function nameProblem(name: string, index: number, templates: Template[]): string | null {
	if (name.trim() === '') return 'A template needs a name. You put it in a note’s presentation property to use the template.';
	if (same(name, 'true') || same(name, 'false')) return 'A template can’t be called true or false, because presentation: true already means a note is a presentation.';
	if (templates.some((other, i) => i !== index && same(other.name, name))) return `Another template is already called ${name.trim()}.`;
	return null;
}

/** A name for a new template that no other has yet. */
export function newName(templates: Template[]): string {
	for (let n = templates.length + 1; ; n++) {
		const name = `Template ${n}`;
		if (!templates.some((template) => same(template.name, name))) return name;
	}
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
