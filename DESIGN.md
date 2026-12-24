# DESIGN.md — 또유네 비디오

Idea: a tape measure frames the page. **Years run across it, age runs down it.** The menu is a white ruler that the header drawings stand on; the yellow tape comes out of the case at the corner. Age marks (months up to 35, then one mark per year: 3살, 4살) are computed from `site.birthday` and each video's `date`.

- **Theme colors** (three, each with a fixed job):
  - Yellow `#ffcd38`: surfaces. Header, tape, play buttons.
  - Brown `#46301c`: main text. Site name, video titles, tape numbers, selected menu tab.
  - Rust `#8f4106` (`--accent`): anything about time, plus focus rings. Day count, dates, the 12-month mark, the tape case that shows the age today.
  - Neutrals: white page, grey-brown `#6f6557` for descriptions and quiet labels. Bright red, blue, green and pink appear only inside the small drawings.
  - Dark theme: `#1b1813` page, cream titles, accent becomes soft gold `#e3b05c`. Tokens sit at the top of `styles.css`; never hard-code a new color.
  - An aqua version (Pantone 2027) was tried and rejected by the owner.
- **Contrast**: text 4.5:1 or more, focus rings 3:1 or more. No white text on yellow, no yellow text on white.
- **Type**: LINE Seed KR only. Tokens: 14 / 16 / 17 / 20 / 24px for reading (`--t-*`), 26 / 44px for tape numbers (`--n-*`), plus the site name. Do not add sizes in between. The site name gets a thin same-color stroke because 700 is the heaviest cut; no ultra-heavy display font (owner found it too thick).
- **Space**: multiples of 4. Corners: 8px for pictures and the menu slide, full round for buttons and the search box.
- **Top**: site name, day count, sun/moon button (icon only, `aria-label` changes), and one scene of flat drawings in three overlapping clusters, small at the left and tall at the right, so it reaches up past the name. Sizes are in em and scale together. The case shows the age today. No video here: uploads are infrequent, so the newest one is simply first in the list.
- **Card**: title, date, description, in that order. The date is bold and full ink so it is easy to see.
- **Menu**: 전체 / years / 웨딩 on the ruler; a brown slide moves to the chosen one (`moveCursor()`). Always one row, always sticky, never more than six buttons: up to four years show directly, from five years on the three newest show and the rest open from "이전" as a grid (`RECENT_YEARS`). A chosen old year replaces the word "이전".
- **Search**: a box at the end of the ruler above 1080px; below that a magnifier icon that opens over the menu row. It looks through every video including the wedding ones. Closing it, or choosing a tab, clears it. No video count on screen (owner decision).
- **List**: two columns on desktop; a video without a partner takes the full row (`layout()` in `app.js`). One column at 760px and below.
- **Wedding**: oldest first, because it reads as a story.
- **Playback**: inline, one at a time. `#v=VIDEO_ID` opens that video.
- **Phone** (760px and below): the same corner of ruler and tape as on desktop (the owner preferred the vertical tape to horizontal age strips). The tape is 52px wide and the videos press against it and run to the right edge, so they stay large. 44px high touch targets or more; the menu fits at 360px.
- **Avoid**: cream paper, polaroids, gradients, card shadows, slogans, heart emoji, pagination.
