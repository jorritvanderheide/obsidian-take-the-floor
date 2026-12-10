import { existsSync } from 'fs';
import { homedir } from 'os';
import { basename, join } from 'path';
import { FileSystemAdapter, Notice, PluginSettingTab, type App, type Setting, type SettingDefinitionItem } from 'obsidian';
import { bibliographyKind, bibliographyPaths, installedStyles, keyPropertyStatus, papersFolderStatus, stylePath } from 'obsidian-citation-core';
import { allScreens } from '../commands/placement';
import { screenList, type Screen } from '../core/screens';
import { loadSettings, type Settings } from '../core/settings';
import { sameFolder, templateFolderStatus, templatesIn } from '../core/templates';
import type TakeTheFloor from '../main';
import { pickStyle } from './style-picker';

export class SettingsTab extends PluginSettingTab {
	/** The screens that are on, as last asked: asking niri takes a moment, and the tab is built at once. */
	private screens: Screen[] = [];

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

	/** Ask again which screens are on, and build the tab with them. A failure lists only the screens marked before. */
	async refreshScreens(): Promise<void> {
		try {
			this.screens = await allScreens();
		} catch (error) {
			console.error(error);
			this.screens = [];
		}
		this.update();
	}

	/** Mark a screen as yours, or not. */
	private async markScreen(screen: { key: string; label: string }, yours: boolean): Promise<void> {
		const others = this.plugin.settings.yourScreens.filter((each) => each.key !== screen.key);
		this.plugin.settings = loadSettings({ ...this.plugin.settings, yourScreens: yours ? [...others, { key: screen.key, label: screen.label }] : others });
		await this.plugin.saveSettings();
		this.update();
	}

	private yourScreens(): SettingDefinitionItem {
		const list = screenList(this.screens, this.plugin.settings.yourScreens);
		return {
			type: 'group',
			heading: 'Screens',
			items: [
				{
					name: 'Your screens',
					desc:
						'Turn on the screens that are yours, like the monitor on your desk. When another screen is there too, such as a projector, the slides go to that one without asking. With only your screens, the slides go to one of them as before.' +
						(list.length === 0 ? ' Take the Floor sees no screens right now.' : ''),
				},
				...list.map((screen) =>
					screen.key === ''
						? { name: screen.label, desc: "Your system doesn't give this screen a name, so Take the Floor can't tell it from another one the same size, and can't remember it." }
						: {
								name: screen.label,
								desc: screen.connected ? 'Connected now.' : 'Not connected now. Turn it off to forget it.',
								render: (setting: Setting) => {
									setting.addToggle((toggle) => toggle.setValue(screen.yours).onChange((value) => void this.markScreen(screen, value)));
								},
							},
				),
			],
		};
	}

	/** A setting that must agree with something outside the plugin says when it does not: every bibliography that isn't there, or is of a kind no key is read from. */
	private bibliographyStatus(): string {
		const adapter = this.app.vault.adapter;
		if (!(adapter instanceof FileSystemAdapter)) return '';
		const problems: string[] = [];
		for (const path of bibliographyPaths(this.plugin.settings.bibliography, adapter.getBasePath(), homedir())) {
			if (!existsSync(path)) problems.push(` ⚠ There's no file at ${path}, so presenting stops until you fix or remove it.`);
			else if (bibliographyKind(path) === null) problems.push(` ⚠ Take the Floor reads .bib and CSL JSON (.json) files, so links to the papers in ${basename(path)} show as plain text. Export it from Zotero as Better BibTeX or CSL JSON.`);
		}
		return problems.join('');
	}

	private cslStatus(): string {
		const value = this.plugin.settings.csl;
		if (value === '') return '';
		const path = stylePath(value, homedir());
		return existsSync(path) ? '' : ` ⚠ There's no citation style at ${path}.`;
	}

	/** Which templates the folder holds, so you can see a file was found. */
	private templateStatus(): string {
		const folder = this.plugin.settings.templateFolder;
		const exists = this.app.vault.getAllFolders().some((each) => sameFolder(each.path, folder));
		const names = templatesIn(this.app.vault.getFiles().map((file) => file.path), folder).map((template) => template.name);
		return ` ${templateFolderStatus(folder, exists, names)}`;
	}

	/** Offer Zotero's installed styles by title, and put the one picked in the setting. */
	private async chooseStyle(): Promise<void> {
		const styles = await installedStyles(homedir());
		if (styles.length === 0) {
			new Notice(`There are no styles in ${join(homedir(), 'Zotero', 'styles')}. Install one in Zotero under Settings → Cite, or type the path to a .csl file under Citation style.`);
			return;
		}
		pickStyle(this.app, styles, (style) => void this.setControlValue('csl', style.name));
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
							'The .bib file that Better BibTeX’s auto-export keeps up to date, or a CSL JSON file. For more than one, like your own library and a group library, put each on a line of its own. A link to one of their keys, like [[marsh2024]], shows as a citation on your slide, and any other link as its text. A file can be in your vault, or outside it with a path starting with / or ~. Leave it empty to present without citations.' +
							this.bibliographyStatus(),
						control: { type: 'textarea', key: 'bibliography', placeholder: 'Literature/library.bib', rows: 2 },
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
					{
						name: 'Choose a citation style',
						desc: 'Pick one of the styles Zotero has installed, by its name, to fill in Citation style.',
						action: () => void this.chooseStyle(),
					},
				],
			},
			{
				type: 'group',
				heading: 'Templates',
				items: [
					{
						name: 'Template folder',
						desc: 'Each CSS file in this folder is a template for your slides. It uses the same class names as a CSS snippet, like .take-the-floor-stage. A note with presentation: conference in its properties uses Conference.css.' + this.templateStatus(),
						control: { type: 'folder', key: 'templateFolder', placeholder: 'Templates/Take the Floor' },
					},
				],
			},
			this.yourScreens(),
		];
	}
}
