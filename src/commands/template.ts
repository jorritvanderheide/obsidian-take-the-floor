// Which template a note's slides use, and its CSS, read before any window opens.
import { existsSync } from 'fs';
import { readFile } from 'fs/promises';
import { homedir } from 'os';
import { FileSystemAdapter, Platform, type TFile } from 'obsidian';
import { ExportError, settingPath } from 'obsidian-citation-core';
import { absoluteUrls, folderAddress, templateFor, type Template, type TemplateRules } from '../core/templates';
import { pickTemplate } from '../ui/template-picker';
import type { Context } from '../context';

const SETTINGS = 'Settings → Take the Floor → Templates';

/**
 * The template for a note's slides, or null in it for your theme alone. Null
 * when you backed out of choosing. With `ask` false, as in the preview, nothing
 * is asked or written, and a note that doesn't name a template shows in your theme.
 *
 * A template you pick is written into the note's `presentation` property, after
 * its file has been read, so a template that can't be used is never saved.
 */
export async function templateOf(context: Context, file: TFile, ask: boolean): Promise<{ template: TemplateRules | null } | null> {
	const { app, settings } = context;
	const choice = templateFor(app.metadataCache.getFileCache(file)?.frontmatter?.presentation, settings.templates);
	if (choice.kind === 'use') return { template: choice.template && (await rulesOf(context, choice.template)) };
	if (choice.kind === 'unknown') {
		throw new ExportError(`${file.basename} asks for the template ${choice.name}, and there are no templates yet. Add one called ${choice.name} in ${SETTINGS}, or take the name out of the note's presentation property.`);
	}
	if (!ask) {
		if (choice.missing === null) return { template: null };
		throw new ExportError(`${file.basename} asks for the template ${choice.missing}, and there's no template by that name. Fix the name in the note's presentation property, or press Present to pick one.`);
	}
	const picked = await pickTemplate(app, settings.templates.filter((template) => template.name !== ''), choice.missing);
	if (picked === undefined) return null;
	if (picked === null) return { template: null };
	const template = await rulesOf(context, picked);
	await app.fileManager.processFrontMatter(file, (frontmatter: Record<string, unknown>) => {
		frontmatter.presentation = picked.name;
	});
	return { template };
}

/** A template's rules from its file, or why it can't be used. */
async function rulesOf(context: Context, template: Template): Promise<TemplateRules> {
	const adapter = context.app.vault.adapter;
	if (!(adapter instanceof FileSystemAdapter)) throw new ExportError('Presenting needs the desktop app.');
	if (template.css === '') throw new ExportError(`The template ${template.name} has no CSS file yet. Choose one in ${SETTINGS}.`);
	const path = settingPath(template.css, adapter.getBasePath(), homedir());
	if (!existsSync(path)) throw new ExportError(`There's no CSS file where the template ${template.name} says. Fix it in ${SETTINGS}. (${path})`);
	// The browser reads it, so the rules come out the way it understands them.
	const sheet = new CSSStyleSheet();
	sheet.replaceSync(await readFile(path, 'utf8'));
	const base = folderAddress(Platform.resourcePathPrefix, path);
	return { name: template.name, rules: Array.from(sheet.cssRules, (rule) => absoluteUrls(rule.cssText, base)) };
}
