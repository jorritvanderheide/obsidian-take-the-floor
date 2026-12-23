// Whether the slides export goes behind Due Credit's Export row on a note's
// menu, or keeps a row of its own.
//
// Due Credit puts its formats behind one Export row from 2.4.0. With that
// running, the slides are one more thing a note exports to, and belong with
// them. Without it, or next to an older Due Credit whose exports are still
// three rows, an Export row would hold the slides alone: a submenu of one, a
// click for nothing.
//
// It goes by the Due Credit that is running, and its version. Obsidian's list
// of enabled plugins says what is saved, which is not the same thing: a plugin
// that failed to load is on it, and one switched on without saving is not.

/** The first Due Credit with an Export row. */
const EXPORT_ROW_SINCE = [2, 4, 0];

/**
 * `dueCredit` is the version of the Due Credit that is loaded, or null when
 * none is. A version that can't be read as numbers counts as too old: the
 * plain row is right in every case, only less tidy.
 */
export function joinsExportRow(dueCredit: string | null): boolean {
	if (dueCredit === null) return false;
	const parts = dueCredit.split('-')[0]!.split('.').map(Number);
	if (parts.length !== 3 || parts.some((part) => !Number.isInteger(part) || part < 0)) return false;
	for (let i = 0; i < 3; i++) {
		if (parts[i]! !== EXPORT_ROW_SINCE[i]!) return parts[i]! > EXPORT_ROW_SINCE[i]!;
	}
	return true;
}
