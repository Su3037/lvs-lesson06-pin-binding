# Mobile design

The lesson is meant to be followed on a phone as well as a desktop. Five entry points, explained to readers at the top of the page ("Learn with your phone: three QR codes"):

| Entry | URL | What the reader sees |
|---|---|---|
| Phone lab bench, default example (header QR, top right of the page on a computer; hidden in the phone layout) | `?view=lab&lang=..` | only the lab with the default example, and a link to the full course |
| Whole course on a phone (QR A, in the films section) | `?view=mobile&lang=..#films` | the full page in the phone layout, starting at the films |
| Lab state on a phone (QR B, in the lab) | `?view=lab&lang=..#state=…` | only the lab, restored to the scanned state, with a link to the full course |
| Phone bench that follows the film (sync QR, beside the player, after switching on "Sync to phone") | `?view=sync&lang=..#room=<id>.<key>` | the lab alone with a follow bar; see `sync-protocol.md` |
| Normal visit | no query | Auto layout |

## View switch: Auto / Phone / Desktop

In the top bar. `html[data-view]` holds the choice (stored in `localStorage` as `lvs06-view`, and written to the URL
as `?view=` when not Auto); `html[data-layout]` is the effective layout: in Auto it follows
`matchMedia('(max-width: 760px)')`, otherwise the choice. Desktop on a phone keeps a minimum width so the reader can
pan rather than see a broken grid.

## Phone layout rules (`:root[data-layout="phone"]` in `site/css/site.css`)

- Single column (hero, lesson, lab, mistakes, film navigation); content width at most 520 px with 14 px margins; the
  lesson TOC and the top nav are hidden.
- The module nav scrolls sideways on its own; the page itself never scrolls sideways (tested at 390 px).
- Wide tables sit in a `.table-wrap` that scrolls inside itself.
- Films: the player and the Try it panel stack in one column; film cards in two columns.
- Lab: four sticky tabs (Table / Picture / Steps / Verdicts) instead of the desktop grid; lab buttons and selects are
  at least 44 px tall; terminals in the picture are tap targets (`rect.pick`, keyboard focusable, `role="button"`);
  row editors are native `<select>`s so the phone's own picker is used.
- QR cards stack the code above the actions.

## QR cards (`site/js/qrcard.js`)

Each card shows the code (SVG, encoded locally by the vendored qrcode-generator, byte mode, level M), the link text,
and four actions: Open, Copy link, Share (Web Share API when present, otherwise copy), Download PNG. QR B also has
Refresh and a stale notice (`qr-state-schema.md`). No network service is used to make or read a code.

## Phone-only lab (`?view=lab`)

Shows the lab alone with a banner: either "Lab state restored from the link", or the reason a link was
rejected and that the default example was opened instead. An "Open the full lesson" link goes to `?view=mobile&lang=..#lab`.
