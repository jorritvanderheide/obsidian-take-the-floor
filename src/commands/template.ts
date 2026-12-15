// Which template a note's slides use, and its CSS, read before any window opens.
import { readFile } from 'fs/promises';
import { FileSystemAdapter, normalizePath, parseYaml, Platform, type App, type TFile } from 'obsidian';
import { ExportError, noteText, splitFrontmatter } from 'obsidian-citation-core';
import { absoluteUrls, DEFAULT_TEMPLATE, folderAddress, hiddenFolder, missingTemplate, templateFor, THEME, writtenName, templatesIn, type Template, type TemplateRules } from '../core/templates';
import { pickTemplate } from '../ui/template-picker';
import { brokenProperties } from './render';
import type { Context } from '../context';

/**
 * The template for a note's slides, or null in it for your theme alone. Null
 * when you backed out of choosing. With `ask` false, as in the preview, nothing
 * is asked or written, and a note that doesn't name a template shows in your theme.
 *
 * A template you pick is written into the note's `presentation` property, after
 * its file has been read, so a template that can't be used is never saved. When
 * you present or export and the template folder isn't there, it's made first,
 * with the built-in template in it.
 */
export async function templateOf(context: Context, file: TFile, ask: boolean): Promise<{ template: TemplateRules | null } | null> {
	const { app, settings } = context;
	if (ask) await seed(app, settings.templateFolder);
	const templates = templatesIn(app.vault.getFiles().map((each) => each.path), settings.templateFolder);
	// The choice is written into the properties, which can't be done with a mistake in them.
	const properties = await propertiesOf(app, file);
	if (properties === null) throw new ExportError(brokenProperties(file.basename));
	const choice = templateFor(properties.presentation, templates, ask);
	if (choice.kind === 'use') return { template: choice.template && (await rulesOf(context, choice.template)) };
	if (choice.kind === 'unknown') throw new ExportError(missingTemplate(file.basename, choice.name, settings.templateFolder, templates.length));
	const picked = await pickTemplate(app, templates, choice.missing);
	if (picked === undefined) return null;
	// Your theme is saved too, so that note isn't asked again.
	const template = picked && (await rulesOf(context, picked));
	await app.fileManager.processFrontMatter(file, (frontmatter: Record<string, unknown>) => {
		frontmatter.presentation = picked ? writtenName(picked) : THEME;
	});
	return { template };
}

/**
 * The template folder with the built-in template in it, when the folder isn't
 * there. Only then, so a template you deleted from it stays deleted. Asked of
 * the disk, which also knows a folder Obsidian's list doesn't, such as one
 * written with other capitals on a disk that ignores them. Nothing is written
 * in a folder Obsidian doesn't show, where the template couldn't be found.
 */
async function seed(app: App, folder: string): Promise<void> {
	const path = normalizePath(folder);
	if (hiddenFolder(path) || (await app.vault.adapter.exists(path))) return;
	const file = normalizePath(`${folder}/${DEFAULT_TEMPLATE.file}`);
	try {
		await app.vault.createFolder(path);
		await app.vault.create(file, DEFAULT_TEMPLATE.content);
	} catch (error) {
		// Not a bug: that part of the vault can't be written to.
		const why = error instanceof Error ? error.message : String(error);
		throw new ExportError(`Take the Floor couldn't make your template folder with ${DEFAULT_TEMPLATE.file} in it. Check that you can write to your vault there, or choose another folder in Settings → Take the Floor → Template folder. (${file}: ${why})`);
	}
}

/**
 * A note's properties, or null when they aren't valid YAML. From the editor when
 * the note is open there, as `renderTalk` reads it, since Obsidian's cache can
 * be a moment behind what you just typed. Found by the core's
 * `splitFrontmatter`, as the slides find them, so the two never disagree on
 * where the properties are.
 */
async function propertiesOf(app: App, file: TFile): Promise<Record<string, unknown> | null> {
	const { yaml } = splitFrontmatter(await noteText(app, file));
	if (yaml === null) return {};
	try {
		const parsed: unknown = parseYaml(yaml);
		return typeof parsed === 'object' && parsed !== null ? (parsed as Record<string, unknown>) : {};
	} catch {
		return null;
	}
}

/** A template's rules from its file. */
async function rulesOf(context: Context, template: Template): Promise<TemplateRules> {
	const adapter = context.app.vault.adapter;
	if (!(adapter instanceof FileSystemAdapter)) throw new ExportError('Presenting needs the desktop app.');
	const path = adapter.getFullPath(template.css);
	// The browser reads it, so the rules come out the way it understands them.
	const sheet = new CSSStyleSheet();
	let css: string;
	try {
		css = await readFile(path, 'utf8');
	} catch (error) {
		// Not a bug: the file is locked, can't be read, or is a folder.
		const why = error instanceof Error ? error.message : String(error);
		throw new ExportError(`Take the Floor couldn't read the template ${template.name}. Check that you can open its CSS file, or pick another template in the note's presentation property. (${path}: ${why})`);
	}
	sheet.replaceSync(css);
	const base = folderAddress(Platform.resourcePathPrefix, path);
	return { rules: Array.from(sheet.cssRules, (rule) => absoluteUrls(rule.cssText, base)) };
}
