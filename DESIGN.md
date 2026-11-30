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
typography:
  name:
    fontFamily: "Bricolage Grotesque, Arial Narrow, sans-serif"
    fontSize: "clamp(84px, 15vw, 216px)"
    fontWeight: 800
    lineHeight: 0.8
    letterSpacing: "-0.02em"
  display:
    fontFamily: "Bricolage Grotesque, Arial Narrow, sans-serif"
    fontSize: "clamp(48px, 7vw, 96px)"
    fontWeight: 760
    lineHeight: 0.95
    letterSpacing: "-0.03em"
  tab:
    fontFamily: "Bricolage Grotesque, sans-serif"
    fontSize: "16px to 22px, by record count"
    fontWeight: 750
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

One family, Bricolage Grotesque, self-hosted (weight 200 to 800, width 75 to 100%). Display sizes run narrow (76 to 82% width) and heavy; text runs at normal width.

### Hierarchy
- **Name:** the word Souldatov, 84 to 216px, 800, 78% width, line height 0.8. Once a page.
- **Display (h2):** 48 to 96px, 760, 80% width.
- **Tab:** 16 to 22px, 750, 85% width; its size and its tab's height grow with the style's record count.
- **Body:** 17px/1.55; leads 18 to 22px.
- **Label:** 15px, 600 (side titles, captions).

## Layout

Full-bleed sections on one gutter (16 to 56px). The crate (the records for sale) fills the first screen under the name and runs off the right edge as a horizontal scroll of compartments, one per style, each 190 to 260px wide (64vw on a phone). Section spacing 72 to 140px. The mixes sit as a sticky cover beside the sleeve-back tracklist from 900px; below that, one column.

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
- **Index card:** sleeve paper with a stock-coloured tab cut above its top edge, year at display size, a small mix cover at its foot.
- **Price sticker:** a circle on the front record of each compartment, marigold (sleeve paper on every fourth compartment's stock), rotated 9 degrees, straightening on hover.

## Do's and Don'ts

- Do use the real covers; never draw or stock-photo a record.
- Do keep the kraft field dominant and sleeve paper for reading.
- Don't add dark sections, neon, glass or gradients.
- Don't imitate material in CSS (bevels, inset holes, groove textures); draw forms flat.
- Don't put a kicker or label above a heading.
