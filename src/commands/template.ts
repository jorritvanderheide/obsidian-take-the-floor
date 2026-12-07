// Which template a note's slides use, and its CSS, read before any window opens.
import { readFile } from 'fs/promises';
import { FileSystemAdapter, getFrontMatterInfo, normalizePath, parseYaml, Platform, type App, type TFile } from 'obsidian';
import { ExportError } from 'obsidian-citation-core';
import { absoluteUrls, DEFAULT_TEMPLATE, folderAddress, templateFor, templatesIn, type Template, type TemplateRules } from '../core/templates';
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
	const choice = templateFor(app.metadataCache.getFileCache(file)?.frontmatter?.presentation, templates);
	if (choice.kind === 'use') return { template: choice.template && (await rulesOf(context, choice.template)) };
	if (choice.kind === 'unknown') {
		throw new ExportError(`${file.basename} asks for the template ${choice.name}, and your template folder has no CSS files yet. Add ${choice.name}.css to ${settings.templateFolder}, or take the name out of the note's presentation property.`);
	}
	if (!ask) {
		if (choice.missing === null) return { template: null };
		throw new ExportError(`${file.basename} asks for the template ${choice.missing}, and there's no template by that name. Fix the name in the note's presentation property, or press Present to pick one.`);
	}
	// The choice is written into the properties, which can't be done with a mistake in them,
	// and Obsidian reads no properties from such a note, which is why it's asked at all.
	if (!(await propertiesRead(app, file))) throw new ExportError(brokenProperties(file.basename));
	const picked = await pickTemplate(app, templates, choice.missing);
	if (picked === undefined) return null;
	if (picked === null) return { template: null };
	const template = await rulesOf(context, picked);
	await app.fileManager.processFrontMatter(file, (frontmatter: Record<string, unknown>) => {
		frontmatter.presentation = picked.name;
	});
	return { template };
}

/**
 * The template folder with the built-in template in it, when the folder isn't
 * there. Only then, so a template you deleted from it stays deleted.
 */
async function seed(app: App, folder: string): Promise<void> {
	const path = normalizePath(folder);
	if (app.vault.getAbstractFileByPath(path)) return;
	await app.vault.createFolder(path);
	await app.vault.create(normalizePath(`${folder}/${DEFAULT_TEMPLATE.file}`), DEFAULT_TEMPLATE.content);
}

/** Whether a note's properties are valid YAML, or it has none. */
async function propertiesRead(app: App, file: TFile): Promise<boolean> {
	const info = getFrontMatterInfo(await app.vault.read(file));
	if (!info.exists) return true;
	try {
		parseYaml(info.frontmatter);
		return true;
	} catch {
		return false;
	}
}

/** A template's rules from its file. */
async function rulesOf(context: Context, template: Template): Promise<TemplateRules> {
	const adapter = context.app.vault.adapter;
	if (!(adapter instanceof FileSystemAdapter)) throw new ExportError('Presenting needs the desktop app.');
	const path = adapter.getFullPath(template.css);
	// The browser reads it, so the rules come out the way it understands them.
	const sheet = new CSSStyleSheet();
	sheet.replaceSync(await readFile(path, 'utf8'));
	const base = folderAddress(Platform.resourcePathPrefix, path);
	return { name: template.name, rules: Array.from(sheet.cssRules, (rule) => absoluteUrls(rule.cssText, base)) };
}
