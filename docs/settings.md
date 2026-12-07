# Settings

The settings shape, defaults and loading are in `src/core/settings.ts`.

## Shape

| Key | Default | Empty means |
| --- | --- | --- |
| `version` | `1` | |
| `pandocPath` | `pandoc` | The default |
| `bibliography` | `''` | Present without citations |
| `literatureFolder` | `Literature` | The default |
| `keyProperty` | `citekey` | The default |
| `csl` | `''` | Pandoc's default, Chicago author-date |
| `templates` | `[]` | No templates: every talk looks like the theme |

Each template is `{ name, css }`: the name a note's `presentation` property gives, and its CSS file, as a path relative to
the vault or an absolute one or one starting with `~`. They're kept in the order they're offered. One without a name is
kept, so clearing a name to type another doesn't lose its file, and nothing uses it until it has one. The settings tab
doesn't save a name that `nameProblem` refuses: empty, `true`, `false`, or another template's.

`loadSettings` builds a fresh object from the keys it knows, so a key nothing reads any more is dropped. It trims,
because a stray space in a path is a silent miss. A value of the wrong type reads as its default.

## What isn't a setting

Settings are addresses: where pandoc is, which bibliography, which papers folder, which key property, which style,
and where each template's CSS file is.
They stay separate from Due Credit's, because each plugin has to work alone. How a note becomes slides is the
product and stays in code. How slides look is the theme's, CSS snippets' and templates' CSS files'.
