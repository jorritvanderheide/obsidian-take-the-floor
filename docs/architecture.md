# Architecture

Take the Floor reads a note, has pandoc make slides of it, and shows those in a window of their own,
with the notes in a tab in the main window. It writes nothing in the vault but a template you pick for a note, in that
note's `presentation` property, and `Default.css` with its folder when the template folder isn't there
(`seed`). It talks to nothing but
the pandoc you installed and, on niri, `niri`, except to load what a slide or a template's CSS has from the web.

## Layers

What every sibling plugin reads the same way, a note's citations, the shared filters and running pandoc, is in
[obsidian-citation-core](https://codeberg.org/BW20/obsidian-citation-core), which Take the Floor bundles into
`main.js`. What only slides need is here: where one slide ends (`slidesOf`), a talk's metadata
(`slideMetadata`) and pandoc's arguments for slides (`slideArgs`) in `src/core/slides.ts`, and what goes at a
slide's foot in `pandoc/slides.lua`. `slidesOf` reads code and comments by the core's rules (`segments`,
`splitComments`), so a slide breaks where the rest of the core reads the note the same way.

| Path | What it holds |
| --- | --- |
| `src/core/settings.ts` | The settings shape, defaults and loading. |
| `src/core/slides.ts` | A note as slides: where each one ends and the speaker notes that go with it (`slidesOf`), the slide the cursor is on (`slideAt`), both from one split of the note, a talk's title, language and reference heading (`slideMetadata`), and pandoc's arguments (`slideArgs`). |
| `pandoc/slides.lua` | The filter that runs after citeproc and makes a `.slide` of each part between the breaks `slidesOf` marked, with a `.slide-foot` for the references and footnotes it cites, math as MathML, and the reference list on a closing `.slide.references`. |
| `src/core/talk.ts` | Pairing slides with notes, moving through them, scaling, what each key does, whether a slide fits, runs into its bottom margin or is cut off, and which note gets a button. |
| `src/core/layout.ts` | What counts as an image block, whether a slide puts its one image beside its text or lets it fill the slide, and which image is too wide to stand beside text. |
| `src/core/templates.ts` | The built-in `Default.css`, which templates the template folder holds and what the settings tab says about it, which one a note gets, and how a template's CSS is kept to the slides and finds its pictures. |
| `src/core/screens.ts` | How a window gets to another screen here, which screen, how a screen is known from day to day, and which are yours. |
| `src/core/dither.ts` | A photo dithered as small-press does it, which images are, and the file behind an image's address. |
| `src/core/menu-groups.ts` | Where the plugin's items go on a note's right-click menu, and the order of the groups that Loose Ends, Paper Trail, Due Credit, Take the Floor and In the Open add to it. The same file in all five. |
| `src/core/export-row.ts` | Whether the slides export goes behind Due Credit's Export row on a note's menu, by the version of the Due Credit that is running. |
| `src/commands/template.ts` | A note's template: asks for one when the note doesn't name one, reads its CSS file, and writes the choice in the note. |
| `src/commands/render.ts` | A note as slides: checks the settings, finds pandoc, reads the bibliography's keys, runs pandoc's check and lists lost citations, runs pandoc and pairs the result with the notes. |
| `src/commands/presentation.ts` | A talk in progress: its two windows, keys, idle block, hiding and editing, and screens coming and going. |
| `src/commands/placement.ts` | Moving the window, through niri or the window itself, and every screen that's on, for **Your screens**. |
| `src/commands/pdf.ts` | The PDF. |
| `src/ui/views.ts` | The slideshow and the notes tab. |
| `src/ui/preview.ts` | The tab with every slide. |
| `src/ui/stage.ts` | A slide laid out at 1920 by 1080 and scaled, its one image put beside its text or on its own, measuring whether it fits, dithering its photos when a snippet or template asks, and putting a template's CSS on the slides. |
| `src/ui/title-bar.ts` | The Present button. |
| `src/ui/screen-picker.ts`, `src/ui/template-picker.ts`, `src/ui/confirm.ts`, `src/ui/settings-tab.ts` | The dialogs and the settings tab. |
| `src/context.ts` | What a command gets from the plugin. |
| `src/main.ts` | Registers the views, commands and menu items. |
| `src/modules.d.ts` | What esbuild bundles as text and bytes, the core's filters and font and `pandoc/slides.lua`, and the part of Electron used here. |

`src/core/` is pure, and each file there has a test named after it. `src/commands/` and `src/ui/` wire it to
Obsidian and decide nothing.

## Pressing Present

1. `templateOf` makes the template folder with `Default.css` when it isn't there (`seed`, only for Present and
   Export to PDF), finds the templates with `templatesIn`, and reads the note's `presentation` property with
   `templateFor`. When there are templates and it names none of them, it asks, and writes the one you pick there,
   after its CSS file has been read. That and every other failure happen before a window opens.
2. `renderTalk` does everything else that can fail. It stops on a **Bibliography** that isn't a `.bib`
   (`isBibFile`) or isn't there, and on a style that isn't there, and finds pandoc (`pandocFor`), which stops
   when there's none or it's too old. `slidesOf` takes the speaker notes out and marks the breaks, and `prepare`
   reads the rest, with the talk's metadata from `slideMetadata`. Take the Floor reads the `.bib`'s keys itself
   (`bibliographyKeys`) and hands them to the filter through `withFiles`, since Lua opens a file by its bytes and on
   Windows can miss one under a user folder like Jörg's. For Present and Export to PDF with a bibliography set,
   pandoc first runs the check (`checkArgs`, `runCheck`), `lostCitations` sorts what it reports, and the dialog
   lists it in the core's words (`lostDialog`), each missing key with its `nearKey`. The preview and a talk that remakes its slides skip the check
   (`Asks.missing`). Then pandoc runs with `slideArgs`, in the same temporary folder.
3. `withNotes` pairs pandoc's slides with the notes. If the counts differ it stops, because a note would show
   over the wrong slide.
4. `chooseScreen` finds where the slides go, and asks if there's more than one place.
5. `Presentation` asks `opening` to have the popout open on that screen, then opens it and the notes tab. `place`
   moves the window there if it isn't yet, and fills the screen. Focus then goes back to the main window.

## Why it's built this way

- **The slideshow is on the popout's `<body>`, and not in its view.** A theme draws frames and margins on the
  containers around a view: Border does. Lying over all of it means no theme shows around the slides. For the
  same reason its CSS never uses a class on `<body>`, which spreads to the main window.
- **The popout is an Obsidian window** because that's how the theme and CSS snippets reach it.
- **Keys are caught with a capture listener, not a `Scope`.** An editor that takes the focus puts its own scope on
  top of a pushed one, so the keys would go into the note. `keyAction` says which keys are the talk's.
- **Talk messages go in the notes tab.** A `Notice` lands in the active window, which can be the slideshow, behind
  the slides.
- **Fullscreen goes through Electron.** Niri's action is a toggle, and its window list doesn't say which state a
  window is in. Niri only moves it.
- **The window is found by its title** in niri's list, because the popout has the main window's process id.
- **Timers are on the main window.** Obsidian's `debounce` stopped for good after a talk ended, which closes the
  window that was active.
- **A popout comes back on the next launch,** so `onLayoutReady` closes the plugin's views.
- **A photo is dithered from its file on disk.** Obsidian serves the vault's files from another origin than its
  windows (`app://<id>/…` against `app://obsidian.md`), so a canvas that draws the image on the slide may not read
  its pixels back. `fetch` could, but it would also go out to the web for an image there, which this plugin doesn't
  do. `imageFile` turns the address back into the path.
- **The PDF is printed from the main window** with the class `print`, because Obsidian's print styles hide everything
  else. The page size is an option to `printToPDF`, since `@page` in the stylesheet would change Obsidian's own Export
  to PDF.
- **A slide's fit is measured from where its last box ends** (`stageFit`), against its height and where its bottom
  padding starts. `scrollHeight` would count that padding and the last box's margin as well, so a slide whose text
  only reaches into the margin, and shows in full, would count as cut off.
- **`Slide.html` goes through `sanitizeHTMLToDom`,** as a note can hold raw HTML.
- **A template's CSS goes in through `adoptedStyleSheets`.** The store's lint forbids adding a `<style>` or `<link>`
  element. Each place that shows slides (the slideshow, the notes tab's slides, the preview, the PDF and its measuring)
  gets a class of its own and a stylesheet its window made, since a stylesheet can only be adopted by the document that
  made it. `scopedCss` nests each rule under that class, so the CSS can't reach anything else, and a talk and a preview
  with different templates can share a window. `@font-face` and `@keyframes` stay at the top, where they work. The
  slideshow's room has an element around it that covers it exactly, so a rule for `.take-the-floor-room` still applies.
- **An image beside text is laid out in two steps.** `showOnStage` puts the image and the text in their columns
  at once (`arrange`, as `layoutOf` says), so a slide is never drawn with its text under the image first. The image's
  shape is only known once it's loaded: then it goes on the box as `--take-the-floor-image-ratio`, or an image too
  wide for that (`staysBeside`) goes back where it was. `styles.css` turns the ratio into a width with container units,
  which need no layout, so this works in a tab out of sight too. Measuring and dithering wait for it, and the fit is
  measured from what's in the columns, since the box keeps its height when the text runs past it.
- **A template's `url()`s are made absolute** from its file's folder (`absoluteUrls`, `folderAddress`). Chromium
  ignored the `baseURL` option of `CSSStyleSheet` when this was tested, so relative addresses would load from
  `app://obsidian.md`.
- **The settings tab is built again** when the layout is ready, when anything in the template folder, or a folder
  around it, is added, deleted or renamed (`changesTemplates`), and when a screen comes or goes, after asking which
  screens are on (`refreshScreens`). Obsidian builds a declarative tab when it's added and on `update()`, and not when
  you open it, so its lists would otherwise be from before the vault was read.
- **The settings tab looks outside the plugin in one go** (`refresh`): it runs `pandoc --version` through
  `pandocFor`, reads the bibliography to count its works, reads Zotero's styles folder for the **Citation style**
  list (`installedStyles`, `styleChoices`), and reads every note's properties for `keyPropertyStatus`. It does this
  when the layout is ready, half a second after a setting changes (`refreshSoon`), and when the tab closes, and not
  on every rebuild, since it runs pandoc. A later look wins over an earlier one that finishes after it (`looking`).
