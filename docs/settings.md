# Settings

The settings shape, defaults and loading are in `src/core/settings.ts`.

## Shape

| Key | Default | Empty means |
| --- | --- | --- |
| `version` | `1` | |
| `pandocPath` | `pandoc` | The default |
| `bibliography` | `''` | Present without citations. One path, to a `.bib` file. |
| `keyProperty` | `citekey` | The default |
| `csl` | `''` | Pandoc's default, Chicago author-date. Otherwise the name of a style in Zotero's styles folder, from the list, or the full path to the `.csl` file picked with **Another .csl file…** (`ANOTHER_STYLE`, never stored itself), or a path saved before there was a list. |
| `templateFolder` | `Templates/Take the Floor` | The default |
| `yourScreens` | `[]` | No screens of yours: any other screen can get the slides |

The templates aren't stored: `templatesIn` finds them from the vault's file paths each time they're needed. Each CSS
file directly in the folder is one, named after the file without `.css`, sorted by name. `true.css`, `false.css` and
`theme.css` are left out, and of two names that differ only in capitals, one is used.

Each of `yourScreens` is `{ key, label }`: what the screen is known by from day to day, and its name for when it isn't
connected. On niri the key is its make, model and serial (`niriScreen`), as niri's config and Weinig's trusted outputs
know a monitor. Elsewhere it's the name Electron gives it (`electronScreen`). A screen without a name has an empty key
and can't be marked, since its size alone would match many a projector. One without a key is dropped on loading, and
each key is kept once.

`loadSettings` builds a fresh object from the keys it knows, so a key nothing reads any more is dropped, like 0.3's
`literatureFolder` the first time the settings are saved. It trims,
because a stray space in a path is a silent miss. A value of the wrong type reads as its default.

## What isn't a setting

Settings are addresses: where pandoc is, which bibliography, which key property, which style,
which folder holds the templates, and which screens are yours.
They stay separate from Due Credit's, because each plugin has to work alone. How a note becomes slides is the
product and stays in code. How slides look is the theme's, CSS snippets' and templates' CSS files'.
