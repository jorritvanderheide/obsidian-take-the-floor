import { existsSync } from 'fs';
import { homedir } from 'os';
import { AbstractInputSuggest, FileSystemAdapter, PluginSettingTab, type App, type SettingDefinitionItem, type TFile } from 'obsidian';
import { keyPropertyStatus, papersFolderStatus, settingPath, stylePath } from 'obsidian-citation-core';
import { loadSettings, type Settings } from '../core/settings';
import { nameProblem, newName, type Template } from '../core/templates';
import type TakeTheFloor from '../main';

export class SettingsTab extends PluginSettingTab {
	constructor(
		app: App,
		private readonly plugin: TakeTheFloor,
	) {
		super(app, plugin);
	}

	getControlValue(key: string): unknown {
		return this.plugin.settings[key as keyof Settings];
	}

	/** Write a value back through the loader, so what is stored is what it would read. */
	async setControlValue(key: string, value: unknown): Promise<void> {
		this.plugin.settings = loadSettings({ ...this.plugin.settings, [key]: value });
		await this.plugin.saveSettings();
		this.update();
	}

	/**
	 * A change to one template, saved without building the tab again: that would
	 * take the cursor out of the field you're typing in.
	 */
	private async saveTemplate(index: number, change: Partial<Template>): Promise<void> {
		const templates = this.plugin.settings.templates.map((template, i) => (i === index ? { ...template, ...change } : template));
		this.plugin.settings = loadSettings({ ...this.plugin.settings, templates });
		await this.plugin.saveSettings();
	}

	/** A setting that must agree with something outside the plugin says when it does not. */
	private bibliographyStatus(): string {
		const value = this.plugin.settings.bibliography;
		const adapter = this.app.vault.adapter;
		if (value === '' || !(adapter instanceof FileSystemAdapter)) return '';
		const path = settingPath(value, adapter.getBasePath(), homedir());
		return existsSync(path) ? '' : ` ⚠ There's no file at ${path}, so presenting stops until you fix or clear this.`;
	}

	private cslStatus(): string {
		const value = this.plugin.settings.csl;
		if (value === '') return '';
		const path = stylePath(value, homedir());
		return existsSync(path) ? '' : ` ⚠ There's no citation style at ${path}.`;
	}

	/** What a template's row says: what's wrong with it, or how a note uses it. */
	private templateStatus(index: number): string {
		const template = this.plugin.settings.templates[index];
		if (!template) return '';
		const problem = nameProblem(template.name, index, this.plugin.settings.templates);
		if (problem) return `⚠ ${problem}`;
		if (template.css === '') return '⚠ Choose its CSS file. Until then, a note with this template can’t be presented.';
		const adapter = this.app.vault.adapter;
		if (adapter instanceof FileSystemAdapter) {
			const path = settingPath(template.css, adapter.getBasePath(), homedir());
			if (!existsSync(path)) return `⚠ There's no file at ${path}, so a note with this template can't be presented until you fix this.`;
		}
		return `A note with presentation: ${template.name} in its properties uses this template.`;
	}

	private papersStatus(): string {
		const folder = this.plugin.settings.literatureFolder;
		if (folder === '') return '';
		const status = papersFolderStatus(this.app.vault.getMarkdownFiles().map((file) => file.path), folder);
		return status === null ? '' : ` ⚠ ${status}`;
	}

	// Said without a warning sign: naming paper notes for their keys works
	// without the property, and someone who does is not doing it wrong.
	private keyStatus(): string {
		const property = this.plugin.settings.keyProperty;
		if (property === '') return '';
		const status = keyPropertyStatus(this.app.vault.getMarkdownFiles().map((file) => this.app.metadataCache.getFileCache(file)?.frontmatter), property);
		return status === null ? '' : ` ${status}`;
	}

	getSettingDefinitions(): SettingDefinitionItem[] {
		return [
			{
				type: 'group',
				heading: 'Pandoc',
				items: [
					{
						name: 'Pandoc',
						desc: "If you installed pandoc, this can usually stay pandoc. If Take the Floor doesn't find it, give its full path. Without pandoc installed, Take the Floor offers to download a copy that runs inside Obsidian.",
						control: { type: 'text', key: 'pandocPath', placeholder: 'pandoc' },
					},
				],
			},
			{
				type: 'group',
				heading: 'Citations',
				items: [
					{
						name: 'Bibliography',
						desc:
							'The .bib file that Better BibTeX’s auto-export keeps up to date. A link to one of its keys, like [[marsh2024]], shows as a citation on your slide, and any other link as its text. The file can be in your vault, or outside it with a path starting with / or ~. Leave it empty to present without citations.' +
							this.bibliographyStatus(),
						control: { type: 'text', key: 'bibliography', placeholder: 'Literature/library.bib' },
					},
					{
						name: 'Papers folder',
						desc: "The folder with your paper notes. Before you present, Take the Floor lists every link to a paper note whose key isn't in your bibliography, because it would show as plain text." + this.papersStatus(),
						control: { type: 'folder', key: 'literatureFolder', placeholder: 'Literature' },
					},
					{
						name: 'Citation key property',
						desc: 'The property that holds a paper note’s citation key. A link to a note with one cites that key, whatever the note is called. When Better BibTeX changes a key, your links keep working once the property has the new one. Paper Trail writes citekey.' + this.keyStatus(),
						control: { type: 'text', key: 'keyProperty', placeholder: 'citekey' },
					},
					{
						name: 'Citation style',
						desc: 'The name of a style Zotero has installed, such as apa or ieee, or the path to a .csl file. Leave it empty for Chicago author-date.' + this.cslStatus(),
						control: { type: 'text', key: 'csl', placeholder: 'Chicago author-date' },
					},
				],
			},
			this.templates(),
		];
	}

	/**
	 * Every handler reads the templates when it runs: a name or file typed since
	 * the list was built is saved without building it again, and the list from
	 * then would undo it.
	 */
	private templates(): SettingDefinitionItem {
		const current = () => this.plugin.settings.templates;
		return {
			type: 'list',
			heading: 'Templates',
			emptyState:
				'No templates yet, so every talk looks like your theme. A template is a CSS file in your vault, with the same names as a CSS snippet, for the slides of the talks that use it. Add one with the + button.',
			addItem: { name: 'Add template', action: () => void this.setControlValue('templates', [...current(), { name: newName(current()), css: '' }]) },
			onDelete: (index) => void this.setControlValue('templates', current().filter((_, i) => i !== index)),
			onReorder: (from, to) => {
				const reordered = [...current()];
				reordered.splice(to, 0, ...reordered.splice(from, 1));
				void this.setControlValue('templates', reordered);
			},
			items: current().map(({ name }, index) => ({
				name,
				render: (setting) => {
					const template = current()[index] ?? { name: '', css: '' };
					setting.setName(template.name || 'Template without a name');
					setting.setDesc(this.templateStatus(index));
					setting.addText((text) =>
						text
							.setPlaceholder('Name')
							.setValue(template.name)
							.onChange(async (value) => {
								const problem = nameProblem(value, index, current());
								// A name that can't be used isn't saved, so the one before keeps working.
								if (problem !== null) {
									setting.setDesc(`⚠ ${problem}`);
									return;
								}
								await this.saveTemplate(index, { name: value });
								setting.setName(value.trim());
								setting.setDesc(this.templateStatus(index));
							}),
					);
					setting.addText((text) => {
						const save = async (value: string) => {
							await this.saveTemplate(index, { css: value });
							setting.setDesc(this.templateStatus(index));
						};
						text.setPlaceholder('Templates/Conference.css').setValue(template.css).onChange(save);
						const suggest = new CssFileSuggest(this.app, text.inputEl).onSelect((file) => {
							text.setValue(file.path);
							suggest.close();
							void save(file.path);
						});
					});
				},
			})),
		};
	}
}

/** The CSS files in the vault, for a template's file. */
class CssFileSuggest extends AbstractInputSuggest<TFile> {
	protected getSuggestions(query: string): TFile[] {
		const lower = query.toLowerCase();
		return this.app.vault.getFiles().filter((file) => file.extension === 'css' && file.path.toLowerCase().includes(lower));
	}

	renderSuggestion(file: TFile, el: HTMLElement): void {
		el.setText(file.path);
	}
}
