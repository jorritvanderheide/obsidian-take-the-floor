# Take the Floor

**Present a note as slides, with its links turned into real citations and your speaker notes on your own screen.**

Works well with [Due Credit](https://community.obsidian.md/plugins/due-credit),
which exports a note to Word, PDF or Markdown with the same citations,
and [Paper Trail](https://community.obsidian.md/plugins/paper-trail), which
turns your Zotero library into a reading queue, with a note for each paper. See
[Works well with](#9-works-well-with).

<br/>

![Obsidian Downloads](https://img.shields.io/badge/dynamic/json?logo=obsidian&color=%23483699&label=Downloads&query=%24%5B%22take-the-floor%22%5D.downloads&url=https%3A%2F%2Fraw.githubusercontent.com%2Fobsidianmd%2Fobsidian-releases%2Fmaster%2Fcommunity-plugin-stats.json)
![Obsidian Compatibility](https://img.shields.io/badge/Obsidian-v1.13.0+-483699?logo=obsidian&style=flat-square)
![Desktop only](https://img.shields.io/badge/platform-desktop-483699?style=flat-square)
[![Checks](https://github.com/jorritvanderheide/obsidian-take-the-floor/actions/workflows/ci.yml/badge.svg)](https://github.com/jorritvanderheide/obsidian-take-the-floor/actions/workflows/ci.yml)
[![License: EUPL-1.2](https://img.shields.io/badge/license-EUPL--1.2-blue?style=flat-square)](LICENSE)

<!-- SCREENSHOT images/hero: a slide with a citation and its reference at the foot on the external screen, and Obsidian on the laptop with the Speaker notes tab open -->

You wrote the talk in your vault, with your citations as links and your thoughts
next to them. Then the conference asks for slides, and all of it gets typed
again in another program, where `[[marsh2024]]` means nothing and the reference
list is something you do by hand on the last evening.

Take the Floor shows the note itself. A line of `---` starts a new slide, your
`%%comments%%` are your speaker notes, and each citation shows its full reference
at the foot of the slide. You press **Present**, the slides fill the other screen,
and your notes stay on yours.

<br/>

## 1 Installation

1. **Install pandoc,** which makes the slides, from
   [pandoc.org/installing](https://pandoc.org/installing.html). Take the Floor
   needs pandoc 3.6.4 or later, and it's tested with 3.13. On a computer where
   you can't install programs, as one your work manages, download pandoc's zip
   file instead, unpack it anywhere, and set the full path to `pandoc` under
   Settings → Take the Floor → **Pandoc**.
2. **For citations, export a `.bib` file from Zotero** with
   [Better BibTeX](https://retorque.re/zotero-better-bibtex/), a plugin for
   Zotero that its page explains how to install. Then, in Zotero, choose File →
   Export Library…, pick the format Better BibTeX, and tick Keep updated.
   Better BibTeX now updates the file every time you add a paper. Without a
   bibliography, links show as plain text.
3. **Install Take the Floor.** In Obsidian, go to Settings → Community plugins →
   Browse, search for "Take the Floor", and install and enable it. You can also
   find it on
   [its page in the plugin directory](https://community.obsidian.md/plugins/take-the-floor).

Take the Floor needs Obsidian 1.13 or later, on desktop.

<br/>

## 2 Getting started

1. **Point it at your bibliography.** In Settings → Take the Floor, set **Bibliography** to the
   .bib file Better BibTeX keeps up to date. Without it, every link shows as its text.
2. **Write a talk.** Any note works. Put a line of `---` between slides, with a
   blank line above it:

   ```markdown
   # Reading in public

   A claim about reading [[marsh2024]]. %%Say hello first.%%

   ---

   ## The second slide

   Words for the room. %%And something only you can see.%%
   ```

3. **Look at it.** Run **Preview slides** to see every slide in a tab, which updates
   when the note is saved.
4. **Present it.** Run **Present**. To have a button for it in the note's title bar,
   give the note the property `presentation: true`. The first time, Take the Floor makes
   the folder `Templates/Take the Floor` with a plain template in it, and asks which
   template this talk should use. [Section 6.4](#64-templates) explains.

With a second screen, the slides fill it and your notes open in the Speaker notes tab, in
the same group of tabs as your note. With one screen, the slides stay in a window, so you can rehearse. Before a
talk, try it once on the computer you'll use, to see that pandoc is installed there.

<!-- SCREENSHOT images/notes: the Speaker notes tab, with the slide on the screen, the next one, the timer and the notes -->

<br/>

## 3 Safety and quality

Presenting reads your note and shows it, without changing it. Take the Floor writes two
things in your vault: the name of a template, when you pick one for a talk, in that note's
`presentation` property, and a plain template to start from, the first time you present
or export a PDF.
The only other file it writes for you is a PDF you ask for, in a place you pick outside
the vault. Your speaker notes are taken out of the note before anything else happens, so
they can't end up on a slide or in a PDF. [Section 10](#10-network-and-file-disclosure)
lists exactly what it reads and writes.

It only connects to the internet to show what a slide or a template has from the web,
like an image or a font.
The programs it starts are the pandoc you installed and, when you use the niri window
manager, `niri`, to put the slides on the other screen.

The health report in Obsidian's plugin directory warns about two things. Both are part
of how it works:

- *Shell Execution* is pandoc and `niri`. Take the Floor starts them directly, without
  a shell in between, and starts nothing else.
- *Direct Filesystem Access* is for what Obsidian can't do for a plugin. Take the Floor
  reads your bibliography and citation style wherever you keep them, and the CSS file of a
  talk's template. It checks that the files in your settings exist. It puts the files
  pandoc needs in a temporary folder, and writes the PDF you asked for.

Every change is tested. Every release is built in public on GitHub, and you
can check that the file you installed is the one GitHub built.
[Section 10.5](#105-how-releases-are-built) shows how.

<br/>

## Table of contents

- [4 Documentation](#4-documentation)
- [5 Features](#5-features)
- [6 How it works](#6-how-it-works)
- [7 Commands](#7-commands)
- [8 Settings](#8-settings)
- [9 Works well with](#9-works-well-with)
- [10 Network and file disclosure](#10-network-and-file-disclosure)
- [11 Questions or issues?](#11-questions-or-issues)
- [12 Support](#12-support)
- [13 License](#13-license)

<br/>

## 4 Documentation

If you want to work on the plugin:

- [**Architecture**](docs/architecture.md) - How the code is layered, and what happens
  when you press Present.
- [**Settings**](docs/settings.md) - How settings are stored.
- [**Development**](docs/development.md) - Setup, tests, and releases.
- [**Compatibility**](docs/compatibility.md) - What a release may and may not change,
  so your settings, hotkeys, notes and CSS snippets keep working.

<br/>

## 5 Features

### 5.1 Writing a talk

- **A talk is a normal note** - It needs no special format, and it reads fine without
  the plugin. Due Credit can export it as it is.
- **Speaker notes that stay yours** - A `%%comment%%` on a slide is what you say over it.
- **Images placed for you** - A photo and some text on one slide go side by side, sized by the
  photo's shape. [Section 6.1](#61-what-happens-to-your-note) shows how.
- **A preview as you write** - **Preview slides** shows every slide, and marks one that's
  cut off at the bottom or comes close to the edge.
- **Your look** - Slides use the template you pick, or your Obsidian theme with **No template**.
  Your CSS snippets reach them too. [Section 6.3](#63-changing-how-slides-look) has the names.
- **A template for each kind of talk** - A template is a CSS file that only the talks using it
  get, like your university's look for a conference and a plain one for the lab meeting. Pick one
  the first time you present a note, and the note remembers it. Each CSS file in
  `Templates/Take the Floor` is one. [Section 6.4](#64-templates) shows how.

### 5.2 Citations

- **Links are citations** - `[[marsh2024]]` shows as "(Marsh 2024)", in the citation style
  you choose.
- **The reference at the foot** - Each slide has the full reference of what it cites, since
  nobody can turn back to an earlier slide. A closing slide lists them all.
- **Missing citations listed first** - With a bibliography set, a link that would come out as plain
  text is listed before the talk starts, with the key it most likely became when there's one close by.

### 5.3 During the talk

- **Your notes on your screen** - The Speaker notes tab shows the slide on the screen, the next one, a
  timer and your notes. Click the next slide to move on to it. A link in your notes opens
  that note, such as a paper during the questions.
- **A clicker just works** - Its Page Down and Page Up change slides anywhere in Obsidian, as
  long as one of its windows is the active one, even in another note.
- **Fix something in the middle** - Hide the slides, edit your note, and check the slide in
  the Speaker notes tab. When you show them again, the room sees the new version.
- **Start where you are** - **Present from this slide** starts at the slide your cursor is on. A
  talk that ended early, by a stray Esc perhaps, offers to go on from the slide it ended on.
- **No lock screen** - Your computer stays awake while the talk runs.
- **A cable that comes out** - The slides drop into a window on the same slide, so they don't
  cover your notes. They go back by themselves when the screen does, apart from on Wayland
  desktops other than niri, where you drag them back.

### 5.4 For after the talk

- **A PDF** - **Export slides to PDF** makes one with a slide to a page, without your notes.
  It needs no LaTeX, and it's also a good backup for a room where your laptop can't connect.

<br/>

## 6 How it works

### 6.1 What happens to your note

| In your note | On the slides |
| --- | --- |
| `---` alone on a line, with a blank line or a heading above | A new slide. |
| `%%comment%%` | Your speaker notes, in the Speaker notes tab. Never on a slide. |
| `<!-- comment -->` | Left out, and not in your notes either. |
| `[[marsh2024]]` | "(Marsh 2024)", and the full reference at the foot of the slide. |
| `[^1]` footnotes | At the foot of their slide, numbered from 1 on each. |
| `![[figure.png\|300]]` | The image, at most 300 pixels wide. |
| `$E=mc^2$` and `$$` math | The math. |
| A callout | A quote, with its title in bold. |
| `***` | A line on the slide. Only `---` starts a new one. |
| Other embeds, such as a note or a PDF | Left out. |
| A Mermaid diagram | Its code, as written. |

A slide with one image places it for you:

- **An image and text** go side by side. The image stays on the side where it is in your note:
  before the text, it's on the left. Its shape decides its width. A portrait photo gets a narrow
  column and leaves the text room, and a landscape photo gets more, never more than two thirds.
- **A very wide image,** more than twice as wide as it's tall, stays above or below the text, as
  in your note. Beside it, a panorama would be a thin strip.
- **An image alone,** under the slide's title or without one, fills the room the slide has left.
- **A width in your note,** like `![[figure.png|300]]`, is the most the image takes.
- **A caption,** a line in italics right under the image, goes under it, smaller, and the image
  leaves room for it.

A slide with two images, or with an image in a line of text, shows them as they come. So does a
title slide, one that starts with a level 1 heading (`# Title`).

Directly under a line of text, `---` makes that line a heading, as it does in Obsidian, so
it needs the blank line. Indented, or in a `:::` block, it stays a line on the slide. At
the very top of a note, it starts the note's properties.

A slide with too much on it is cut off at the bottom. The Speaker notes tab, the preview and the
PDF's message say which one it is. They also name a slide that runs into the empty margin at
the bottom. All of it still shows, but close to the edge, which can look cramped in the room.

### 6.2 Keys during a talk

| Key | |
| --- | --- |
| Page Down, Right, Down, Space | The next slide |
| Page Up, Left, Up | The previous slide |
| B, full stop | Hide the slides |
| F | Fill the screen, or stop |
| Esc | End the talk |

These keys work in the Speaker notes tab and on the slides. When you click into another tab, such as
a paper you open during questions, the keyboard is yours there, apart from Page Down and Page
Up. Those change slides from anywhere, because that's what a clicker sends.

While the slides are hidden, the keyboard is yours for editing. Esc, Page Up, Page Down or
the eye button bring the slides back on the same slide, so a clicker does too. With Vim key
bindings on, Esc in your note stays Vim's, and the clicker or the eye button brings them back. From Obsidian's
main window, the Speaker notes tab comes to the front again. Other keys
go to whatever has the cursor, and a dialog you open keeps its keys.

### 6.3 Changing how slides look

With **No template**, slides follow your theme. To change them, in a template or a
[CSS snippet](https://help.obsidian.md/snippets), use these names:

| Name | What it is |
| --- | --- |
| `.take-the-floor-stage` | The slide's 1920 by 1080 pixel area, scaled to the screen |
| `.take-the-floor-stage .slide` | One slide |
| `.take-the-floor-stage .slide.references` | The closing slide |
| `.slide-foot` | The foot of a slide |
| `.slide-reference` | A reference there |
| `.slide-note` | A footnote there |
| `.slide-split` | An image beside text, with `.slide-image` and `.slide-text` in it |
| `.slide-alone` | An image alone, with `.slide-image` in it |
| `--take-the-floor-gap` | The space between an image and its text, 80 pixels at first |
| `--take-the-floor-caption-room` | The room an image leaves under it for its caption, 96 pixels at first |
| `.take-the-floor-room` | Around the slide, on a screen that isn't 16:9 |

For example, to make your slides light on a dark theme, which is easier to read on many
projectors, set your theme's colours for them:

```css
.take-the-floor-stage {
  background: white;
  color: black;
  --text-normal: black;
  --text-muted: #444;
  --link-color: #0645ad;
  --link-external-color: #0645ad;
  --code-background: #eee;
  --h1-color: black;
  --h2-color: black;
  --h3-color: black;
  --blockquote-color: #333;
  --list-marker-color: #444;
}

.take-the-floor-room {
  background: white;
}
```

A theme can have more colours of its own, so check a slide with everything on it in **Preview
slides**. I tried this one on the Border theme, where inline code keeps its colour.

A snippet can also give photos the look of a print: grey, in six shades, with a fine pattern of
dots. Turn it on like this:

```css
.take-the-floor-stage {
  --take-the-floor-dither: on;
}
```

To keep one image as it is, such as a chart that needs its colours, put `nodither` in its
description: `![[chart.png|nodither]]`. An image from the web always stays as it is. Each photo is
dithered once, and a PDF has the same photos as the screen.

### 6.4 Templates

A template gives some talks a look of their own. Each CSS file in the folder
`Templates/Take the Floor` is a template, named after the file: `Conference.css` is the template
called Conference. You can choose another folder under Settings → Take the Floor →
**Template folder**.

The first time you present or export a PDF, and the folder isn't there yet, Take the Floor makes
it with one template in it, `Default.css`. That's black on white in your computer's own font,
which reads well on most projectors. The file is yours: change it, or copy it under another name
to start a second template. A template uses the names from
[section 6.3](#63-changing-how-slides-look), just like a snippet:

```css
.take-the-floor-stage {
  background: white url(logo.png) no-repeat right 40px top 40px / 160px;
  color: #1a1a1a;
  --h1-color: #c00000;
  font-family: "Source Sans 3", sans-serif;
}

.take-the-floor-room {
  background: white;
}
```

Its rules reach only the slides of a talk that uses it, on the screen, in the Speaker notes tab, in
**Preview slides** and in the PDF. A picture next to the CSS file, like `logo.png` above, is
found from there. Fonts installed on your computer work, and so does `@font-face` with a font
file next to the CSS file. `@import` and `@property` don't.

To style the slides only under a dark theme, write `.theme-dark & .slide`. The `&` stands for the
slides, so keep it right before `.slide`. Put somewhere else, it can reach the rest of Obsidian.

A note picks its template with its `presentation` property:

- **`presentation: conference`** uses `Conference.css`. Capitals don't matter, and the name
  Take the Floor writes when you pick a template is in lower case.
- **`presentation: true`, or no property,** asks which template to use when you press Present or
  export a PDF. Your choice goes in the note's `presentation` property, so it doesn't ask again.
- **`presentation: theme`** uses your theme alone, without a template. **No template** in the
  list writes this, so that talk isn't asked again either. It comes first in the list, so Enter
  keeps the look a talk had before you had templates.
- **`presentation: false`** says a note isn't a talk, so it has no Present button. **Present**
  still shows it, in your theme, and writes nothing.
- **If Obsidian shows the property as a checkbox,** a template's name in it is marked as the wrong
  type. It still works. To have it show as text, change the property's type to Text, in the menu
  of its icon in the note's properties.
- **With no CSS files in the folder,** every talk looks like your theme, and nothing asks. Keep
  the empty folder for this. When the folder is gone, Take the Floor makes it again with
  `Default.css`.

Only the CSS files directly in the folder count, so font files and pictures can go in a folder
inside it, like `url(fonts/Source.woff2)`.
A file called `true.css`, `false.css` or `theme.css` is left out, because the `presentation`
property already means something by those words.

**Preview slides** never asks. It shows a note that doesn't name a template in your theme. The
template is read when you press Present, so a change to its CSS file shows in your next talk. In
the preview, it shows the next time you save the note.

### 6.5 Getting to the other screen

- **On niri, Windows, macOS and X11,** the slides go to the other screen by themselves and
  fill it. With more than one other screen, it asks which. I test this on niri. I haven't
  tried it on a real second screen on the others yet.
- **Your own screens,** like the monitor on your desk, can be marked under Settings → Take the
  Floor → **Your screens**. While another screen is there too, such as a projector, the slides go
  to that one without asking, and go back to it when its cable comes out and back in. With only
  your own screens, they go to one of them as before. Each screen Take the Floor sees has a
  switch there, and one you marked stays in the list when it isn't connected, until you turn it off.
- **On other Wayland desktops,** an app can't move its own window. Drag the slideshow to the
  other screen, and press F.
- **With one screen,** the slideshow is a normal window.

<br/>

## 7 Commands

None of the commands come with a hotkey, so they won't clash with the ones
you already use. You can set your own in Settings → Hotkeys.

- `Take the Floor: Present` - Shows the open note as slides. It's also on the ribbon and on a
  note's right-click menu.
- `Take the Floor: Present from this slide` - Starts the talk at the slide your cursor is on, for
  rehearsing one part of it.
- `Take the Floor: Preview slides` - Opens a tab with every slide of the open note.
- `Take the Floor: Export slides to PDF` - Makes a PDF, with a slide to a page. It's also on a
  note's right-click menu. With Due Credit 2.4.0 or newer you'll find it there under
  **Export**, as **Slides as PDF**.

During a talk:

- `Take the Floor: Next slide`
- `Take the Floor: Previous slide`
- `Take the Floor: Hide or show the slides`
- `Take the Floor: End presentation`

<br/>

## 8 Settings

**Pandoc**

| Setting | Default | |
| --- | --- | --- |
| **Pandoc** | `pandoc` | Take the Floor runs the pandoc you installed, from [pandoc.org/installing](https://pandoc.org/installing.html). If you installed it, this can usually stay `pandoc`. If Take the Floor doesn't find it, give its full path, which also works for pandoc's zip file on a computer where you can't install programs. |

**Citations**

| Setting | Default | |
| --- | --- | --- |
| **Bibliography** | None | The `.bib` file that Better BibTeX's auto-export keeps up to date. A link to one of its keys, like `[[marsh2024]]`, shows as a citation on your slide, and any other link as its words. The file can be in your vault, or outside it with a full path, like `C:\Users\you\Zotero\library.bib`, or one starting with `~`. Leave it empty to present without citations. |
| **Citation style** | Chicago author-date (pandoc's own) | The styles Zotero has installed, by the names Zotero shows. To add one, install it in Zotero under Settings → Cite. For a `.csl` file Zotero doesn't have, choose **Another .csl file…** and pick it. |
| **Citation key property** | `citekey` | The property that holds a paper note's citation key. A link to a note with one cites that key, whatever the note is called. When Better BibTeX changes a key, the check before you present lists the link until the property has the new one. Paper Trail writes `citekey`. |

**Templates**

| Setting | Default | |
| --- | --- | --- |
| **Template folder** | `Templates/Take the Floor` | Each CSS file in this folder is a template for your slides. It uses the same class names as a CSS snippet, like `.take-the-floor-stage`. A note with `presentation: conference` in its properties uses `Conference.css`. |

**Screens**

| Setting | Default | |
| --- | --- | --- |
| **Your screens** | None | Turn on the screens that are yours, like the monitor on your desk. When another screen is there too, such as a projector, the slides go to that one without asking. With only your screens, the slides go to one of them as before. |

A setting that has to agree with your computer or your vault says so right under it, in the
settings. Under **Pandoc**, it says which pandoc it found, like "Found pandoc 3.13 at
/usr/bin/pandoc.", or what's wrong. Under **Bibliography**, it says how many works it found, so you
know it's the right file, or that the file isn't there or isn't a `.bib`. Under **Citation key
property**, it says when no note in your vault has that property. Under **Citation style**, it says
when Zotero's styles folder has no styles, and that **Another .csl file…** picks one from elsewhere. The settings look
again when Obsidian starts, a moment after you change one, and when you close them, so they're up to
date the next time you open them.

A style you typed under **Citation style** in an earlier version, as a name or a path to a `.csl`
file, stays in the list, so your talks keep their style.

<br/>

## 9 Works well with

I made these too. Each one does one thing and works on its own, but they fit
together nicely.

### 9.1 Due Credit

[Due Credit](https://community.obsidian.md/plugins/due-credit) exports a note to Word, PDF
or Markdown. It reads a note the same way Take the Floor does, with the same code. Its
**Insert citation** writes the links that Take the Floor shows as citations.

Give both plugins the same **Bibliography** and **Citation style**. Your talk and your chapter then
cite the same way, and your comments stay behind in both.

### 9.2 Paper Trail

[Paper Trail](https://community.obsidian.md/plugins/paper-trail) turns your Zotero library into
a reading queue, with a note for each paper. With Better BibTeX, those notes have the `citekey`
property, so a link to one of them cites that paper on your slide.

### 9.3 Loose Ends

[Loose Ends](https://community.obsidian.md/plugins/loose-ends) makes new notes from note templates.
A note template with `presentation: true` in its properties gives every new talk its Present button.
With the name of one of your slide templates there instead, like `presentation: conference`, every
new talk uses that look too.

### 9.4 In the Open

[In the Open](https://community.obsidian.md/plugins/in-the-open) publishes a note as a post on your
own website, if your site takes [Micropub](https://www.w3.org/TR/micropub/), an open standard for
posting to a website. It reads a note the same way Take the Floor does, with the same code. Give
both plugins the same **Bibliography** and **Citation style**, and a talk and a post cite the same
way.

<br/>

## 10 Network and file disclosure

Take the Floor runs entirely on your computer, and doesn't send anything of yours
anywhere. It only connects to the internet to load what a slide or a template has from the web:

- **Something from the web on a slide:** With `![](https://…/figure.png)` in your note, the slideshow
  window loads it from that site, as any web page would, and the same goes for a video, an embedded
  page or a style in HTML you wrote in your note. That site can see your IP address, your
  computer's address on the internet. A talk's images
  load when it starts, to measure the slides, and when you preview or export. Images in your vault
  stay on your computer.
- **Something from the web in a template:** A `url()` in a template's CSS with a web address in
  it, such as a font or a logo, loads from that site when a talk with that template is shown.
  That site can see your IP address. A file next to the CSS file stays on your computer.

### 10.1 What it reads

- **Notes:** The note you present, preview or export, as far as you've typed it. Also the citation
  keys of the notes it links to, and the images it shows. When a snippet or template turns on dithering, it
  reads those image files from your vault too, to make the grey version.
- **Templates:** The names of the files in your **Template folder**, to see which templates you
  have, and the CSS file of the template a talk uses, with the pictures and fonts it points to,
  when you present, preview or export it.
- **Bibliography:** The `.bib` file you set in **Bibliography**, when you present, preview or
  export, and for the settings, to say how many works it holds.
- **Citation style:** The one you chose from Zotero's styles folder (`~/Zotero/styles`), or the
  `.csl` file you picked with **Another .csl file…**, or a path saved under **Citation style** in
  an earlier version. For the settings, every style in that
  folder, to show its name in the list under **Citation style**.
- **Obsidian's settings:** Whether strict line breaks are on, from the vault's `app.json`.
- **The settings tab:** The properties of every note, to say when no note has your **Citation key
  property**. Nothing keeps them. The settings read these, the bibliography and the styles when
  Obsidian starts, a moment after you change a setting, and when you close them. Also the names of
  the files in your **Template folder**, to list your templates, when Obsidian starts and when the
  folder changes.
- **Open notes:** The properties of each open note, to see whether it has a `presentation` property.
- **Your screens:** The screens Obsidian can see, with their names and, on niri, their serial
  numbers, when Obsidian starts, when you press Present and when one comes or goes.
- **On niri:** The list of screens, workspaces and windows, with each window's title, of all your
  apps, to find the slideshow and the screen it goes to. Nothing keeps them.
- **Your PATH:** each folder on it, and on a Mac the folders its installers use (`/usr/local/bin`,
  `/opt/homebrew/bin`, `/Library/TeX/texbin`), for pandoc.

### 10.2 What it writes

Take the Floor writes nothing in your vault, apart from its settings and these two things:

- **The template folder:** When you press Present or export a PDF and your **Template folder**
  isn't there, it makes the folder, with `Default.css` in it. A file already in your vault is
  never changed. When the folder is there, even empty, nothing is written.
- **A note's template:** When you press Present or export a PDF for a note that doesn't name one
  of your templates, and you pick one, its name goes in that note's `presentation` property, in
  place of what was there, such as `true` or a name you don't have. **No template** puts `theme`
  there. Obsidian writes it, as when you
  edit a property yourself, and nothing else in the note changes. Obsidian does write the
  properties out again, which drops a `#` comment in them. When there are no templates, nothing
  is written.

And outside your vault:

- **The PDF:** Only the file you pick in the save dialog, never inside your vault.
- **Temporary files:** Each time it makes slides, the files pandoc needs from Take the Floor (its
  filters), the note's properties, the citation keys of the paper notes it links to and
  of your bibliography, the report of the check before a talk and pandoc's result go in a temporary
  folder. They're removed afterwards.

### 10.3 What it stores

- **Settings:** Its own `data.json` in the plugin folder. That includes the names of the screens you
  mark as yours, with their serial numbers on niri, so it knows them again.
- **Your layout:** Obsidian saves its open windows in the vault's `workspace.json`, the slideshow and
  the Speaker notes tab too. They close at the next start, and they hold no slides or notes.

### 10.4 What it runs

- **Pandoc:** The one you set in **Pandoc**. When you present or export a PDF with a bibliography
  set, it runs twice: first a quick run that checks which links would come out as plain text, then
  the slides themselves. The preview, and a talk that makes its slides again after you edit, only
  make the slides. Each time, Take the Floor first asks pandoc its version (`pandoc --version`), and
  the settings tab does too, to say which pandoc it found: when Obsidian starts, a moment after you
  change a setting, and when you close the settings. Pandoc can read and write anything you can.
- **Niri:** `niri msg`, only when niri is running, to read the lists above, open the slideshow on the
  other screen and give the focus back to Obsidian.

Nothing else runs. While a talk runs, it also asks your system to keep the screen awake, and it
stops asking when the talk ends.

### 10.5 How releases are built

Every change I push is built, checked with [ESLint](https://eslint.org/) and
the official [Obsidian ESLint plugin](https://github.com/obsidianmd/eslint-plugin),
and tested with [Vitest](https://vitest.dev/). Nix builds it a second time,
on its own.

Releases are built by GitHub Actions from the tagged code, after the same
checks. A release only goes out when its tag matches the version in
`manifest.json`, and every action it uses is pinned to an exact version. Each
release comes with a signed attestation from GitHub, which records what it
was built from. To check that the `main.js` you installed is the one GitHub
built:

```sh
gh attestation verify main.js --repo jorritvanderheide/obsidian-take-the-floor
```

The citation tests run through a real pandoc, always the same version, in
[obsidian-citation-core](https://codeberg.org/BW20/obsidian-citation-core),
which holds the citation code. A release only uses a version of it that
passed them, so a change in pandoc's output shows up as a failing test before
it reaches you.

<br/>

## 11 Questions or issues?

Have a look at the [FAQ](FAQ.md) first. It covers the things people run into
most, like a slideshow that stays on the wrong screen. If something still doesn't
work, or you have an idea, please
[open an issue](https://github.com/jorritvanderheide/obsidian-take-the-floor/issues/new/choose).
Found a security problem? Please report it privately, the way the
[security policy](SECURITY.md) explains.

The code lives on [Codeberg](https://codeberg.org/BW20/obsidian-take-the-floor),
with a copy on [GitHub](https://github.com/jorritvanderheide/obsidian-take-the-floor).

<br/>

## 12 Support

Take the Floor is free. If it's useful to you and you'd like to give something
back, you can do that on Liberapay:

[![Donate](https://liberapay.com/assets/widgets/donate.svg)](https://liberapay.com/BW20)

<br/>

## 13 License

Copyright © 2026 Jorrit van der Heide. Licensed under the [EUPL-1.2](LICENSE).
Open Sans, from [`fonts/`](https://codeberg.org/BW20/obsidian-citation-core/src/branch/main/fonts) in obsidian-citation-core, is under the
[SIL Open Font License 1.1](https://codeberg.org/BW20/obsidian-citation-core/src/branch/main/fonts/OFL.txt).
