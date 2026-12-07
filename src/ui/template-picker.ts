// Which template, for a note that doesn't name one yet.
import { SuggestModal, type App } from 'obsidian';
import type { Template } from '../core/templates';

/** Null in the list is your theme without a template. */
class TemplatePicker extends SuggestModal<Template | null> {
	private chosen: Template | null | undefined = undefined;

	constructor(
		app: App,
		private readonly templates: Template[],
		missing: string | null,
		private readonly done: (template: Template | null | undefined) => void,
	) {
		super(app);
		this.setPlaceholder(missing === null ? 'Which template should these slides use?' : `There's no template called ${missing}. Which one should these slides use?`);
		this.setInstructions([
			{ command: '↵', purpose: 'to use it' },
			{ command: 'esc', purpose: 'to cancel' },
		]);
	}

	getSuggestions(query: string): (Template | null)[] {
		const matching = this.templates.filter((template) => template.name.toLowerCase().includes(query.toLowerCase()));
		// First until you type, so Enter keeps the look a talk had before there were templates.
		return query.trim() === '' ? [null, ...matching] : [...matching, null];
	}

	renderSuggestion(template: Template | null, el: HTMLElement): void {
		if (template !== null) {
			el.setText(template.name);
			return;
		}
		el.createDiv({ text: 'No template' });
		el.createEl('small', { text: 'Your theme alone, saved as presentation: theme.', cls: 'take-the-floor-picker-note' });
	}

	onChooseSuggestion(template: Template | null): void {
		this.chosen = template;
	}

	onClose(): void {
		// After the choice: Obsidian closes the modal before it reports one.
		window.setTimeout(() => this.done(this.chosen), 0);
	}
}

/** The template you chose, null for none, or undefined when you backed out. */
export function pickTemplate(app: App, templates: Template[], missing: string | null): Promise<Template | null | undefined> {
	return new Promise((resolve) => new TemplatePicker(app, templates, missing, resolve).open());
}
