import { existsSync } from 'fs';
import { readFile } from 'fs/promises';
import { homedir } from 'os';
import { basename, join } from 'path';
import { remote } from 'electron';
import { debounce, FileSystemAdapter, PluginSettingTab, type App, type Setting, type SettingDefinitionItem } from 'obsidian';
import { bibEntries, installedStyles, isBibFile, keyPropertyStatus, missingBibliography, pandocFor, settingPath, styleChoices, stylePath, type Style, ANOTHER_STYLE } from 'obsidian-citation-core';
import { allScreens } from '../commands/placement';
import { SETTINGS } from '../commands/render';
import { screenList, type Screen } from '../core/screens';
import { DEFAULT_SETTINGS, loadSettings, type Settings } from '../core/settings';
import { sameFolder, templateFolderStatus, templatesIn } from '../core/templates';
import type TakeTheFloor from '../main';

/**
 * What the tab says about the world outside the plugin, under the setting it
 * concerns, each with the space before it, or empty when there's nothing to
 * say. Worked out together (`look`), so nothing in it is older than the rest.
 */
interface Status {
	pandoc: string;
	bibliography: string;
	keyProperty: string;
	styles: Style[];
	csl: string;
}

const NOTHING: Status = { pandoc: '', bibliography: '', keyProperty: '', styles: [], csl: '' };

export class SettingsTab extends PluginSettingTab {
	/** The screens that are on, as last asked: asking niri takes a moment, and the tab is built at once. */
	private screens: Screen[] = [];
	private status: Status = NOTHING;
	/** The latest `refresh`, so an earlier one that finishes later doesn't show what it found. */
	private looking = 0;

	constructor(
		app: App,
		private readonly plugin: TakeTheFloor,
	) {
		super(app, plugin);
	}

	getControlValue(key: string): unknown {
		return this.plugin.settings[key as keyof Settings];
	}

	/** Write a value back through the loader, so what is stored is what it would read, and look again. */
	async setControlValue(key: string, picked: unknown): Promise<void> {
		let value = picked;
		// Another .csl file: the one you pick, or the style as it was when you cancel.
		if (key === 'csl' && value === ANOTHER_STYLE) {
			const file = await pickStyleFile();
			if (file === null) {
				this.update();
				return;
			}
			value = file;
		}
		this.plugin.settings = loadSettings({ ...this.plugin.settings, [key]: value });
		await this.plugin.saveSettings();
		this.update();
		this.refreshSoon();
	}

	/**
	 * Look at everything the tab says something about, pandoc, the bibliography,
	 * Zotero's styles and the notes' key property, and show it. When Obsidian
	 * has read the vault, after a setting changes, and when the tab closes, so
	 * it's as things are the next time it opens: opening it builds nothing. It
	 * runs pandoc, so not on every rebuild.
	 */
	async refresh(): Promise<void> {
		const run = ++this.looking;
		const status = await this.look();
		if (run !== this.looking) return;
		this.status = status;
		this.update();
	}

	/** `refresh`, once typing in a setting has stopped for a moment. */
	private readonly refreshSoon = debounce(() => void this.refresh(), 500, true);

	hide(): void {
		super.hide();
		void this.refresh();
	}

	private async look(): Promise<Status> {
		const adapter = this.app.vault.adapter;
		if (!(adapter instanceof FileSystemAdapter)) return NOTHING;
		const settings = this.plugin.settings;
		const vault = adapter.getBasePath();
		const home = homedir();
		const [pandoc, bibliography, styles] = await Promise.all([this.pandoc(settings, vault), this.bibliography(settings, vault, home), installedStyles(home)]);
		return { pandoc, bibliography, styles, keyProperty: this.keyProperty(settings.keyProperty), csl: this.csl(settings.csl, home, styles) };
	}

	/** Pandoc and its version, or what's wrong: the setting a stranger most often gets wrong. */
	private async pandoc(settings: Settings, vault: string): Promise<string> {
		try {
			const pandoc = await pandocFor(settings.pandocPath, vault, SETTINGS);
			return ` Found pandoc${pandoc.version ? ` ${pandoc.version}` : ''} at ${pandoc.executable}.${pandoc.notice ? ` ⚠ ${pandoc.notice}` : ''}`;
		} catch (error) {
			return ` ⚠ ${error instanceof Error ? error.message : String(error)}`;
		}
	}

	/** What's wrong with the bibliography, or how many works it holds, so you know it's the right one. */
	private async bibliography(settings: Settings, vault: string, home: string): Promise<string> {
		if (settings.bibliography === '') return '';
		const file = settingPath(settings.bibliography, vault, home);
		if (!isBibFile(file)) return ` ⚠ Take the Floor reads a .bib file, and ${basename(file)} isn't one, so no link would become a citation. Point it at Better BibTeX's .bib export.`;
		if (!existsSync(file)) return ` ⚠ ${missingBibliography(file, 'present')}`;
		try {
			const works = bibEntries(await readFile(file, 'utf8')).length;
			return works === 0 ? ` ⚠ There's nothing to cite in ${file} yet.` : ` Found ${works} ${works === 1 ? 'work' : 'works'} in it.`;
		} catch {
			return ` ⚠ Take the Floor couldn't read ${file}. Check that you can open it.`;
		}
	}

	// Said without a warning sign: naming paper notes for their keys works
	// without the property, and someone who does is not doing it wrong.
	private keyProperty(property: string): string {
		if (property === '') return '';
		const status = keyPropertyStatus(this.app.vault.getMarkdownFiles().map((file) => this.app.metadataCache.getFileCache(file)?.frontmatter), property);
		return status === null ? '' : ` ${status}`;
	}

	private csl(value: string, home: string, styles: Style[]): string {
		// Said plainly: pandoc's own style is a fine answer, and needs no styles.
		const none = styles.length === 0 ? ` Zotero's styles folder, ${join(home, 'Zotero', 'styles')}, has no styles. Install a style in Zotero, or choose Another .csl file… to pick one.` : '';
		if (value === '') return none;
		const file = stylePath(value, home);
		return existsSync(file) ? '' : ` ⚠ There's no citation style at ${file}.`;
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


	/** Which templates the folder holds, so you can see a file was found. */
	private templateStatus(): string {
		const folder = this.plugin.settings.templateFolder;
		const exists = this.app.vault.getAllFolders().some((each) => sameFolder(each.path, folder));
		const names = templatesIn(this.app.vault.getFiles().map((file) => file.path), folder).map((template) => template.name);
		return ` ${templateFolderStatus(folder, exists, names)}`;
	}

	getSettingDefinitions(): SettingDefinitionItem[] {
		return [
			{
				type: 'group',
				heading: 'Pandoc',
				items: [
					{
						name: 'Pandoc',
						desc: "Take the Floor runs the pandoc you installed, from pandoc.org/installing. If you installed it, this can usually stay pandoc. If Take the Floor doesn't find it, give its full path, which also works for pandoc's zip file on a computer where you can't install programs." + this.status.pandoc,
						control: { type: 'text', key: 'pandocPath', placeholder: DEFAULT_SETTINGS.pandocPath },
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
							'The .bib file that Better BibTeX’s auto-export keeps up to date. A link to one of its keys, like [[marsh2024]], shows as a citation on your slide, and any other link as its words. The file can be in your vault, or outside it with a full path, like C:\\Users\\you\\Zotero\\library.bib, or one starting with ~. Leave it empty to present without citations.' +
							this.status.bibliography,
						control: { type: 'text', key: 'bibliography', placeholder: 'Literature/library.bib' },
					},
					{
						name: 'Citation style',
						desc: 'The styles Zotero has installed, by the names Zotero shows. To add one, install it in Zotero under Settings → Cite. For a .csl file Zotero doesn’t have, choose Another .csl file… and pick it.' + this.status.csl,
						control: { type: 'dropdown', key: 'csl', options: styleChoices(this.status.styles, this.plugin.settings.csl) },
					},
					{
						name: 'Citation key property',
						desc: 'The property that holds a paper note’s citation key. A link to a note with one cites that key, whatever the note is called. When Better BibTeX changes a key, the check before you present lists the link until the property has the new one. Paper Trail writes citekey.' + this.status.keyProperty,
						control: { type: 'text', key: 'keyProperty', placeholder: DEFAULT_SETTINGS.keyProperty },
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
						control: { type: 'folder', key: 'templateFolder', placeholder: DEFAULT_SETTINGS.templateFolder },
					},
				],
			},
			this.yourScreens(),
		];
	}
}

/** Whether the file dialog is open: picking from the list again then opens no second one. */
let picking = false;

/** A `.csl` file you pick in the system's file dialog, or null when you cancel, or while it's open already. */
async function pickStyleFile(): Promise<string | null> {
	if (picking) return null;
	picking = true;
	try {
		return await openStyleFile();
	} finally {
		picking = false;
	}
}

async function openStyleFile(): Promise<string | null> {
	const answer = await remote.dialog.showOpenDialog({ title: 'Choose a citation style', properties: ['openFile'], filters: [{ name: 'Citation style', extensions: ['csl'] }] });
	return answer.canceled ? null : (answer.filePaths[0] ?? null);
}
