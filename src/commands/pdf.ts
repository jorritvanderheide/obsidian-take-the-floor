// A note's slides as a PDF, one to a page, for sending round or for a room where
// the laptop can't connect. It needs nothing but Obsidian: no LaTeX.
import { existsSync, realpathSync } from 'fs';
import { writeFile } from 'fs/promises';
import { basename, dirname } from 'path';
import { remote, shell } from 'electron';
import { FileSystemAdapter, Notice, type TFile } from 'obsidian';
import { ExportError, insideVault, withExtension } from 'obsidian-citation-core';
import { fitMessage, type Fits, type Slide } from '../core/talk';
import { urlsIn, type TemplateRules } from '../core/templates';
import { applyTemplate, createStage, fontsLoaded, picturesLoaded, putOnStage, slidesFit, stageFit } from '../ui/stage';
import type { Context } from '../context';
import { confirm } from '../ui/confirm';
import { renderTalk } from './render';
import { templateOf } from './template';

/** A slide's 1920 by 1080 pixels, in inches. Given here because `@page` in the stylesheet would change the page of every note Obsidian's own Export to PDF makes. */
const PAGE = { width: 20, height: 11.25 };

export async function exportPdf(context: Context, file: TFile): Promise<void> {
	const adapter = context.app.vault.adapter;
	if (!(adapter instanceof FileSystemAdapter)) throw new ExportError('Exporting needs the desktop app.');

	const chosen = await templateOf(context, file, true);
	if (chosen === null) return;
	const slides = await renderTalk(context, file, { missing: true, verb: 'Export' });
	if (slides === null) return;

	const answer = await remote.dialog.showSaveDialog({
		defaultPath: `${file.basename}.pdf`,
		filters: [{ name: 'PDF', extensions: ['pdf'] }],
		properties: ['showOverwriteConfirmation'],
	});
	if (answer.canceled || !answer.filePath) return;
	const output = withExtension(answer.filePath, 'pdf');
	// Nothing is written in the vault, as with Due Credit's exports.
	if (insideVault(adapter.getBasePath(), output, realpathSync)) {
		throw new ExportError(`${output} is inside your vault. Take the Floor doesn't save exports there. Please save it somewhere outside the vault.`);
	}
	// The dialog asked about replacing the name as typed, not this one.
	if (output !== answer.filePath && existsSync(output) && !(await confirmReplace(context, output))) return;

	const progress = new Notice(`Exporting ${basename(output)}…`, 0);
	let fits: Fits;
	try {
		fits = await measured(slides, chosen.template);
		const pdf = await printed(slides, chosen.template);
		try {
			await writeFile(output, pdf);
		} catch (error) {
			// Not a bug: another program has the file, or the folder can't be written to.
			const why = error instanceof Error ? error.message : String(error);
			throw new ExportError(`Take the Floor couldn't save ${basename(output)}. Close it if another program has it open, or pick another folder. (${why})`);
		}
	} finally {
		progress.hide();
	}
	exported(output, fitMessage(fits));
}

/** How the slides fit, in the template they're printed in. */
async function measured(slides: Slide[], template: TemplateRules | null): Promise<Fits> {
	const parent = activeDocument.body.createDiv();
	const untemplate = applyTemplate(parent, template);
	try {
		return await slidesFit(parent, slides);
	} finally {
		untemplate();
		parent.remove();
	}
}

/** The slides as PDF bytes, printed from this window with everything else hidden. */
async function printed(slides: Slide[], template: TemplateRules | null): Promise<Uint8Array> {
	// Obsidian's print styles hide everything on the body without this class.
	// Laid out out of sight while they're made ready, so a photo has a size to be dithered at.
	const sheets = document.body.createDiv({ cls: 'print take-the-floor-print take-the-floor-preparing' });
	const untemplate = applyTemplate(sheets, template);
	try {
		for (const slide of slides) {
			const stage = createStage(sheets);
			// Dithered before printing: a PDF keeps what's on the page at that moment.
			await putOnStage(stage, slide.html, false);
			await stageFit(stage);
		}
		// What a template loads itself, its pictures and fonts, is only drawn once it's there.
		await picturesLoaded(urlsIn(template?.rules ?? []));
		sheets.removeClass('take-the-floor-preparing');
		await fontsLoaded(sheets);
		return await remote.getCurrentWebContents().printToPDF({ printBackground: true, pageSize: PAGE, margins: { top: 0, bottom: 0, left: 0, right: 0 } });
	} finally {
		untemplate();
		sheets.remove();
	}
}

/** Say where the file went, with a way to open it, and what didn't fit. */
function exported(output: string, warning: string): void {
	const fragment = createFragment((el) => {
		el.createDiv({ text: `Exported ${basename(output)}` });
		const actions = el.createDiv();
		actions.createEl('a', { text: 'Open', href: '#' }).addEventListener('click', () => void shell.openPath(output));
		actions.appendText(' · ');
		actions.createEl('a', { text: 'Show in folder', href: '#' }).addEventListener('click', () => shell.showItemInFolder(output));
		if (warning) el.createDiv({ text: warning });
	});
	new Notice(fragment, warning ? 0 : 10000);
}

/** Whether to replace a file the save dialog didn't ask about, because `.pdf` was added to the name typed. */
function confirmReplace(context: Context, output: string): Promise<boolean> {
	return confirm(
		context.app,
		`Replace ${basename(output)}?`,
		(el) => el.createEl('p', { text: `There's already a file with that name in ${dirname(output)}, and the export would replace it.` }),
		'Replace',
	);
}
