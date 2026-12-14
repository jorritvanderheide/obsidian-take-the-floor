// A note as a talk: read it, run pandoc, and pair the slides with the notes.
import { existsSync } from 'fs';
import { readFile } from 'fs/promises';
import { homedir } from 'os';
import path, { basename, dirname, join } from 'path';
import { FileSystemAdapter, MarkdownView, Notice, parseYaml, type TFile } from 'obsidian';
import {
	bibEntries,
	checkArgs,
	ExportError,
	isBibFile,
	lineBreaks,
	lostCitations,
	missingBibliography,
	missingStyle,
	nearKey,
	noteStyle,
	pandocFor,
	prepare,
	runCheck,
	settingPath,
	stylePath,
	withFiles,
	type Lost,
	type Vault,
} from 'obsidian-citation-core';
import slidesFilter from '../../pandoc/slides.lua';
import { slideArgs, slideMetadata, slidesOf } from '../core/slides';
import { withNotes, type Slide } from '../core/talk';
import { confirm } from '../ui/confirm';
import type { Context } from '../context';

/** Where the settings are, for the core's messages about pandoc and the style. */
export const SETTINGS = 'Settings → Take the Floor';

/** What to say about a note whose properties aren't valid YAML. */
export function brokenProperties(name: string): string {
	return `The properties of ${name} have a mistake in them, so Take the Floor can't present it. Open the note in source mode, where Obsidian shows what's wrong.`;
}

/** What rendering may stop and ask you. A preview that updates as you type asks nothing. */
export interface Asks {
	/** Whether to list citations about to be lost, and to pass on what pandoc says. */
	missing: boolean;
	/** The button that goes ahead with lost citations. */
	anyway?: string;
}

/**
 * The slides of a note, or null when you decided against it. Everything that
 * can go wrong goes wrong here, before a window opens in front of anybody.
 */
export async function renderTalk(context: Context, file: TFile, asks: Asks = { missing: true }): Promise<Slide[] | null> {
	const { app, settings } = context;
	const adapter = app.vault.adapter;
	if (!(adapter instanceof FileSystemAdapter)) throw new ExportError('Presenting needs the desktop app.');
	const vault = adapter.getBasePath();
	const home = homedir();

	const bibliography = settings.bibliography ? settingPath(settings.bibliography, vault, home) : null;
	if (bibliography !== null && !isBibFile(bibliography)) {
		throw new ExportError(`Take the Floor reads a .bib file, and ${basename(bibliography)} isn't one, so no link would become a citation. Point Settings → Take the Floor → Bibliography at Better BibTeX's .bib export.`);
	}
	if (bibliography !== null && !existsSync(bibliography)) throw new ExportError(missingBibliography(bibliography, 'present'));
	const csl = settings.csl ? stylePath(settings.csl, vault, home) : null;
	if (csl && !existsSync(csl)) throw new ExportError(missingStyle(csl, SETTINGS));

	const pandoc = await pandocFor(settings.pandocPath, vault, SETTINGS);
	// Every time, for a pandoc that turns some citations into text.
	if (pandoc.notice && asks.missing) new Notice(pandoc.notice, 0);

	// The editor rather than the file when the note is open, since the file can
	// be a couple of seconds behind what you just typed.
	const view = app.workspace.getActiveViewOfType(MarkdownView);
	const text = view?.file === file ? view.editor.getValue() : await app.vault.read(file);
	const deck = slidesOf(text);
	const lookup: Vault = {
		resolve: (linkpath) => {
			const dest = app.metadataCache.getFirstLinkpathDest(linkpath, file.path);
			if (!dest) return null;
			// As the window that shows it finds it: pandoc only passes this along.
			return { path: dest.path, file: app.vault.getResourcePath(dest), frontmatter: app.metadataCache.getFileCache(dest)?.frontmatter };
		},
		parseYaml: (yaml) => {
			try {
				return parseYaml(yaml) as unknown;
			} catch {
				throw new ExportError(brokenProperties(file.basename));
			}
		},
	};
	const notes = csl !== null && noteStyle(await readFile(csl, 'utf8'));
	const prepared = prepare(deck.text, lookup, {
		keyProperty: settings.keyProperty,
		// Every heading stays on its slide, at its level.
		title: false,
		metadata: (frontmatter, title) => slideMetadata(frontmatter, title, file.basename, notes),
	});

	let appConfig: unknown = null;
	try {
		appConfig = JSON.parse(await adapter.read(`${app.vault.configDir}/app.json`));
	} catch {
		// No app.json, or one that does not parse: Obsidian's defaults.
	}
	const reading = {
		bibliography,
		resourcePath: [vault, dirname(adapter.getFullPath(file.path))].join(path.delimiter),
		hardLineBreaks: lineBreaks(appConfig),
	};
	// The keys, for the filter, read here: in Lua it would open the file by its
	// bytes, which on Windows can miss one under a user folder like Jörg's.
	let keys: string[] | undefined;
	if (bibliography !== null) {
		try {
			keys = bibEntries(await readFile(bibliography, 'utf8')).map((entry) => entry.key);
		} catch {
			throw new ExportError(`Take the Floor couldn't read the bibliography at ${bibliography}. Check that the file is there and that you can open it.`);
		}
	}
	const progress = asks.missing ? new Notice('Getting your slides ready…', 0) : null;
	// One folder of pandoc's files for the check and the slides. Without Open
	// Sans, which is for a PDF from LaTeX: the slides are HTML, and their PDF
	// is printed from them.
	let rendered: { warnings: string; html: string } | null;
	try {
		rendered = await withFiles({ ...prepared, bibliographyKeys: keys }, { 'slides.lua': slidesFilter }, async (files) => {
			// The citations about to come out as plain text, as the filter itself
			// reports them. Asked for only when they're worth a word.
			if (asks.missing && bibliography !== null) {
				const report = await runCheck(pandoc, checkArgs({ ...files, ...reading, extra: [], output: files.checked }), prepared.markdown, files.checked);
				const lost = lostCitations(report, prepared.linkOf);
				const count = lost.papers.length + lost.unresolved.length;
				if (count > 0) {
					progress?.hide();
					if (!(await confirmMissing(context, lost, count, report.keys, basename(bibliography), asks.anyway ?? 'Present anyway'))) return null;
				}
			}
			const output = join(files.folder, 'slideshow.html');
			const warnings = await pandoc.run(slideArgs({ ...files, ...reading, slides: files['slides.lua'], csl, output }), prepared.markdown);
			return { warnings, html: await readFile(output, 'utf8') };
		}, { fonts: false });
	} finally {
		progress?.hide();
	}
	if (rendered === null) return null;
	const { warnings, html } = rendered;
	if (warnings && asks.missing) new Notice(warnings, 10000);

	const page = new DOMParser().parseFromString(html, 'text/html');
	const made = Array.from(page.body.querySelectorAll(':scope > .slide')).map((slide) => ({ html: slide.outerHTML, closing: slide.classList.contains('references') }));
	const slides = withNotes(made, deck.notes);
	if (slides === null) {
		throw new ExportError(`Take the Floor found ${deck.notes.length} slides in ${file.basename}, and pandoc made a different number, so your notes could show over the wrong slide. This usually means a line of --- inside an HTML block, which can't end a slide. Move it out of the block. If there's none, this is a bug: please open an issue with the note.`);
	}
	return slides;
}

/** The citations about to be lost, each with the key it most likely became, and a way to go on anyway. */
function confirmMissing(context: Context, missing: Lost, count: number, keys: string[], bib: string, anyway: string): Promise<boolean> {
	const one = (list: string[]) => list.length === 1;
	const list = (el: HTMLElement, missingKeys: string[]) => {
		const ul = el.createEl('ul');
		for (const key of missingKeys) {
			const li = ul.createEl('li');
			li.createEl('code', { text: key });
			const near = nearKey(key, keys);
			if (near !== null) {
				li.appendText(' (did you mean ');
				li.createEl('code', { text: near });
				li.appendText('?)');
			}
		}
	};
	return confirm(
		context.app,
		count === 1 ? "A link isn't in the bibliography" : `${count} links aren't in the bibliography`,
		(el) => {
			if (missing.papers.length > 0) {
				el.createEl('p', {
					text: one(missing.papers)
						? `This links to a paper that ${bib} doesn't have, so it'll show as plain text instead of a citation:`
						: `These link to papers that ${bib} doesn't have, so they'll show as plain text instead of citations:`,
				});
				list(el, missing.papers);
				el.createEl('p', {
					text: "Usually Better BibTeX changed the key, or its auto-export hasn't run since you added the paper.",
				});
			}
			if (missing.unresolved.length > 0) {
				el.createEl('p', {
					text: one(missing.unresolved)
						? `This doesn't link to a note, and ${bib} has no key by its name either. It'll show as plain text:`
						: `These don't link to a note, and ${bib} has no keys by their names either. They'll show as plain text:`,
				});
				list(el, missing.unresolved);
				el.createEl('p', {
					text: "A paper you cited by its key before Better BibTeX's auto-export added it ends up here. So does a link to a note you haven't written yet, when its name is one word.",
				});
			}
		},
		anyway,
	);
}
