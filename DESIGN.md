---
name: AECS English Studio
description: A blue paper plane above a mountain range introduces a quiet reading and practice space.
colors:
  ink: "#102448"
  blue: "#1754d8"
  line: "#d8e4f0"
  quiet: "#465d77"
  mist: "#f2f7fc"
  paper: "#ffffff"
typography:
  display:
    fontFamily: "Georgia, serif"
    fontSize: "clamp(64px, 7.4vw, 108px)"
    fontWeight: 500
    lineHeight: 0.98
    letterSpacing: "-0.04em"
  title:
    fontFamily: "Plus Jakarta Sans, sans-serif"
    fontSize: "23px"
    fontWeight: 700
    letterSpacing: "-0.03em"
  label:
    fontFamily: "Plus Jakarta Sans, sans-serif"
    fontSize: "12px"
    fontWeight: 700
    letterSpacing: "0.16em"
rounded:
  field: "12px"
  sheet: "22px"
  action: "40px"
spacing:
  inline: "12px"
  column: "30px"
  band: "76px"
components:
  primary:
    backgroundColor: "{colors.blue}"
    textColor: "{colors.paper}"
    rounded: "{rounded.action}"
    padding: "0 23px"
  secondary:
    backgroundColor: "#ffffff80"
    textColor: "{colors.ink}"
    rounded: "{rounded.action}"
    padding: "0 23px"
  field:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.field}"
    padding: "{spacing.inline}"
  navigation:
    backgroundColor: "#ffffffc7"
  sheet:
    backgroundColor: "{colors.paper}"
    rounded: "{rounded.sheet}"
    padding: "clamp(22px, 3vw, 42px)"
  skill:
    typography: "{typography.title}"
    textColor: "{colors.ink}"
---

# Design System: AECS English Studio

## Overview

**Creative North Star: "The Paper Plane"**

A folded blue plane links the masthead to the illustrated mountains. The dotted route brings the eye from the introductory copy toward the horizon. Leave clear sky around the headline.

Below the landscape, the page settles into a reading rhythm. Short descriptions, familiar icons and fine rules help students scan the four skills before choosing where to practise.

**Key Characteristics:**

- Navy Georgia headings with blue italic emphasis
- A translucent masthead over pale sky
- Open columns for discovery and white sheets for focused work

## Colors

### Primary

Use blue for the plane, links, line icons and main action. Keep the orange sun within the illustration. Library covers cycle through sky (#d9e9ff), mint (#c9efe7) and peach (#ffe0be) with a darker subject icon on each.

### Neutral

Use ink for headings and controls, quiet for explanations and line for dividers. Place white paper on mist in practice and account views.

## Typography

Georgia gives the introductory line its broad curves. Use the display settings for the hero, scaling down to 36–54px for section headings and 32px with 1.12 line height for sheet headings. On phones the hero uses clamp(56px, 14vw, 78px).

Plus Jakarta Sans carries navigation (14px, 600), skill titles and descriptions (15px with 1.7 line height for descriptions). Set the studio label in uppercase beside a short blue stroke. Use tabular figures for progress.

## Layout

Center content at 88% width up to 1180px. Give desktop sections 76px of vertical padding. Separate four equal skill columns with fine rules and 30px side padding. At 1050px and below, collapse navigation into a menu and use two unruled columns with a 32px gap.

At 760px and below, widen the wrapper to 90%, stack split sections and reduce section padding to 46px. Reserve 294px below the hero actions for the flight path. Keep two skill columns with 26px row gaps and 18px between columns.

## Elevation & Depth

The sticky header blurs passing content by 24px. Keep skills flat. Use a diffuse shadow on sheets (0 10px 32px #172f5210) and a blue shadow on primary actions (0 5px 14px #174cb626). The plane enters once over one second. Respect reduced motion.

## Shapes

Use pill ends on actions, smaller curves on fields and broad corners on sheets. A translucent circle behind each book icon echoes the sun. Preserve the sharp folds of the plane.

## Components

- **Navigation** keeps the plane and wordmark together. Links turn blue on hover. The desktop bar is at least 78px tall and the phone bar 66px.
- **Actions** pair a solid blue start link with a translucent outlined exploration link. Both are at least 52px tall on desktop. Hover darkens the primary to #0c3ca9 and fills the secondary with white. Disabled buttons use 65% opacity.
- **Fields** use a 1px #b9cbe2 border and 16px text. Keep the blue caret and the shared 3px #146bea keyboard outline with 4px offset.
- **Skill links** place a 32px line icon above the title and align a directional arrow with the title. Hover turns the title blue.
- **Sheets** group related practice or account controls inside a fine border. Allow long answers to wrap.
- **Book covers** pair each title with an illustration of its subject. Keep the icon near the upper right.

## Do's and Don'ts

### Do:

- **Do** keep the blue italic phrase on the second line of the hero.
- **Do** leave room for the flight path beneath the phone actions.

### Don't:

- **Don't** add individual shadows to the four skill links.
- **Don't** rely on cover color alone to distinguish books.
