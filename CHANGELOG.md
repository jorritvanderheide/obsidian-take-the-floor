# Changelog

What changed in each release of Take the Floor, newest first.

## Unreleased

- **A place of its own on a note's menu.** **Present** and the slides export
  now sit together in a note's right-click menu, under Make a copy and Move
  file. With Due Credit 2.4.0 or newer running, the slides export is behind
  its **Export** row, as **Slides as PDF**.

## 0.7.1

- When Take the Floor can't read a template's CSS file or the citation style, or can't make your
  template folder, it says so, and what to do. Before, it said this was a bug.

## 0.7.0

- When **Export to PDF** can't save the file, because another program has it open or the folder
  can't be written to, it says so, and what to do.
- The list of screens to present on calls a screen without a name what Settings → Take the
  Floor → **Your screens** calls it. Before, with Obsidian on a screen other than the first, the
  two could give the same screen different numbers.
- A citation style saved as a path inside your vault, like `Styles/journal.csl`, is found there.
  Before, Take the Floor looked for it in the folder Obsidian was started from, and said there was
  no citation style at that path.
- When a command fails in a way Take the Floor doesn't expect, its message says that this is a bug
  and asks you to open an issue, with what went wrong in brackets. Before, it showed only the
  error itself, like "Cannot read properties of undefined".
- Your slides have what you just typed in a note that's open in another tab, as when you right-click
  it in the file list or click into the preview. Before, only the tab you were in counted, and the
  slides could miss the last couple of seconds of typing.

## 0.6.1

- On Linux, **Export to PDF** asks before it replaces a PDF when you typed the name
  without `.pdf`. Before, the save dialog checked only the name as typed, so a PDF
  already there under the full name was replaced without asking.

## 0.6.0

- **Present from this slide** starts the talk at the slide your cursor is on, so rehearsing slide
  23 no longer takes 22 clicks. A talk that ends before its last slide, by a stray Esc perhaps,
  offers to go on from the slide it ended on.

## 0.5.0

- **Citation style** ends with **Another .csl file…**, which opens a file
  dialog. Pick a style Zotero doesn't have, or one in the `styles` folder of a
  Zotero data folder you moved, which the list couldn't find.

## 0.4.0

This release runs the pandoc you installed and reads one `.bib` file, the way Due Credit 2.0.0 does.
What needs you to do something comes first.

**Changes that need you to do something:**

- **Install pandoc.** The built-in pandoc, which Take the Floor downloaded when you had none, is gone.
  Install pandoc from [pandoc.org](https://pandoc.org/installing.html). On a computer where you can't
  install programs, download pandoc's zip file, unpack it, and set the full path to `pandoc` under
  **Pandoc**. Without one, presenting says so. The built-in pandoc you downloaded before stays in your
  cache folder until you delete it: `~/.cache/obsidian-citation-core` on Linux,
  `~/Library/Caches/obsidian-citation-core` on macOS and `obsidian-citation-core\Cache` in
  `%LOCALAPPDATA%` on Windows. Only older versions of Due Credit and In the Open still use it.
- **Pandoc 3.0 and 3.1 are refused** with a message, because the check before a talk needs what pandoc
  3.1.1 added. Update pandoc, or set the full path to a newer one under **Pandoc**.
- **The Papers folder setting is gone.** The check before a talk now lists a link to a paper note when
  the note has the **Citation key property**, `citekey` by default, and your bibliography lacks its
  key. A note named for its key but without the property still cites. When Better BibTeX changes that
  key, though, a link to it shows as its words, and nothing warns you. Paper Trail writes the property
  for you.

**New:**

- The check before a talk is pandoc's own. When you present or export a PDF with a bibliography set,
  pandoc runs once with Take the Floor's filter and says which links would come out as plain text, so
  the list always agrees with the slides. A missing key comes with the one it most likely became, as
  "did you mean marsh2024a?". The preview doesn't ask.
- The list of lost citations before a talk no longer lists a link to a note you haven't written yet,
  like `[[Situated knowledge]]`, since no citation key has a space in it.
- **Citation style** is a list of the styles Zotero has installed, by the names Zotero shows, like
  "American Psychological Association 7th edition", starting with "Chicago author-date (pandoc's
  own)". Before, you typed a style's name or path. A style you set that way stays in the list.
- The settings say what they found. **Pandoc** says which pandoc Take the Floor found, like "Found
  pandoc 3.13 at /usr/bin/pandoc.", or what's wrong. **Bibliography** says how many works it found in
  the file. **Citation style** says when Zotero's styles folder has no styles. The settings look again
  when Obsidian starts, a moment after you change one, and when you close them.
- A **Bibliography** that isn't a `.bib` file, like a CSL JSON export, stops presenting with a message,
  and the settings say so too. Before, its links showed as plain text without a word.
- An old pandoc, from 3.1.1 to 3.6.3, is warned about each time you present or export a PDF, and under
  **Pandoc** in the settings. Before, it was once a session.
- On a Mac, pandoc is found where its installers put it, which an app started from the Dock doesn't
  see.
- Take the Floor reads the keys in your bibliography itself and hands them to its filter. On Windows,
  a bibliography under a user folder with a letter like ö in its name, as in Jörg, could go unread, and
  every citation came out as plain text.
- A pandoc path pasted with quotes around it, as Windows' "Copy as path" writes it, works under
  **Pandoc**.
- An image by reference of a note, `![x][r]` with `[r]: Notes.md`, is left out of the slides, as
  `![](Notes.md)` is.
- A note that starts with an invisible byte order mark, which some Windows editors write, keeps its
  properties off the slides.

## 0.3.1

- The plugin's styles now pass the community store's CSS checks without a warning. The slides
  look and behave the same as before.

## 0.3.0

- Templates give some talks a look of their own. Each CSS file in `Templates/Take the Floor` is a
  template, named after the file, and Settings → Take the Floor → **Template folder** can point
  somewhere else. Its rules reach only the slides of the talks that use it, on the screen, in the
  Speaker notes tab, in the preview and in the PDF. A picture next to the CSS file, like a logo, is found
  from there.
- A slide with an image and some text puts them side by side, with the image on the side where it
  is in your note. The image's shape decides its width, so a portrait photo leaves the text more
  room than a landscape one. An image more than twice as wide as it's tall stays above or below the text,
  and an image on its own fills the slide without running off it. A width in your note, like
  `![[photo.jpg|500]]`, is the most it takes.
- Checking whether slides fit, and exporting a PDF, now wait for the fonts your slides use. A PDF also
  waits for the pictures a template loads, like a logo, so they're in it.
- A caption under an image is smaller than the text, in your theme's muted colour, and the image
  leaves room for it.
- The first time you present or export a PDF, Take the Floor makes the template folder with one
  plain template in it, `Default.css`: black on white, in your computer's own font. It's yours to
  change, copy or delete. When the folder is there, even empty, it's left alone.
- A note picks its template with its `presentation` property, like `presentation: conference`. When
  you have templates and press Present or export a PDF for a note that doesn't name one, Take the Floor
  asks which to use, and puts your choice in that property. **No template** uses your theme, and puts
  `presentation: theme` there, so that talk isn't asked again.
- A note with a template's name, or `theme`, in its `presentation` property also gets the Present
  button. **No template** comes first in the list of templates, so Enter keeps the look a talk had.
  A note with `presentation: false` is shown in your theme without asking, and isn't written to.
- A slide whose text only reaches into the empty margin at the bottom no longer counts as cut off.
  It all shows on the screen, so the Speaker notes tab, the preview and the PDF now say it runs into the
  bottom margin, and the preview marks it in orange. A slide that really is cut off still gets the
  red mark and the same message as before.
- Mark your own screens, like the monitor on your desk, under Settings → Take the Floor → **Your
  screens**. While another screen is there too, such as a projector, the slides go to that one without
  asking, also when its cable comes out and back in.
- With one screen, the Speaker notes tab says so, and that a projector showing the same screen shows
  your notes too.
- After a cable comes out with more than one other screen, the slideshow goes back to the screen it
  was on. On Wayland desktops other than niri, the message says to drag it back, since Take the Floor
  can't move it there.
- Showing the slides again after hiding them is instant when you didn't edit the note. After an edit,
  it waits at most ten seconds for pandoc, and otherwise brings the slides back as they were.
- A dialog or menu opened in the slideshow's window shows over the slides, where you can close it.
  Before, it was hidden under them and held on to the clicker's keys.
- With Vim key bindings on, Esc in your note stays Vim's while the slides are hidden.
- A message in the Speaker notes tab no longer rebuilds the slide on screen, so a video or GIF on it
  keeps playing.
- On niri, a screen that's switched off isn't offered for the slides.

## 0.2.0

- The slideshow opens on the other screen straight away. Before, it showed up on your
  screen for a moment and then moved.
- Your speaker notes open in a tab of their own next to your note, so they get the
  whole width of the window. When the slides come back after you hid them to edit in
  Obsidian's main window, the notes tab comes to the front again, so your clicker and Space go to the talk.
- In your notes, the slide on the screen now takes two thirds of the width and the next
  one a third. In a narrow tab they're still above each other.
- While the slides are hidden, the slide in your notes has a crossed-out eye in its
  corner, so you can see at a glance that the room sees nothing.
- The mouse pointer shows on the slides while you move it, so you can point at
  something. It hides again after 3 seconds without moving.
- In another tab, such as a paper you open during questions, the arrow keys, Space, B,
  the full stop, F and Esc now work as they normally do in Obsidian. Page Down and Page
  Up, which a clicker sends, still change slides from anywhere. The other keys work as
  before in the notes tab and the slideshow.
- Hiding the slides makes the screen fully black, also when a CSS snippet gives the
  slides a background. Before, the room saw an empty rectangle in that colour.
- A CSS snippet can have photos dithered: grey, in six shades with a fine pattern, the way my
  site shows them. Set `--take-the-floor-dither: on` on `.take-the-floor-stage`, and put
  `nodither` in an image's description to keep it as it is.
- In your notes, clicking the next slide moves on to it, the same as the Next slide
  button.
- Your clicker also changes slides from a note you opened in a window of its own. Before,
  it only worked in Obsidian's main window and on the slides.

## 0.1.0

- **Present** shows a note as slides in a window of its own, with `---` between
  slides, and your speaker notes in a pane in Obsidian. Notes are your
  `%%comments%%`, and they never reach a slide.
- With a second screen, the slideshow fills it and your notes stay in Obsidian. With
  more than two, it asks which. On niri, Windows, macOS and X11 it moves there by
  itself. On other Wayland desktops you drag it, and F makes it fill the screen.
- A screen you connect during a talk gets the slideshow, and so does one that comes back.
- A note with the property `presentation: true` has a Present button in its title bar.
  **Present** also works on any other note, from the ribbon, the file menu or the
  command palette.
- Citations come out as in Due Credit. Each slide has the full reference of what
  it cites at its foot, and the reference list closes the talk.
- While you present, the page and arrow keys and the space bar change slides,
  wherever your cursor is, Escape ends the talk, and your computer won't lock or
  go to sleep.
- The notes pane shows the slide on the screen, the next one and a timer, and says
  when a slide is too long to fit. B, the full stop or the eye button hides the slides,
  and you can then edit your note and watch the slide change in the pane. Esc, the
  eye button or your clicker brings them back, with your changes.
- **Preview slides** opens a tab with every slide of a note, which updates as you
  save, and marks any that are too long.
- **Export slides to PDF** makes a PDF with one slide to a page, without your notes.
  It needs no LaTeX.
- The slides follow your Obsidian theme and CSS snippets.
