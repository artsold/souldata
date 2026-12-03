---
name: Souldatov
description: A record bin you flip through. Kraft board, sleeve paper, ink and divider tabs cut from coloured card stock.
colors:
  kraft: "#c9a473"
  kraft-deep: "#a98252"
  kraft-edge: "#8c6a40"
  sleeve: "#f5f0e6"
  ink: "#1d1913"
  ink-soft: "#3d3226"
  tab-tomato: "#c23b20"
  tab-marigold: "#eaa922"
  tab-moss: "#3f6b3a"
  tab-pink: "#ec86a9"
  tab-cobalt: "#2747a6"
  tab-lime: "#c4d24a"
  tab-teal: "#1b7b76"
  tab-sky: "#8fbfe3"
  sun: "#f4cf3f"
  cream: "#f5efe1"
typography:
  display:
    fontFamily: "Bagel Fat One, Bricolage Grotesque, sans-serif"
    fontSize: "clamp(46px, 6.4vw, 92px)"
    fontWeight: 400
    lineHeight: 0.95
    letterSpacing: "-0.01em"
  tab:
    fontFamily: "Bagel Fat One, sans-serif"
    fontSize: "16px to 22px, by record count"
    fontWeight: 400
    lineHeight: 1
  body:
    fontFamily: "Bricolage Grotesque, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "Bricolage Grotesque, sans-serif"
    fontSize: "15px"
    fontWeight: 600
rounded:
  sleeve: "3px"
  card: "4px"
  tab: "14px 14px 0 0"
  pill: "999px"
spacing:
  gutter: "clamp(16px, 4vw, 56px)"
  section: "clamp(72px, 10vw, 140px)"
components:
  button-ink:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.sleeve}"
    rounded: "{rounded.pill}"
    padding: "0 22px"
    height: "48px"
  button-play:
    backgroundColor: "{colors.sleeve}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    height: "60px"
  divider-tab:
    textColor: "{colors.sleeve}"
    typography: "{typography.tab}"
    rounded: "{rounded.tab}"
    height: "44px to 74px, by record count"
  price-sticker:
    backgroundColor: "{colors.tab-marigold}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    size: "78px"
  index-card:
    backgroundColor: "{colors.sleeve}"
    textColor: "{colors.ink}"
    rounded: "{rounded.card}"
---

# Design System: Souldatov

## Logo

`logo/souldatov.svg` (the **Two decks** logo): "souldatov" on one line in tall Chango outlines, flared at the foot under a smooth wave, evenly spaced and smoothed into curves, its two o's replaced by a resting record (a soft, slumped disc wider than tall, its foot spread like the letters' feet, an off-round label ring and spindle hole), about three quarters of an o's height on the baseline: two turntables either side of the word. One colour: ink on kraft (the first screen), the small cut in the bar, cream on the ink footer (the thinned cream file, its label gap thinner so it never reads as an eye). The favicon and app icons in `logo/icons/` are one ink record on a kraft tile. Usage rules: `logo/README.md`. On the first screen the logo builds itself once in about 0.85 s: the letters rise from the baseline one by one, then the two records pop in from above, left then right, squash and settle. A faint slow turbulence moves the outline like smoke once it has settled. Both are off under reduced motion.

## Overview

The site is a record bin you dig through, in a light, organic register the client named "organic grooves". The page is kraft board; things you read are printed on sleeve paper; every style is a divider cut from coloured card stock. Real record and mix covers are the only pictures. Nothing glows, nothing is dark: it is a record shop in daylight.

## Colors

### Primary
- **Kraft** (#c9a473) is the page's field and owns most of every screen. Kraft deep (#a98252) is the bin's front board; kraft edge (#8c6a40) its top rim and the scrollbar.

### Secondary
- **Divider stock**, eight colours in a fixed order: tomato, marigold, moss, pink, cobalt, lime, teal, sky. One per style, never mixed inside one element. Dark stock (tomato, moss, cobalt, teal) carries sleeve-paper text; light stock (marigold, pink, lime, sky) carries ink.
- **Marigold** also marks price stickers, the selection colour, the play glyph and the close.

### Neutral
- **Sleeve** (#f5f0e6) is for reading surfaces only: the tracklist, index cards. **Ink** (#1d1913) for text, rules and the filled button; **ink soft** (#3d3226) for secondary text, 7:1 on sleeve and over 4.5:1 on kraft.

### Named Rules
- **One stock per thing.** A divider, a card's tab and its compartment share one stock colour; colours never blend or gradient.

## Typography

Two faces, both self-hosted. **Bagel Fat One** speaks loudly: section headings, divider tabs, price stickers, track positions, event years, the footer's place. **Bricolage Grotesque** carries everything people read: leads, body, buttons, captions.

### Hierarchy
- **Name:** the logo itself, never set as text.
- **Display (h2):** Bagel Fat One, 46 to 92px.
- **Tab:** Bagel Fat One, 16 to 22px; its size and its tab's height grow with the style's record count.
- **Body:** 17px/1.55; leads 18 to 22px.
- **Label:** 15px, 600 (side titles, captions).

## Layout

Full-bleed sections on one gutter (16 to 56px). The first screen is the logo across the top, the lead and buttons under it, then the crate (the records for sale) and runs off the right edge as a horizontal scroll of compartments, one per style, each 190 to 260px wide (64vw on a phone). Section spacing 72 to 140px. The mixes sit as a sticky cover beside the sleeve-back tracklist from 900px; below that, one column.

## Elevation & Depth

Depth comes from objects lying on each other, not from floating UI: covers cast soft downward shadows into the bin, sleeves behind the front record are darkened and scaled, the front board casts a shadow up onto the records. No hard offset shadows, no glows, no bevels or faked material.

## Shapes

Sleeves and cards have near-square corners (3 to 4px). Dividers and index tabs are cut with a rounded top (14px). Buttons and stickers are fully round. The record in the mixes section is a flat disc with a marigold label.

## Components

### Buttons
- **Ink:** filled ink pill, sleeve text, 48px tall; lifts 2px on hover, presses to 98%.
- **Play:** sleeve pill with a round ink disc and marigold triangle; the disc spins while hovered.

### Divider tab and compartment
- A button; pressing it flips the front record forward and down and brings the next one up. Hovering a compartment fans the records behind the front one.

### Cards / Containers
- **Event poster:** a card in its stock colour, the mix cover (or the gig's poster) on top, the year in Bagel, the title and the place.
- **Band:** the mixes sit on a moss band whose top and bottom edges roll in a seamless wave.
- **Price sticker:** a circle on the front record of each compartment, marigold (sleeve paper on every fourth compartment's stock), rotated 9 degrees, straightening on hover.

## Do's and Don'ts

- Do use the real covers; never draw or stock-photo a record.
- Do keep the kraft field dominant and sleeve paper for reading.
- Don't add dark sections, neon, glass or gradients.
- Don't imitate material in CSS (bevels, inset holes, groove textures); draw forms flat.
- Don't put a kicker or label above a heading.
