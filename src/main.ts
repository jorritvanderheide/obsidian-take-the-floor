import { remote } from 'electron';
import { Notice, Plugin, TFile } from 'obsidian';
import { ExportError, failureMessage } from 'obsidian-citation-core';
import { exportPdf } from './commands/pdf';
import { chooseScreen, Presentation } from './commands/presentation';
import { renderTalk } from './commands/render';
import { templateOf } from './commands/template';
import { joinsExportRow } from './core/export-row';
import { EXPORT_SUBMENU, useGroup } from './core/menu-groups';
import { loadSettings, type Settings } from './core/settings';
import { slideAt } from './core/slides';
import { endedEarly, within } from './core/talk';
import { changesTemplates } from './core/templates';
import { SettingsTab } from './ui/settings-tab';
import { decorate, undecorate } from './ui/title-bar';
import { PREVIEW_VIEW, PreviewView } from './ui/preview';
import { NOTES_VIEW, NotesView, SLIDESHOW_VIEW, SlideshowView } from './ui/views';

export default class TakeTheFloor extends Plugin {
	settings!: Settings;
	private presentation: Presentation | null = null;
	/** While a note is on its way to pandoc, so a second press doesn't start a second talk. */
	private starting = false;
	private unloaded = false;
	private decorating = 0;

	async onload() {
		this.settings = loadSettings(await this.loadData());
		const settingsTab = new SettingsTab(this.app, this);
		this.addSettingTab(settingsTab);
		// Obsidian builds the tab once, so it says which templates there are only
		// if it's built again when the vault is read and when the folder changes.
		this.app.workspace.onLayoutReady(() => {
			void settingsTab.refresh();
			// The screens too, which come and go.
			void settingsTab.refreshScreens();
			const screensChanged = () => void settingsTab.refreshScreens();
			remote.screen.on('display-added', screensChanged);
			remote.screen.on('display-removed', screensChanged);
			this.register(() => {
				remote.screen.removeListener('display-added', screensChanged);
				remote.screen.removeListener('display-removed', screensChanged);
			});
			const changed = (...paths: string[]) => {
				if (paths.some((path) => changesTemplates(path, this.settings.templateFolder))) settingsTab.update();
			};
			this.registerEvent(this.app.vault.on('create', (file) => changed(file.path)));
			this.registerEvent(this.app.vault.on('delete', (file) => changed(file.path)));
			this.registerEvent(this.app.vault.on('rename', (file, oldPath) => changed(file.path, oldPath)));
		});

		this.registerView(SLIDESHOW_VIEW, (leaf) => new SlideshowView(leaf, () => this.presentation));
		this.registerView(NOTES_VIEW, (leaf) => new NotesView(leaf, () => this.presentation));
		this.registerView(
			PREVIEW_VIEW,
			(leaf) =>
				new PreviewView(leaf, async (file) => {
					const chosen = await templateOf(this, file, false);
					const slides = await renderTalk(this, file, { missing: false });
					return chosen && slides && { slides, template: chosen.template };
				}),
		);

		// Obsidian brings a window back on the next launch, and a talk doesn't come back with it.
		this.app.workspace.onLayoutReady(() => {
			for (const type of [SLIDESHOW_VIEW, NOTES_VIEW, PREVIEW_VIEW]) {
				for (const leaf of this.app.workspace.getLeavesOfType(type)) leaf.detach();
			}
		});

		/** A command on the note you're in, and with `duringTalk` false only while no talk is running. */
		const onNote = (id: string, name: string, run: (file: TFile) => void, duringTalk = true) =>
			this.addCommand({
				id,
				name,
				checkCallback: (checking) => {
					const file = this.app.workspace.getActiveFile();
					if (file?.extension !== 'md' || (!duringTalk && this.presentation !== null)) return false;
					if (!checking) run(file);
					return true;
				},
			});
		onNote('present', 'Present', (file) => this.present(file), false);
		// From the slide the cursor is in: rehearsing slide 23 doesn't take 22 clicks.
		this.addCommand({
			id: 'present-from-here',
			name: 'Present from this slide',
			editorCheckCallback: (checking, editor, ctx) => {
				const file = ctx.file;
				if (file?.extension !== 'md' || this.presentation !== null) return false;
				if (!checking) this.present(file, slideAt(editor.getValue(), editor.posToOffset(editor.getCursor())));
				return true;
			},
		});
		const during = (id: string, name: string, run: (talk: Presentation) => void) =>
			this.addCommand({
				id,
				name,
				checkCallback: (checking) => {
					if (this.presentation === null) return false;
					if (!checking) run(this.presentation);
					return true;
				},
			});
		onNote('preview', 'Preview slides', (file) => this.attempt(this.preview(file)));
		onNote('export-pdf', 'Export slides to PDF', (file) => this.attempt(exportPdf(this, file)));
		during('next-slide', 'Next slide', (talk) => talk.move(1));
		during('previous-slide', 'Previous slide', (talk) => talk.move(-1));
		during('blank', 'Hide or show the slides', (talk) => talk.toggleBlank());
		during('end', 'End presentation', (talk) => talk.end());

		this.addRibbonIcon('presentation', 'Present', () => {
			const file = this.app.workspace.getActiveFile();
			if (file?.extension === 'md' && this.presentation === null) this.present(file);
		});
		this.registerEvent(
			this.app.workspace.on('file-menu', (menu, file) => {
				if (!(file instanceof TFile) || file.extension !== 'md') return;
				// In the group for what a note can be turned into, after Obsidian's
				// own actions (`core/menu-groups.ts`). Where a menu can't take that
				// group, among those actions, as it was.
				const output = useGroup(menu, 'output') ?? 'action';
				if (this.presentation === null) {
					menu.addItem((item) =>
						item
							.setTitle('Present')
							.setIcon('presentation')
							.setSection(output)
							.onClick(() => this.present(file)),
					);
				}
				// Behind Due Credit's Export row where there is one, and a plain row
				// otherwise (`core/export-row.ts`).
				const shared = joinsExportRow(this.dueCreditVersion()) ? useGroup(menu, 'output.export', EXPORT_SUBMENU) : null;
				menu.addItem((item) =>
					item
						.setTitle(shared ? 'Slides as PDF' : 'Export slides to PDF')
						.setIcon('file-output')
						.setSection(shared ?? output)
						.onClick(() => this.attempt(exportPdf(this, file))),
				);
			}),
		);

		// The title bar follows the note: a view rebuilds its actions when it
		// switches between editing and reading, and a note's properties are in what
		// the metadata cache says.
		this.registerEvent(this.app.workspace.on('layout-change', () => this.decorate()));
		this.registerEvent(this.app.workspace.on('active-leaf-change', () => this.decorate()));
		this.registerEvent(this.app.workspace.on('file-open', () => this.decorate()));
		this.registerEvent(this.app.metadataCache.on('changed', () => this.decorate()));
		this.app.workspace.onLayoutReady(() => this.decorate());
	}

	onunload() {
		this.unloaded = true;
		undecorate(this.app);
		// A slideshow left behind would have nothing to show, and nothing to end it.
		this.presentation?.end();
	}

	async saveSettings() {
		await this.saveData(this.settings);
	}

	/**
	 * The version of the Due Credit that is running, or null when none is, for
	 * `joinsExportRow`. Obsidian's loaded plugins aren't in its API, so each
	 * step is looked for before it's read, and anything unexpected reads as no
	 * Due Credit: the slides then keep a row of their own.
	 */
	private dueCreditVersion(): string | null {
		const plugins = (this.app as unknown as { plugins?: { plugins?: unknown } }).plugins?.plugins;
		if (typeof plugins !== 'object' || plugins === null) return null;
		const version = (plugins as Record<string, { manifest?: { version?: unknown } } | undefined>)['due-credit']?.manifest?.version;
		return typeof version === 'string' ? version : null;
	}

	/**
	 * Deferred, because `layout-change` fires before a view rebuilds its
	 * actions, and coalesced, because opening a note fires several events in a
	 * row. On this window's own timer: Obsidian's `debounce` was seen to stop
	 * for good when a talk ended, which closes the window that was active.
	 */
	private decorate(): void {
		window.clearTimeout(this.decorating);
		this.decorating = window.setTimeout(() => {
			if (!this.unloaded) decorate(this.app, (file) => this.present(file), this.presentation !== null);
		}, 20);
	}

	/** The tab with a note's slides, beside the note, the same tab if it's open already. */
	private async preview(file: TFile): Promise<void> {
		const leaf = this.app.workspace.getLeavesOfType(PREVIEW_VIEW)[0] ?? this.app.workspace.getLeaf('split', 'vertical');
		await leaf.setViewState({ type: PREVIEW_VIEW, active: false });
		await this.app.workspace.revealLeaf(leaf);
		if (leaf.view instanceof PreviewView) await leaf.view.showNote(file);
	}

	/** Present the note, from slide `start`, counted from 0. */
	private present(file: TFile, start = 0) {
		if (this.starting || this.presentation !== null) return;
		this.starting = true;
		this.attempt(
			(async () => {
				const chosen = await templateOf(this, file, true);
				if (chosen === null) return;
				const slides = await renderTalk(this, file);
				if (slides === null) return;
				const yours = this.settings.yourScreens.map((screen) => screen.key);
				const where = await chooseScreen(this.app, yours);
				// Turned off or updated while you chose or pandoc ran: a talk now would outlive the plugin.
				if (where === null || this.unloaded) return;
				const talk = new Presentation(this.app, slides, chosen.template, file.path, () => renderTalk(this, file, { missing: false }), where.places, where.screen, yours, () => {
					this.presentation = null;
					this.decorate();
					// Ended before the last slide, perhaps by a stray Esc: going on from there is one click.
					if (!this.unloaded && endedEarly(talk.index, talk.slides.length)) this.offerToGoOn(file, talk.index);
				});
				talk.index = within(start, slides.length);
				this.presentation = talk;
				this.decorate();
				try {
					await this.presentation.open();
				} catch (error) {
					this.presentation?.end();
					throw error;
				}
			})().finally(() => {
				this.starting = false;
			}),
		);
	}

	/** After a talk that ended early, a notice that goes on from the slide it ended on. */
	private offerToGoOn(file: TFile, index: number) {
		const notice = new Notice(
			createFragment((el) => {
				el.createDiv({ text: `The talk ended on slide ${index + 1}.` });
				el.createEl('a', { text: `Go on from slide ${index + 1}`, href: '#' }).addEventListener('click', (event) => {
					event.preventDefault();
					notice.hide();
					this.present(file, index);
				});
			}),
			15000,
		);
	}

	/** Every failure becomes a notice. A rejection left unhandled is swallowed, and a command that failed looks like one that never started. */
	private attempt(done: Promise<void>) {
		done.catch((error: unknown) => {
			if (!(error instanceof ExportError)) console.error(error);
			new Notice(failureMessage(error, 'Take the Floor'), 0);
		});
	}
}
