# Changelog

What changed in each release of Take the Floor, newest first.

## Unreleased

- The list of lost citations before a talk no longer lists a link to a note you haven't written yet,
  like `[[Situated knowledge]]`, since no citation key has a space in it.
- Several bibliographies, and CSL JSON. Put each file on a line of its own under **Bibliography**,
  like your own library and a lab's group library, and a link to a key in any of them cites. A CSL
  JSON `.json`, as Zotero exports it, works as well as a `.bib`. Before, a link to a paper in a CSL
  JSON file showed as plain text. The settings tab now says when a file is of a kind Take the Floor
  can't read keys from.
- **Choose a citation style** under **Citation style** lists the styles Zotero has installed by the
  names Zotero shows, like "American Psychological Association 7th edition", and fills in the
  setting for you.
- The settings say when Due Credit, In the Open or Paper Trail uses another bibliography, citation
  style, papers folder, citation key property or pandoc, and a **Copy from …** button takes over
  its values. To do this, Take the Floor reads their settings when Obsidian starts and after you
  change one of its own.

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
