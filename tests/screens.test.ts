import { describe, expect, it } from 'vitest';
import { inAWindow, screenGone, electronScreen, niriScreen, niriScreens, otherDisplays, otherOutputs, placeAbove, placing, screenList, screensToOffer, screenToReturnTo, screenToUse, stillThere, windowTitled, type NiriOutput, type NiriWindow } from '../src/core/screens';

const window = (id: number, title: string, focused = false): NiriWindow => ({ id, title, workspace_id: id * 10, is_focused: focused });

describe('inAWindow', () => {
	it('says to drag the slideshow where Take the Floor can\u2019t move it, with another screen', () => {
		expect(inAWindow(2)).toMatch(/^Take the Floor can't move windows on this desktop/);
	});

	it('says there is one screen with one, and what a mirroring projector shows', () => {
		expect(inAWindow(1)).toMatch(/^Take the Floor sees one screen/);
		expect(inAWindow(1)).toMatch(/the room sees your notes too/);
	});
});

describe('screenGone', () => {
	it('promises the slides go back only where Take the Floor moves them', () => {
		expect(screenGone(true)).toMatch(/It goes back when the screen does\.$/);
		expect(screenGone(false)).toMatch(/drag the slideshow to it and press F\.$/);
	});
});

describe('stillThere', () => {
	const projector = { id: 'DP-1', label: 'Projector', key: 'Epson Projector' };
	const monitor = { id: 'DP-2', label: 'Monitor', key: 'LG Monitor 210MAZ' };

	it('knows the slideshow\'s screen is still there when another one goes', () => {
		expect(stillThere([projector], projector)).toBe(true);
	});

	it('knows it went when it isn\'t among the screens', () => {
		expect(stillThere([monitor], projector)).toBe(false);
		expect(stillThere([], projector)).toBe(false);
	});

	it('counts it as gone when the screens can\'t be known', () => {
		expect(stillThere(null, projector)).toBe(false);
	});

	it('leaves a slideshow nobody placed alone', () => {
		expect(stillThere([], null)).toBe(true);
	});
});

describe('screenToReturnTo', () => {
	const projector = { id: 'DP-1', label: 'Projector', key: 'Epson Projector' };
	const monitor = { id: 'DP-2', label: 'Monitor', key: 'LG Monitor 210MAZ' };

	it('goes back to the screen it was on, with others there too', () => {
		expect(screenToReturnTo([monitor, projector], projector)).toBe(projector);
	});

	it('takes the only other screen when it wasn\'t on one', () => {
		expect(screenToReturnTo([projector], null)).toBe(projector);
	});

	it('leaves out your own screens, as when it started', () => {
		expect(screenToReturnTo([monitor, projector], null, ['LG Monitor 210MAZ'])).toBe(projector);
	});

	it('doesn\'t choose between screens in the middle of a talk', () => {
		expect(screenToReturnTo([monitor, projector], null)).toBeNull();
		expect(screenToReturnTo([], projector)).toBeNull();
	});
});

describe('placing', () => {
	it('asks niri when it is running', () => {
		expect(placing({ niriSocket: '/run/niri.sock', platform: 'linux', waylandDisplay: 'wayland-1' })).toBe('niri');
	});

	it('leaves it to you on any other Wayland desktop, where a window cannot move itself', () => {
		expect(placing({ platform: 'linux', waylandDisplay: 'wayland-0' })).toBe('by hand');
	});

	it.each(['darwin', 'win32'])('lets the window move itself on %s', (platform) => {
		expect(placing({ platform })).toBe('electron');
	});

	it('lets the window move itself on X11', () => {
		expect(placing({ platform: 'linux' })).toBe('electron');
	});
});

describe('windowTitled', () => {
	it('finds the window', () => {
		expect(windowTitled([window(1, 'Slideshow'), window(2, 'Note')], 'Note')?.id).toBe(2);
	});

	it('takes the focused one when two share a title, as a note open in two windows does', () => {
		expect(windowTitled([window(1, 'Note'), window(2, 'Note', true)], 'Note')?.id).toBe(2);
	});

	it('says so when there is none', () => {
		expect(windowTitled([window(1, 'Note')], 'Slideshow')).toBeNull();
	});
});

describe('otherOutputs', () => {
	const output = (name: string, model: string): NiriOutput => ({ name, make: 'LG', model });
	const outputs = { 'eDP-1': output('eDP-1', 'Laptop'), 'HDMI-1': output('HDMI-1', 'Room') };
	const workspaces = [
		{ id: 10, idx: 1, output: 'eDP-1' },
		{ id: 20, idx: 1, output: 'HDMI-1' },
	];

	it('leaves out the screen Obsidian is on', () => {
		expect(otherOutputs(outputs, workspaces, window(1, 'Note'))).toEqual([{ id: 'HDMI-1', label: 'LG Room (HDMI-1)', key: 'LG Room' }]);
	});

	it('goes the other way at a desk, where Obsidian is on the monitor', () => {
		expect(otherOutputs(outputs, workspaces, window(2, 'Note')).map((screen) => screen.id)).toEqual(['eDP-1']);
	});

	it('leaves out a screen that is switched off', () => {
		const off = { ...outputs, 'DP-1': { ...output('DP-1', 'Spare'), logical: null } };
		expect(otherOutputs(off, workspaces, window(1, 'Note')).map((screen) => screen.id)).toEqual(['HDMI-1']);
	});

	it('has nothing else on one screen', () => {
		expect(otherOutputs({ 'eDP-1': output('eDP-1', 'Laptop') }, workspaces, window(1, 'Note'))).toEqual([]);
	});

	it('offers every screen when it cannot tell where Obsidian is', () => {
		expect(otherOutputs(outputs, workspaces, null)).toHaveLength(2);
	});
});

describe('placeAbove', () => {
	const workspaces = [
		{ id: 10, idx: 1, output: 'eDP-1' },
		{ id: 20, idx: 2, output: 'eDP-1' },
	];

	it('is the place above yours', () => {
		expect(placeAbove(workspaces, window(2, 'Note'))).toBe(1);
	});

	it('has nowhere to go from the top one', () => {
		expect(placeAbove(workspaces, window(1, 'Note'))).toBeNull();
	});

	it('leaves it when it cannot tell where you are', () => {
		expect(placeAbove(workspaces, null)).toBeNull();
	});
});

describe('screenToUse', () => {
	const screen = (id: string) => ({ id, label: id, key: id });

	it('is none on one screen, which leaves the slideshow in a window', () => {
		expect(screenToUse([])).toBeNull();
	});

	it('is the other screen when there is one', () => {
		expect(screenToUse([screen('a')])).toEqual(screen('a'));
	});

	it('asks when there are more', () => {
		expect(screenToUse([screen('a'), screen('b')])).toBe('ask');
	});

	it('leaves out your own screens while another one is there', () => {
		expect(screenToUse([screen('desk'), screen('projector')], ['desk'])).toEqual(screen('projector'));
		expect(screenToUse([screen('desk'), screen('a'), screen('b')], ['desk'])).toBe('ask');
	});

	it('counts your own like any other when there is nothing else', () => {
		expect(screenToUse([screen('desk')], ['desk'])).toEqual(screen('desk'));
		expect(screenToUse([screen('desk'), screen('laptop')], ['desk', 'laptop'])).toBe('ask');
	});
});

describe('screensToOffer', () => {
	const screen = (id: string) => ({ id, label: id, key: id });

	it('offers the screens that are not yours', () => {
		expect(screensToOffer([screen('desk'), screen('a'), screen('b')], ['desk'])).toEqual([screen('a'), screen('b')]);
	});

	it('never counts a screen without a key as yours', () => {
		const unnamed = { id: 'x', label: 'Screen 2', key: '' };
		expect(screensToOffer([unnamed, screen('desk')], ['', 'desk'])).toEqual([unnamed]);
	});

	it('offers all of them when they are all yours', () => {
		expect(screensToOffer([screen('desk'), screen('laptop')], ['desk', 'laptop'])).toEqual([screen('desk'), screen('laptop')]);
	});
});

describe('niriScreen', () => {
	it('knows a monitor by its make, model and serial, on any connector', () => {
		const lg: NiriOutput = { name: 'DP-4', make: 'LG Electronics', model: 'LG HDR 4K', serial: '210MAZVRJG93' };
		expect(niriScreen('DP-4', lg)).toEqual({ id: 'DP-4', label: 'LG Electronics LG HDR 4K (DP-4)', key: 'LG Electronics LG HDR 4K 210MAZVRJG93' });
		expect(niriScreen('DP-1', lg).key).toBe(niriScreen('DP-4', lg).key);
	});

	it('does without a serial niri doesn\u2019t have', () => {
		expect(niriScreen('eDP-1', { name: 'eDP-1', make: 'BOE', model: 'Panel', serial: null }).key).toBe('BOE Panel');
		expect(niriScreen('HDMI-1', { name: 'HDMI-1', make: 'Epson', model: 'EB', serial: 'Unknown' }).key).toBe('Epson EB');
	});

	it('lists only the screens that are switched on', () => {
		const outputs = { 'eDP-1': { name: 'eDP-1', make: 'BOE', model: 'Panel' }, 'DP-1': { name: 'DP-1', make: 'LG', model: 'Off', logical: null } };
		expect(niriScreens(outputs).map((screen) => screen.id)).toEqual(['eDP-1']);
	});
});

describe('electronScreen', () => {
	it('knows a screen by its name', () => {
		const bounds = { width: 1920, height: 1080 };
		expect(electronScreen({ id: 7, label: 'LG HDR 4K', bounds }, 2)).toEqual({ id: '7', label: 'LG HDR 4K', key: 'LG HDR 4K' });
	});

	it('can\u2019t remember one without a name, which only its size would tell apart', () => {
		const bounds = { width: 1920, height: 1080 };
		expect(electronScreen({ id: 8, label: '', bounds }, 3)).toEqual({ id: '8', label: 'Screen 3 (1920×1080)', key: '' });
	});
});

describe('otherDisplays', () => {
	const bounds = { width: 1920, height: 1080 };
	const displays = [
		{ id: 1, label: '', bounds },
		{ id: 2, label: '', bounds },
		{ id: 3, label: '', bounds },
	];

	// With Obsidian on the second screen, the first is still Screen 1, as the settings tab says.
	it('numbers each screen by its place among all of them, wherever Obsidian is', () => {
		expect(otherDisplays(displays, 2).map((screen) => screen.label)).toEqual(['Screen 1 (1920×1080)', 'Screen 3 (1920×1080)']);
	});
});

describe('screenList', () => {
	const desk = { id: 'DP-4', label: 'LG (DP-4)', key: 'LG 210' };
	const projector = { id: 'HDMI-1', label: 'Epson (HDMI-1)', key: 'Epson' };

	it('lists what is connected, marked or not, then your screens that are not', () => {
		expect(screenList([projector], [{ key: 'LG 210', label: 'LG (DP-4)' }])).toEqual([
			{ key: 'Epson', label: 'Epson (HDMI-1)', connected: true, yours: false },
			{ key: 'LG 210', label: 'LG (DP-4)', connected: false, yours: true },
		]);
	});

	it('lists a connected screen of yours once', () => {
		expect(screenList([desk, desk], [{ key: 'LG 210', label: 'old name' }])).toEqual([{ key: 'LG 210', label: 'LG (DP-4)', connected: true, yours: true }]);
	});
});
