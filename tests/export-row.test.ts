import { describe, expect, it } from 'vitest';
import { joinsExportRow } from '../src/core/export-row';

describe('joinsExportRow', () => {
	it('keeps a row of its own without Due Credit', () => {
		expect(joinsExportRow(null)).toBe(false);
	});

	// Its exports are still three rows there, and an Export row would hold the
	// slides alone. Everyone who updates Take the Floor first is here.
	it('keeps a row of its own next to a Due Credit from before the Export row', () => {
		expect(joinsExportRow('2.3.1')).toBe(false);
		expect(joinsExportRow('1.9.9')).toBe(false);
	});

	it('joins the Export row of a Due Credit that has one', () => {
		expect(joinsExportRow('2.4.0')).toBe(true);
		expect(joinsExportRow('2.4.1')).toBe(true);
		expect(joinsExportRow('2.10.0')).toBe(true);
		expect(joinsExportRow('3.0.0')).toBe(true);
	});

	it('reads a pre-release by its numbers', () => {
		expect(joinsExportRow('2.4.0-beta.1')).toBe(true);
		expect(joinsExportRow('2.3.9-beta.1')).toBe(false);
	});

	it('takes a version it can\'t read for too old', () => {
		for (const version of ['', 'latest', '2.4', '2.x.0', '2.4.0.1']) expect(joinsExportRow(version)).toBe(false);
	});
});
