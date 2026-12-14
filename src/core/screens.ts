// Which screen the slideshow goes to, and how it gets there. Everything that
// asks a compositor or Electron is in commands/placement.ts.

/** A screen to show the slides on, as you'd recognise it. */
export interface Screen {
	/** What the compositor or Electron knows it by now. */
	id: string;
	label: string;
	/** What it's known by from one day to the next, to remember it as one of your screens. Empty when nothing tells it apart. */
	key: string;
}

/** A screen you marked as yours, with its name for when it isn't connected. */
export interface YourScreen {
	key: string;
	label: string;
}

export interface NiriWindow {
	id: number;
	title: string | null;
	workspace_id: number | null;
	is_focused: boolean;
}

export interface NiriWorkspace {
	id: number;
	/** Its place on its screen, from 1. */
	idx: number;
	output: string | null;
}

export interface NiriOutput {
	name: string;
	make: string;
	model: string;
	serial?: string | null;
	/** Where it is on the desktop, or null when it's switched off. */
	logical?: unknown;
}

/**
 * What the Speaker notes tab says when the slides stay in a window here, with
 * `screens` screens on: with one there's nowhere else for them, and with more
 * it's because Take the Floor can't move windows on this desktop.
 */
export function inAWindow(screens: number): string {
	if (screens > 1) return "Take the Floor can't move windows on this desktop. Drag the slideshow to the other screen, and press F to make it fill the screen.";
	return 'Take the Floor sees one screen, so the slides are in a window here. If a projector shows this same screen, the room sees your notes too, so set it to extend your desktop.';
}

/** What it says when the slideshow's screen goes during a talk, and whether it comes back by itself. */
export function screenGone(canMove: boolean): string {
	const said = 'The other screen is gone, so the slideshow is in a window here, on the same slide.';
	return canMove ? `${said} It goes back when the screen does.` : `${said} When the screen is back, drag the slideshow to it and press F.`;
}

/** How a window gets to another screen here. */
export type Placing = 'niri' | 'electron' | 'by hand';

/**
 * How to place a window. Niri says where windows go, and its socket says it's
 * running. A native Wayland app can't place itself, so on any other Wayland
 * desktop you drag it. Everywhere else the window can move itself.
 */
export function placing(env: { niriSocket?: string; platform: string; waylandDisplay?: string }): Placing {
	if (env.niriSocket) return 'niri';
	if (env.platform === 'linux' && env.waylandDisplay) return 'by hand';
	return 'electron';
}

/** The window with this title, the focused one if two share it. */
export function windowTitled(windows: NiriWindow[], title: string): NiriWindow | null {
	const named = windows.filter((window) => window.title === title);
	return named.find((window) => window.is_focused) ?? named[0] ?? null;
}

/**
 * A screen as niri reports it, known from day to day by its make, model and
 * serial, as niri's own config and Weinig's trusted outputs know a monitor, so
 * it's the same screen on any connector. Without a serial, by make and model.
 */
export function niriScreen(name: string, output: NiriOutput): Screen {
	const key = [output.make, output.model, output.serial].filter((part) => part && part !== 'Unknown').join(' ');
	return { id: name, label: `${output.make} ${output.model} (${name})`, key: key || name };
}

/** Every screen niri has switched on. */
export function niriScreens(outputs: Record<string, NiriOutput>): Screen[] {
	return Object.entries(outputs)
		.filter(([, output]) => output.logical !== null)
		.map(([name, output]) => niriScreen(name, output));
}

/**
 * A screen as Electron reports it, known from day to day by its name. Without
 * one, which is common on Linux, nothing tells it apart, since its size is the
 * same as many a projector's, so it can't be remembered. `number` is its place
 * in the list, to call it something.
 */
export function electronScreen(display: { id: number; label: string; bounds: { width: number; height: number } }, number: number): Screen {
	const size = `${display.bounds.width}×${display.bounds.height}`;
	return { id: String(display.id), label: display.label || `Screen ${number} (${size})`, key: display.label };
}

type Display = Parameters<typeof electronScreen>[0];

/** Every screen Electron reports, numbered by its place among them. */
export function electronScreens(displays: Display[]): Screen[] {
	return displays.map((display, index) => electronScreen(display, index + 1));
}

/**
 * Every screen but the one Obsidian is on, `here`. Each keeps the number it
 * has among all of them, so the picker calls a screen what the settings tab
 * calls it, wherever Obsidian's own screen is in the list.
 */
export function otherDisplays(displays: Display[], here: number): Screen[] {
	return electronScreens(displays).filter((screen) => screen.id !== String(here));
}

/** Every screen that's switched on but the one `home` is on, or all of them when that's not known. */
export function otherOutputs(outputs: Record<string, NiriOutput>, workspaces: NiriWorkspace[], home: NiriWindow | null): Screen[] {
	const here = workspaces.find((workspace) => workspace.id === home?.workspace_id)?.output ?? null;
	return niriScreens(outputs).filter((screen) => screen.id !== here);
}

/**
 * Where the slideshow goes when its screen does: the place of the workspace above
 * `home`, one step away. Niri would leave it below all the others. Null when `home`
 * is the top one, or isn't known, which leaves it where niri put it.
 */
export function placeAbove(workspaces: NiriWorkspace[], home: NiriWindow | null): number | null {
	const here = workspaces.find((workspace) => workspace.id === home?.workspace_id);
	return here && here.idx > 1 ? here.idx - 1 : null;
}

/**
 * Whether the screen the slideshow was put on is still there, so a screen going
 * away is some other one. Not when the screens can't be known, nor for a
 * slideshow nobody placed.
 */
export function stillThere(others: Screen[] | null, placedOn: Screen | null): boolean {
	return others !== null && (placedOn === null || others.some((screen) => screen.id === placedOn.id));
}

/**
 * The screen to go back to when one comes back during a talk: the one the
 * slideshow was on, when it's that one, or the screen it would go to now. Null
 * when there's a choice to make, since nobody asked for one in the middle of a
 * talk.
 */
export function screenToReturnTo(others: Screen[], placedOn: Screen | null, yours: string[] = []): Screen | null {
	const before = placedOn && others.find((screen) => screen.id === placedOn.id);
	if (before) return before;
	const choice = screenToUse(others, yours);
	return choice === 'ask' ? null : choice;
}

/**
 * The screen to use without asking, null for none at all, or `ask` when there's
 * a choice to make. `yours` are the keys of your own screens, which are left
 * out while another screen is there: at a desk with a projector, the slides go
 * to the projector. With only your own, they count like any other.
 */
export function screenToUse(others: Screen[], yours: string[] = []): Screen | null | 'ask' {
	const choices = screensToOffer(others, yours);
	if (choices.length > 1) return 'ask';
	return choices[0] ?? null;
}

/** The screens the slides may go to, and the picker offers: the ones that aren't yours, when there are any. */
export function screensToOffer(others: Screen[], yours: string[]): Screen[] {
	const theirs = others.filter((screen) => screen.key === '' || !yours.includes(screen.key));
	return theirs.length > 0 ? theirs : others;
}

/**
 * Each screen for the settings tab, once: the ones connected now, then the ones
 * you marked that aren't, by the name they had when you marked them.
 */
export function screenList(connected: Screen[], yours: YourScreen[]): { key: string; label: string; connected: boolean; yours: boolean }[] {
	const keys = new Set(yours.map((screen) => screen.key));
	// One that can't be remembered is listed too, so it's clear why it has no switch.
	const now = connected.filter((screen, i) => screen.key === '' || connected.findIndex((other) => other.key === screen.key) === i);
	return [
		...now.map((screen) => ({ key: screen.key, label: screen.label, connected: true, yours: keys.has(screen.key) })),
		...yours.filter((screen) => !now.some((other) => other.key === screen.key)).map((screen) => ({ ...screen, connected: false, yours: true })),
	];
}
