// A talk in progress: its two windows, its keys, and which slide it's on.
import { remote, type BrowserWindow } from 'electron';
import { Notice, View, type App, type EventRef, type WorkspaceLeaf, type WorkspaceWindowInitData } from 'obsidian';
import { inAWindow, screenGone, screensToOffer, screenToReturnTo, screenToUse, stillThere, type Screen } from '../core/screens';
import { holdsKey, keyAction, moved, within, type Fits, type Slide } from '../core/talk';
import type { TemplateRules } from '../core/templates';
import { pickScreen } from '../ui/screen-picker';
import { NOTES_VIEW, SLIDESHOW_VIEW } from '../ui/views';
import { placesHere, type Places } from './placement';

/** How long a screen that came back gets to settle: ten seconds, in steps. */
const RETURN_TRIES = 20;
const RETURN_WAIT = 500;
/** How long after your last change a blanked talk renders it again. */
const SETTLE = 800;
/** How long showing the slides again may wait for pandoc, before they come back as they were. */
const REVEAL_WAIT = 10000;

/**
 * Where the slideshow goes, asked before anything opens: the places, the screen,
 * or null for the screen when it stays in a window here. Null when you backed out
 * of choosing.
 */
export async function chooseScreen(app: App, yours: string[]): Promise<{ places: Places | null; screen: Screen | null } | null> {
	let places: Places | null;
	try {
		places = await placesHere();
	} catch (error) {
		console.error(error);
		new Notice(moveFailed(error), 0);
		return { places: null, screen: null };
	}
	if (places === null) return { places, screen: null };
	const choice = screenToUse(places.others, yours);
	if (choice !== 'ask') return { places, screen: choice };
	const screen = await pickScreen(app, screensToOffer(places.others, yours));
	return screen === null ? null : { places, screen };
}



const moveFailed = (error: unknown) =>
	`Take the Floor couldn't move the slideshow to the other screen, so it stays in a window here. Drag it across, and press F to make it fill the screen. (${error instanceof Error ? error.message : String(error)})`;

export class Presentation {
	index = 0;
	/** Whether the screen shows nothing for now. */
	blank = false;
	/** When the clock started. */
	readonly startedAt = Date.now();
	/** The slides that don't fit, once they've been measured. */
	fits: Fits = { cut: [], margin: [] };
	/** What you need to know during the talk, in the notes tab: a notice can land in the slideshow's window, behind the slides and in front of nobody. */
	message = '';
	private readonly listeners = new Set<() => void>();
	private editorChange: EventRef | null = null;
	private fileChange: EventRef | null = null;
	private settling = 0;
	/** The newest render wins: a slower one that started earlier is dropped. */
	private latest = 0;
	private readonly blocker: number;
	private leaves: WorkspaceLeaf[] = [];
	private notes: WorkspaceLeaf | null = null;
	/** Every Obsidian window, so a clicker works from a note in a window of its own too. */
	private readonly windows = new Set<Window>();
	private windowOpen: EventRef | null = null;
	private windowClose: EventRef | null = null;
	private slideshow: BrowserWindow | null = null;
	private ended = false;
	/**
	 * Before anything else sees the key, with the capture flag. A Scope can't do this:
	 * an editor that takes the focus puts its own on top, and the keys go into the note.
	 * A dialog or menu you opened keeps its keys, wherever its focus is.
	 */
	private readonly onKey = (event: KeyboardEvent) => {
		if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
		// Obsidian's own handler comes first: it may just have closed a dialog with this key.
		if (event.defaultPrevented) return;
		// One opens in whichever window was active, so in the main window, the slideshow or
		// the window the key is from. Not in any other, where one left open would silence the clicker.
		if ([document, this.slideshowWindow?.document, event.view?.document].some((doc) => doc?.querySelector('.modal-container, .menu'))) return;
		const active = this.app.workspace.getActiveViewOfType(View)?.getViewType();
		const onTalk = event.currentTarget === this.slideshowWindow || active === NOTES_VIEW || active === SLIDESHOW_VIEW;
		const vimEditing = this.vimEditing(event);
		// A key held down does one thing.
		if (event.repeat) {
			if (holdsKey(event.key, this.blank, onTalk, vimEditing)) {
				event.preventDefault();
				event.stopPropagation();
			}
			return;
		}
		const action = keyAction(event.key, this.blank, onTalk, vimEditing);
		if (action === null) return;
		event.preventDefault();
		event.stopPropagation();
		if (action === 'next') this.move(1);
		else if (action === 'previous') this.move(-1);
		else if (action === 'end') this.end();
		else if (action === 'hide') this.hide();
		else if (action === 'reveal') void this.reveal();
		else this.slideshow?.setFullScreen(!this.slideshow.isFullScreen());
	};
	/** Whether Vim's keys are on and the key is from an editor, where Esc is Vim's. */
	private vimEditing(event: KeyboardEvent): boolean {
		const vim = (this.app.vault as unknown as { getConfig(key: string): unknown }).getConfig('vimMode') === true;
		return vim && event.target instanceof Element && event.target.closest('.cm-editor') !== null;
	}
	private slideshowWindow: Window | null = null;
	/** Whether the note changed since the slides were last made, so showing them again needs pandoc. */
	private stale = false;
	/** The render on its way, which showing the slides again waits for. */
	private rendering: Promise<void> | null = null;
	/** The screen the slideshow was put on, to tell it from another going away. */
	private placedOn: Screen | null = null;
	private revealing = false;
	private readonly screenRemoved = () => void this.lostScreen();
	private readonly screenAdded = () => void this.foundScreen();

	/** The window with the slides, and the tab with the notes. Editing the note changes nothing on the screen, unless you blank it first. */
	constructor(
		private readonly app: App,
		public slides: Slide[],
		/** Fixed for the talk, like the slides: a change to its file shows next time. */
		readonly template: TemplateRules | null,
		readonly source: string,
		private readonly render: () => Promise<Slide[] | null>,
		private readonly places: Places | null,
		private readonly screen: Screen | null,
		/** The keys of your own screens, for a screen coming back during the talk. */
		private readonly yours: string[],
		private readonly finished: () => void,
	) {
		this.listenIn(window);
		this.app.workspace.iterateAllLeaves((leaf) => this.listenIn(leaf.getContainer().win));
		this.windowOpen = this.app.workspace.on('window-open', (_popout, win) => this.listenIn(win));
		this.windowClose = this.app.workspace.on('window-close', (_popout, win) => {
			win.removeEventListener('keydown', this.onKey, true);
			this.windows.delete(win);
		});
		// A lock screen doesn't come up in front of the audience during a long answer.
		this.blocker = remote.powerSaveBlocker.start('prevent-display-sleep');
		remote.screen.on('display-removed', this.screenRemoved);
		remote.screen.on('display-added', this.screenAdded);
	}

	async open(): Promise<void> {
		const opening = await this.opening();
		if (this.ended) return;
		const before = remote.BrowserWindow.getAllWindows().map((window) => window.id);
		const slideshow = this.app.workspace.openPopoutLeaf(opening);
		this.leaves.push(slideshow);
		await slideshow.setViewState({ type: SLIDESHOW_VIEW, active: false });
		this.slideshowWindow = slideshow.getContainer().win;
		this.listenIn(this.slideshowWindow);
		if (this.ended) return;
		this.slideshow = remote.BrowserWindow.getAllWindows().find((window) => !before.includes(window.id)) ?? null;

		// A tab next to the most recent note in the main window, wherever you pressed Present.
		const beside = this.app.workspace.getMostRecentLeaf(this.app.workspace.rootSplit);
		if (beside) this.app.workspace.setActiveLeaf(beside, { focus: false });
		const notes = this.app.workspace.getLeaf('tab');
		this.leaves.push(notes);
		this.notes = notes;
		await notes.setViewState({ type: NOTES_VIEW, active: true });
		this.app.workspace.setActiveLeaf(notes, { focus: true });

		if (this.places === null) {
			this.say(inAWindow(remote.screen.getAllDisplays().length));
			return;
		}
		if (this.screen !== null) await this.place(this.places, this.screen);
		else {
			// With another screen, one would have been chosen.
			this.say(inAWindow(1));
			await this.home(this.places);
		}
	}

	/** Where the window opens. When that can't be arranged, it opens here and `place` moves it. */
	private async opening(): Promise<WorkspaceWindowInitData | undefined> {
		if (this.places === null || this.screen === null) return undefined;
		try {
			return await this.places.opening(this.screen);
		} catch (error) {
			console.error(error);
			return undefined;
		}
	}

	private say(message: string): void {
		this.message = message;
		this.changed();
	}

	private changed(): void {
		for (const listener of this.listeners) listener();
	}

	private async home(places: Places): Promise<void> {
		try {
			await places.home();
		} catch (error) {
			console.error(error);
		}
	}

	/** On the screen, and then the focus back here, for you and the clicker. A failure leaves the talk running in a window. */
	private async place(places: Places, screen: Screen): Promise<void> {
		if (!this.slideshow) return;
		try {
			await places.place(this.slideshow, screen);
			this.placedOn = screen;
			await this.home(places);
		} catch (error) {
			console.error(error);
			this.say(moveFailed(error));
			await this.home(places);
		}
	}

	/** The cable came out. The window is on this screen now, and filling it would cover your notes. */
	private async lostScreen(): Promise<void> {
		if (!this.slideshow || !this.slideshow.isFullScreen()) return;
		// Some other screen going is none of the slideshow's business.
		const places = await placesHere().catch(() => null);
		if (stillThere(places?.others ?? null, this.placedOn)) return;
		this.slideshow.setFullScreen(false);
		// Only where Take the Floor can move it back.
		this.say(screenGone(this.places !== null));
		this.places?.lost(this.slideshow).catch((error: unknown) => console.error(error));
	}

	/**
	 * Back in, or plugged in for the first time when you started without it. A cable takes a while to settle: the screen can be announced
	 * before niri can use it, and niri moves the window back by itself on its own
	 * time. So this keeps trying until the slideshow fills that screen.
	 */
	private async foundScreen(): Promise<void> {
		let failure: unknown = null;
		let tried = false;
		for (let tries = 0; tries < RETURN_TRIES && !this.ended; tries++) {
			if (this.slideshow?.isFullScreen()) {
				this.say('');
				return;
			}
			try {
				const places = await placesHere();
				if (places === null) return;
				const screen = screenToReturnTo(places.others, this.placedOn, this.yours);
				if (screen !== null) {
					tried = true;
					await this.place(places, screen);
				}
				failure = null;
			} catch (error) {
				failure = error;
			}
			await new Promise((resolve) => window.setTimeout(resolve, RETURN_WAIT));
		}
		if (this.ended || this.slideshow?.isFullScreen() || (!tried && failure === null)) return;
		console.error(failure);
		this.say(moveFailed(failure ?? "the screen is there, but it didn't take the window"));
	}

	private listenIn(win: Window): void {
		if (this.windows.has(win)) return;
		this.windows.add(win);
		win.addEventListener('keydown', this.onKey, true);
	}

	/** Called with every move, until the view that asked closes. */
	listen(listener: () => void): () => void {
		this.listeners.add(listener);
		return () => this.listeners.delete(listener);
	}

	move(step: number): void {
		// Off a blank screen it only brings the same slide back, so the audience never misses one.
		if (this.blank) {
			void this.reveal();
			return;
		}
		const index = moved(this.index, step, this.slides.length);
		if (index === this.index) return;
		this.index = index;
		this.changed();
	}

	toggleBlank(): void {
		if (this.blank) void this.reveal();
		else this.hide();
	}

	/** Nothing for the room, and the note is yours to edit: what you change shows in your notes tab. */
	private hide(): void {
		this.blank = true;
		const edited = () => {
			this.stale = true;
			window.clearTimeout(this.settling);
			this.settling = window.setTimeout(() => void this.refresh(), SETTLE);
		};
		this.editorChange = this.app.workspace.on('editor-change', (_editor, info) => {
			if (info.file?.path === this.source) edited();
		});
		this.fileChange = this.app.vault.on('modify', (file) => {
			if (file.path === this.source) edited();
		});
		this.changed();
	}

	/** The slides back, with your last changes in them: the screen stays blank until they're ready. */
	private async reveal(): Promise<void> {
		if (!this.blank || this.revealing) return;
		this.revealing = true;
		this.stopWatching();
		// What's still to be made from your changes, or is on its way. Nothing, when the
		// slides already show the note as it is, so the room doesn't wait for pandoc.
		const work = this.stale ? this.refresh() : this.rendering;
		if (work) {
			const done = await Promise.race([work.then(() => true), new Promise<false>((resolve) => window.setTimeout(() => resolve(false), REVEAL_WAIT))]);
			if (!done) {
				// Its answer, when it comes, is dropped: the slides don't change under the room.
				// They're still behind the note, so hiding and showing them again tries once more.
				this.latest++;
				this.stale = true;
				this.message = 'Making slides from your changes took too long, so they came back as they last were. Hide them again to try once more.';
			}
		}
		this.revealing = false;
		if (this.ended || !this.blank) return;
		this.blank = false;
		this.changed();
		// Out of the note you edited, so the clicker's keys and Space go to the talk, not into it.
		// Only from this window: from anywhere else it would raise this one, with your notes,
		// over slides on the same screen.
		if (this.notes && document.hasFocus()) {
			await this.app.workspace.revealLeaf(this.notes);
			this.app.workspace.setActiveLeaf(this.notes, { focus: true });
		}
	}

	private stopWatching(): void {
		window.clearTimeout(this.settling);
		// Each from what it was registered on: the wrong one ignores it without a word.
		if (this.editorChange) this.app.workspace.offref(this.editorChange);
		if (this.fileChange) this.app.vault.offref(this.fileChange);
		this.editorChange = null;
		this.fileChange = null;
	}

	/** The note as slides again. A mistake halfway through a line keeps the last ones that worked, and says so. */
	private refresh(): Promise<void> {
		// From here on the slides are being made from the note as it is now.
		this.stale = false;
		const run = this.makeSlides();
		this.rendering = run;
		void run.finally(() => {
			if (this.rendering === run) this.rendering = null;
		});
		return run;
	}

	/** Makes the slides, and puts them up unless a newer render started since. */
	private async makeSlides(): Promise<void> {
		const mine = ++this.latest;
		try {
			const slides = await this.render();
			if (mine !== this.latest || this.ended || slides === null) return;
			this.slides = slides;
			this.index = within(this.index, slides.length);
			this.message = '';
		} catch (error) {
			if (mine !== this.latest || this.ended) return;
			console.error(error);
			this.message = `Your last change didn't work, so the slides stay as they were. (${error instanceof Error ? error.message : String(error)})`;
		}
		this.changed();
	}

	/** What measuring the slides found. */
	measured(fits: Fits): void {
		this.fits = fits;
		this.changed();
	}

	/** Ends the talk, from a key, a command, a button, or either window being closed. */
	end(): void {
		if (this.ended) return;
		this.ended = true;
		this.stopWatching();
		for (const win of this.windows) win.removeEventListener('keydown', this.onKey, true);
		this.windows.clear();
		if (this.windowOpen) this.app.workspace.offref(this.windowOpen);
		if (this.windowClose) this.app.workspace.offref(this.windowClose);
		remote.powerSaveBlocker.stop(this.blocker);
		remote.screen.removeListener('display-removed', this.screenRemoved);
		remote.screen.removeListener('display-added', this.screenAdded);
		this.finished();
		for (const leaf of this.leaves) leaf.detach();
	}
}
