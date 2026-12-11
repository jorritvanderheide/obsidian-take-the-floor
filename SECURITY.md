# Security policy

## Supported versions

Security fixes go into the latest release of Take the Floor. Older releases don't
get separate fixes, so please update before you report.

## Reporting a problem

Please don't open a public issue for a security problem. Report it privately
through GitHub instead:

https://github.com/jorritvanderheide/obsidian-take-the-floor/security/advisories/new

Include the Take the Floor, Obsidian and pandoc versions, your operating system,
and the steps to reproduce it. I'll look into your report before anything about
it is made public.

## What counts

Take the Floor does only a few things:

- It runs the pandoc you installed on the note you present, preview or export. It first asks pandoc
  for its version, and the settings tab asks too, to say which pandoc it found. When you present or
  export a PDF with a bibliography set, pandoc runs twice: a quick run that checks the citations, then
  the slides.
- It runs `niri msg`, only when niri is running, to read your screens, workspaces and the
  titles of your windows, put the focus on the other screen so the slideshow opens there,
  move the slideshow, and give the focus back to Obsidian.
- It shows slides in a window of Obsidian's, with what's in your note made safe by Obsidian's
  own HTML sanitizer. An image, video, embedded page or style from the web on a slide is loaded
  from that site, and so is a web address in a template's CSS.
- It reads that note and the citation keys of the notes it links to, the image files on its slides
  when a snippet or template turns on dithering, your bibliography, your citation style, the names of the files in your template folder and the CSS file of the template a talk uses, whether strict line breaks are on in your vault's settings, the properties of
  your open notes, and the folders on your PATH, and on a Mac the folders its installers use, to find
  pandoc. The settings tab reads the properties of every note, your bibliography to count its works,
  the names of the files in your template folder, and the styles in Zotero's styles folder for its
  list of citation styles.
- When you present or export and your template folder isn't there, it makes it, with the
  built-in `Default.css` in it. It never changes a file that's already there.
- When you pick a template for a note that doesn't name one of your templates, it writes the
  template's name, or `theme` for **No template**, in that note's `presentation` property, in
  place of what was there, through Obsidian, and nothing else in the note. Obsidian writes the properties out again, which drops a
  `#` comment in them.
- It writes a PDF to the file you pick in the save dialog, never inside your vault. Each time it
  makes slides, it writes the files pandoc needs to a temporary folder and removes them
  afterwards.
- It stores its settings in its own `data.json`, with the names of the screens you mark as yours,
  and their serial numbers on niri.

[Section 10 of the README](README.md#10-network-and-file-disclosure) has the details. Anything
that does one of these is a security problem:

- makes Take the Floor run a program other than pandoc and `niri`,
- makes it write somewhere you didn't choose, or anything in your vault but its settings, a
  template you picked, in that note's `presentation` property, and `Default.css` in a template
  folder that wasn't there,
- lets a template's CSS reach anything outside the slides of the talk that uses it, other than
  through a rule that puts `&` somewhere else, which the template's own author wrote,
- lets the text of a note change what pandoc reads, writes or runs,
- runs a script from a note in the slideshow window or the preview,
- puts your speaker notes or HTML comments on a slide or in a PDF,
- or makes Take the Floor connect anywhere other than an address in your own note or in a
  template's CSS.

The plugin directory's health report warns that Take the Floor executes programs and uses the
filesystem directly. Those are pandoc, `niri` and the files above, as
[section 3 of the README](README.md#3-safety-and-quality) explains.

A site you link something from can see that a slide loaded it. That's how the web works. Problems
in pandoc itself aren't covered. Please report those to [pandoc](https://github.com/jgm/pandoc).

A bug that shows the wrong text, or leaves something out, is serious too, but it isn't secret. Please
report it as a normal issue, so others can see it.
