// Settings are addresses, not opinions: where pandoc is, which bibliography,
// which style, which folder holds the templates, and which screens are yours.
// How a note becomes a slideshow is the product and stays in code.

import { ANOTHER_STYLE } from 'obsidian-citation-core';
import type { YourScreen } from './screens';

/**
 * Stamped on every save, and bumped when a saved key is renamed or its meaning
 * changes. Here from the start because it is the one thing that cannot be added
 * afterwards: by then the data is already on disk unlabelled.
 */
export const SETTINGS_VERSION = 1;

export interface Settings {
	version: number;
	/** The pandoc executable: `pandoc`, found on the PATH, or a full path. */
	pandocPath: string;
	/**
	 * The `.bib` file that decides which wikilinks are citations, kept current
	 * by Better BibTeX's auto-export: a path relative to the vault, or an
	 * absolute one or one starting with `~` outside it. Empty presents without
	 * citations: every wikilink becomes its words.
	 */
	bibliography: string;
	/** The frontmatter property holding a paper note's citation key, as Paper Trail writes it. */
	keyProperty: string;
	/**
	 * Citation style: the name of one Zotero has installed (`apa`), from the
	 * list in the settings tab, or a path saved before it was a list. Empty is
	 * pandoc's built-in Chicago author-date.
	 */
	csl: string;
	/** The folder in the vault whose CSS files are the templates, each named after its file. A note picks one with its `presentation` property. */
	templateFolder: string;
	/** The screens you marked as yours, which the slides leave alone while another screen is there. */
	yourScreens: YourScreen[];
}

export const DEFAULT_SETTINGS: Settings = {
	version: SETTINGS_VERSION,
	pandocPath: 'pandoc',
	bibliography: '',
	keyProperty: 'citekey',
	csl: '',
	templateFolder: 'Templates/Take the Floor',
	yourScreens: [],
};

function text(value: unknown): string | undefined {
	return typeof value === 'string' ? value.trim() : undefined;
}

/** Every screen saved as yours with a key, each once. One without a name gets its key as its name. */
function yourScreens(value: unknown): YourScreen[] {
	if (!Array.isArray(value)) return [];
	const screens = value.flatMap((item: unknown) => {
		if (typeof item !== 'object' || item === null) return [];
		const key = text((item as Record<string, unknown>).key);
		if (!key) return [];
		return [{ key, label: text((item as Record<string, unknown>).label) || key }];
	});
	return screens.filter((screen, i) => screens.findIndex((other) => other.key === screen.key) === i);
}

/**
 * Settings from whatever was saved, built fresh from the names known here so a
 * key nothing reads any more is dropped: 0.3's `literatureFolder` goes the
 * first time it saves.
 *
 * Trimmed, because a stray space in a path is a silent miss. A blanked address
 * falls back to its default rather than pointing at nothing, except where empty
 * is an answer: no bibliography, and the built-in style.
 */
export function loadSettings(data: unknown): Settings {
	const saved = (data ?? {}) as Record<string, unknown>;
	const address = (key: 'pandocPath' | 'keyProperty' | 'templateFolder') => text(saved[key]) || DEFAULT_SETTINGS[key];
	const optional = (key: 'bibliography' | 'csl') => text(saved[key]) ?? DEFAULT_SETTINGS[key];

	return {
		version: SETTINGS_VERSION,
		pandocPath: address('pandocPath'),
		bibliography: optional('bibliography'),
		keyProperty: address('keyProperty'),
		// The list's Another .csl file… is a question, never a style.
		csl: optional('csl') === ANOTHER_STYLE ? DEFAULT_SETTINGS.csl : optional('csl'),
		templateFolder: address('templateFolder'),
		yourScreens: yourScreens(saved.yourScreens),
	};
}
