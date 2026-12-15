# Frequently asked questions

Can't find your answer here? Please
[open an issue](https://github.com/jorritvanderheide/obsidian-take-the-floor/issues/new/choose).

- [Getting it to run](#getting-it-to-run)
- [The other screen](#the-other-screen)
- [Slides](#slides)
- [During a talk](#during-a-talk)
- [The PDF](#the-pdf)
- [Other](#other)

## Getting it to run

### "Couldn't find pandoc. If you installed it, set the full path to it in Settings → Take the Floor. …"

Take the Floor runs the pandoc you installed, and it didn't find one on your PATH, or on a Mac in
the folders its installers use. Obsidian doesn't always see the same PATH as your terminal, so it can
miss a pandoc that's there. To find yours, run `which pandoc` (macOS, Linux) or `where pandoc`
(Windows) in a terminal, and set Settings → Take the Floor → **Pandoc** to the path it shows.

If that finds nothing, install pandoc from [pandoc.org](https://pandoc.org/installing.html), and
restart Obsidian. On a computer where you can't install programs, download pandoc's zip file, unpack
it anywhere, and set **Pandoc** to the full path of the `pandoc` program inside it. Do this before you
travel, because the room may have no internet.

### "Couldn't find pandoc at "…". Check the path in Settings → Take the Floor, or set it back to "pandoc"."

The path in **Pandoc** doesn't lead to a pandoc. Fix the path, or set it back to `pandoc`, and Take the
Floor uses the pandoc on your PATH.

### "Couldn't run pandoc at "…". Check the path in Settings → Take the Floor: it should be the pandoc program, not the folder it's in."

Something is there at the path in **Pandoc**, but it isn't a program Take the Floor can start. Usually
it's a folder. After you unpack pandoc's zip file, for example, it's easy to set the path to the folder
you unpacked, like `pandoc-3.13`, where it should be the program inside it. That's `bin/pandoc` in that
folder on macOS and Linux, and `pandoc.exe` on Windows. The code in brackets at the end of the message,
like `EACCES`, is what your computer said.

### "Your pandoc is version …, and it needs to be 3.6.4 or later. Update pandoc, or set the full path to a newer one in Settings → Take the Floor."

The pandoc Take the Floor found is older than 3.1.1, and can't read the links in your note at all.
Update it from [pandoc's website](https://pandoc.org/installing.html). If you have a newer pandoc
somewhere else, set its full path in **Pandoc**.

### "Your pandoc is version …, which turns some citations into plain text. Update it to 3.6.4 or later."

Pandoc 3.1.1 to 3.6.3 runs, but a key with a colon or a link to a heading can come out as plain text.
Take the Floor says this each time you present or export a PDF, and under **Pandoc** in the settings,
and your slides still show. Ubuntu 24.04 and Debian 13 install a pandoc like this. Update it from
[pandoc's website](https://pandoc.org/installing.html), or set the full path to a newer one in
**Pandoc**.

### "Pandoc stopped before it finished, without saying why. Try again, and if it keeps happening, please open an issue."

Pandoc ended without an error of its own, often because the computer was short of memory, or something
stopped it. Try again. If it keeps happening, please open an issue with the note, or a copy of it that
still does it.

### "Pandoc stopped without saying why (exit code …). Try again, and if it keeps happening, please open an issue."

The same, with pandoc's exit code in the brackets, which helps when you open an issue.

### "There's no bibliography at …"

Settings → Take the Floor → **Bibliography** points at a file that isn't there. Point it at the `.bib`
file Better BibTeX exports, or clear it to present without citations. A path in your vault is relative
to the vault, and one outside it starts with `/`, `C:\` or `~`.

### "Take the Floor reads a .bib file, and … isn't one, so no link would become a citation. Point Settings → Take the Floor → Bibliography at Better BibTeX's .bib export."

Settings → Take the Floor → **Bibliography** points at a file of another kind, like a CSL JSON export.
Take the Floor reads citation keys from a `.bib` only. In Zotero, choose File → Export Library…, pick
the format Better BibTeX, tick Keep updated, and point **Bibliography** at the `.bib` file it saves.

### "Take the Floor couldn't read the bibliography at …. Check that the file is there and that you can open it."

The bibliography is there, but Take the Floor couldn't open it. Usually another program has it locked,
or your user account isn't allowed to read it. Check that you can open the file in a text editor, then
try again.

### "There's no citation style at …"

The style chosen under **Citation style** is no longer in Zotero's styles folder, `~/Zotero/styles`.
Maybe you removed it in Zotero. Pick another one there, or install it again in Zotero (Settings → Cite).
If you picked the file with **Another .csl file…**, it was moved or deleted: pick it again where it
is now.

Take the Floor only finds the styles in that folder. If you moved Zotero's data folder, the list has
only Chicago author-date and **Another .csl file…**, and the settings say so under **Citation
style**. Choose **Another .csl file…** at the end of the list, and pick the style in the `styles`
folder of your Zotero data folder.

### "Take the Floor couldn't read the citation style. Check that you can open the file, or choose another style in Settings → Take the Floor → Citation style. (…)"

The style chosen under **Citation style** is there, but Take the Floor couldn't open it. Usually your
user account isn't allowed to read it, or the path points at a folder. The path and what your system
said are at the end, in brackets. Check that you can open the file in a text editor, or choose
another style under **Citation style**.

### "… asks for the template …, and your template folder has no CSS files yet."

The note's `presentation` property names a template, and the folder in Settings → Take the Floor →
**Template folder** has no CSS files. That happens with a note from another computer, or from a vault
template. Add a CSS file by that name to the folder, like `Conference.css` for
`presentation: conference`, or take the name out of the note's `presentation` property.

### "… asks for the template …, and Take the Floor can't find templates in …, because Obsidian doesn't show folders whose name starts with a dot."

Settings → Take the Floor → **Template folder** points at a folder like `.slides`, which Obsidian
keeps out of your vault, so its files can't be read as templates. Choose a folder without a dot at
the start of its name, and move your CSS files there.

### "… asks for the template …, and there's no template by that name."

**Preview slides** says this when the note's `presentation` property names a template you don't have,
for example after you renamed its CSS file. Fix the name in the property, or press **Present**, which
asks which template to use and puts it there.

### "There's no template called …. Which one should these slides use?"

The note's `presentation` property names a template your template folder doesn't have, for example
after you renamed or moved its CSS file. Pick one, and its name goes in the property, in place of the
old one.

### "Take the Floor couldn't read the template …. Check that you can open its CSS file, or pick another template in the note's presentation property. (…)"

The template is in your template folder, but Take the Floor couldn't open its CSS file. Usually your
user account isn't allowed to read it, or another program has it locked. The file and what your system
said are at the end, in brackets. Check that you can open the file in a text editor, then try again.
You can also put another template's name in the note's `presentation` property.

### "Take the Floor couldn't make your template folder with Default.css in it. Check that you can write to your vault there, or choose another folder in Settings → Take the Floor → Template folder. (…)"

When you present or export a PDF and the folder in Settings → Take the Floor → **Template folder**
isn't there, Take the Floor makes it, with `Default.css` in it to start from. This time it couldn't
write there. Usually your user account isn't allowed to write to that part of the vault, or the disk
is full. A folder name with `:`, `*` or `?` in it can't be made either.
The file and what your system said are at the end, in brackets. Fix what it says, or choose a folder
you can write to.

### "The properties of … have a mistake in them, so Take the Floor can't present it."

The block at the top of your note isn't valid. Open the note in source mode, where Obsidian shows
what's wrong. A `---` on the very first line starts that block, so a first line of `---` meant as a
slide break does this too.

## The other screen

### The slides stay on my laptop

Take the Floor only sees one screen, or your desktop doesn't let an app move its window. Check that
your system sees the other screen. Then drag the slideshow across, and press F to make it fill the
screen. On Wayland desktops other than niri, this is the only way.

### "Take the Floor sees one screen, so the slides are in a window here. If a projector shows this same screen, the room sees your notes too, so set it to extend your desktop."

The projector, or your system, mirrors your screen, so there's no second screen to put the slides on.
That's fine for rehearsing. For a talk, set the display to extend your desktop, in your system's display
settings or with the projector key on your keyboard, then end the talk and press Present again.

### "Take the Floor can't move windows on this desktop. Drag the slideshow to the other screen, and press F to make it fill the screen."

You're on a Wayland desktop other than niri, where an app can't place its own window. Drag it as the
message says. This shows in the Speaker notes tab, and the talk runs normally.

### "Take the Floor couldn't move the slideshow to the other screen, so it stays in a window here. …"

Something went wrong while moving it, and the brackets at the end say what. The talk runs normally.
Drag the window across, and press F. If it keeps happening, please open an issue with that text.

### The slides are on the wrong screen

The slides go to the screen Obsidian isn't on. So if Obsidian is on the big monitor, the slides go to
your laptop. Move Obsidian to the screen you want to keep, end the talk, and press Present again. At a
desk with a monitor and a projector, mark the monitor under Settings → Take the Floor → **Your screens**,
and the slides go to the projector without asking.

### "Your system doesn't give this screen a name, so Take the Floor can't tell it from another one the same size, and can't remember it."

This shows under **Your screens**, often on Linux outside niri. Many screens have the same size, so
marking this one would mark every projector of that size too. Take the Floor asks which screen to use
when there's more than one.

### "The other screen is gone, so the slideshow is in a window here, on the same slide."

The cable came out, or the screen turned off. The slides leave fullscreen so that they don't cover your
notes, and they go back by themselves when the screen returns. Press F if they don't fill it. On a
Wayland desktop other than niri, the message says to drag them back yourself, since an app can't move
its window there.

### The other screen says "no signal" for a moment

That's the screen finding the signal after you plug it in, and it usually passes. Wait a few seconds
between unplugging and plugging in.

## Slides

### My `---` didn't start a new slide

It needs a blank line above it, or a heading. Directly under a line of text, `---` makes that line a
heading, as it does in Obsidian. It also has to start at the beginning of the line, and it does nothing
in a code block, a quote, a list or a `:::` block. `***` is a line on the slide and never a new one.

### My `---` is only a divider. How do I keep it from starting a new slide?

A normal note can have `---` in it, and nothing happens unless you press **Present**. To keep a line in a
talk, write `***`.

### Why doesn't this note have a Present button?

The button shows on a note whose `presentation` property is `true`, a template's name or any other
value apart from `false`, because plenty of notes have a `---` that's only a divider. **Present** still works on any note, from the command palette, the ribbon or the
note's right-click menu.

### "Take the Floor found … slides in …, and pandoc made a different number, so your notes could show over the wrong slide."

This usually means a line of `---` inside an HTML block, such as a `<div>`, which can't end a slide. Move
it out of the block. If there's none, it's a bug, so please open an issue with the note.

### "Slide … is too long, so its end is cut off."

There's more on that slide than fits. The Speaker notes tab, the preview and the PDF's message say which one. Split
it with a `---`. A slide that cites many works has a long foot too.

### "Slide … runs into the bottom margin. It all shows, but close to the edge."

Everything on that slide is still visible, but it reaches into the empty space your theme or snippet keeps
at the bottom of a slide. It can look cramped on a projector. Take something out, or split the slide with a
`---`. If it looks fine to you, you can leave it.

### A link came out as plain text

The link's key isn't in your bibliography, or the note it links to has no key. Usually Better BibTeX
changed the key, or its auto-export hasn't run since you added the paper. When you present or export a
PDF, pandoc first checks which links would come out as plain text, and Take the Floor lists them, with
the key it most likely became when there's one close by, like "did you mean marsh2024a?". The preview
doesn't ask. A link to a note of your own is meant to show as its words.

A paper note needs the **Citation key property**, `citekey` by default, or a name that is its key.
The property is also what keeps the check. A note named for its key but without the property cites as
long as the key stays the same. When Better BibTeX changes that key, a link to it shows as its words,
and it isn't listed. [Paper Trail](https://community.obsidian.md/plugins/paper-trail) writes the
property for you.

### My Mermaid diagram, embedded note or Dataview table doesn't show

Slides are made by pandoc, which doesn't know these. A Mermaid diagram shows as its code, and embedded
notes, PDFs and Dataview, Tasks and Bases blocks are left out. An image of the diagram works.

### How do I make my slides light on a dark theme, or add a logo?

The built-in `Default.css` template is light. With **No template**, slides follow your theme, which may
be hard to read on a projector, so check it in the room. To change them, add a CSS snippet or a template
with the names in [section 6.3 of the README](README.md#63-changing-how-slides-look). The example in
[section 6.4](README.md#64-templates) adds a logo.

### How do I give one talk a different look from the others?

Make a template for it, as [section 6.4 of the README](README.md#64-templates) shows. A template is a CSS
file in your template folder, `Templates/Take the Floor` at first. The first time you present a note,
Take the Floor asks which template to use, and puts its name in the note's `presentation` property. You
can also type it there yourself.

### Why does my template change nothing outside the slides?

Its rules only reach the slides of a talk that uses it, so a rule for `body` or the rest of Obsidian
does nothing. Start each rule from `.take-the-floor-stage`, as in the README. A rule that depends on
something outside the slides, like a dark theme, needs `&` right before `.slide`. The `&` stands for
the slides, as in `.theme-dark & .slide`.

### Can I stop it from asking which template to use?

It asks when you have templates and a note doesn't name one. Name a template in the note's `presentation`
property, or in the note template you make new talks from, and it won't ask. For your theme alone, choose
**No template**, which puts `presentation: theme` in the note, or type that there yourself. To never be
asked, take the CSS files out of your template folder and keep the empty folder. A note that already names a template then
stops with "… asks for the template …, and your template folder has no CSS files yet.", so take the
name out of its `presentation` property.

### Where does Templates/Take the Floor come from?

Take the Floor makes it the first time you present or export a PDF, with one plain template,
`Default.css`, to start from. It's yours to change or delete. When you delete the whole folder, it's
made again the next time, so keep the folder, even empty, if you don't want templates.

### Why does the reference appear twice?

Each slide shows the reference of what it cites, because nobody can turn back, and a closing slide
lists them all. Under a style that cites in footnotes, a slide shows the footnote, and a work cited again
gets the style's short form, with the full one on the closing slide.

## During a talk

### My clicker doesn't change slides

A clicker sends Page Down and Page Up, which work anywhere in Obsidian, as long as one of its windows is
the active one. Check that the talk is
still running, and that no dialog is open, since a dialog keeps its keys. If yours sends something else,
please open an issue with what it sends.

### Can I edit a slide during the talk?

Yes. Hide the slides with B, the full stop or the eye button. The keyboard is then yours for your note, and
the slide changes in the Speaker notes tab about a second after you stop typing. The Speaker notes tab opens in the same
group of tabs as your note, so drag it to the side to watch the slide while you type. Esc, your clicker or the eye button
brings the slides back, with your changes. If you were in Obsidian's main window, the Speaker notes tab comes to
the front again. While they show, the slides don't change, so nobody watches you type.

### "Your last change didn't work, so the slides stay as they were."

Pandoc couldn't make slides from the note as it is now. The brackets say why. Fix it and carry on, or
show the slides. The last ones that worked stay.

### "Making slides from your changes took too long, so they came back as they last were. Hide them again to try once more."

Showing the slides again waits up to ten seconds for pandoc to make them from your changes, so the room
doesn't look at a black screen for longer. The slides are as pandoc last made them. Hide them again, and
showing them makes them from your changes once more.

### Esc doesn't bring the slides back

With Vim key bindings on, Esc in your note is Vim's while the slides are hidden. Use the clicker, Page
Down, Page Up or the eye button.

### A dialog shows on the slides

A dialog or menu you open while the slideshow's window is active opens there, over the slides, so you can
see it and close it. The room sees it too. Press Esc, then click Obsidian's main window first next time.

### Esc ended my talk

While the slides show, Esc ends the talk. Press **Present** to start again. It starts from the first slide,
and any changes since are in it.

### Will my computer lock during a long answer?

Take the Floor asks your system to stay awake for as long as the talk runs. I've tested this on Linux, and
it can't overrule every company's policy, so try it on your own computer first.

### Do notifications show on the screen?

The slides have a window of their own, and Take the Floor doesn't control your system's notifications. Turn
on do not disturb before a talk.

## The PDF

### "… is inside your vault. Take the Floor doesn't save exports there. Please save it somewhere outside the vault."

An export is a file Take the Floor makes, and your vault is for what you write. Apart from its settings,
it only writes `Default.css`, when your template folder isn't there yet, and a template's name in a
note's `presentation` property. Save the PDF somewhere else, and drag
it in if you want it there.

### "Take the Floor couldn't save …. Close it if another program has it open, or pick another folder. (…)"

The PDF was made, and writing it to the file you picked failed. On Windows that's usually the old
PDF still open in a reader, which locks the file. It can also be a folder you can't write to, or a
full disk. What your system said is at the end, in brackets. Close the PDF, or export to another
folder.

### Does the PDF have my notes in it?

No. They're taken out before the slides are made.

### The PDF is dark

It uses the talk's template, as your slides do. With **No template**, it follows your theme. To change it,
pick a light template, use a CSS snippet, or switch your theme before you export.

## Other

### "Take the Floor ran into something it didn't expect. This is a bug. Please open an issue, and say what you were doing. (…)"

Take the Floor met an error nobody wrote a message for. It isn't something a setting can fix. Please
[open an issue](https://github.com/jorritvanderheide/obsidian-take-the-floor/issues/new/choose) with the
whole message, what you were doing, and your Take the Floor, Obsidian and pandoc versions. The text in
brackets at the end helps most.
