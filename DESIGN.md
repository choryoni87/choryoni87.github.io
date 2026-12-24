# DESIGN.md — 또유네 비디오

Idea: a yellow tape measure (height chart) runs down the page. Its marks are 또유's age (months up to 35, then one mark per year: 3살, 4살), computed from `site.birthday` and each video's `date`. Videos hang beside the age they were filmed at.

- **Theme colors** (three, each with a fixed job):
  - Yellow `#ffcd38`: surfaces. Header, tape, play buttons.
  - Brown `#46301c`: main text. Site name, video titles, tape numbers, selected menu tab.
  - Rust `#8f4106` (`--accent`): anything about time, plus focus rings. Day count, dates, the 12-month mark, the tape case that shows the age today.
  - Neutrals: white page, grey-brown `#6f6557` for descriptions and quiet labels. Bright red, blue, green and pink appear only inside the small drawings.
  - Dark theme: `#1b1813` page, cream titles, accent becomes soft gold `#e3b05c`. Tokens sit at the top of `styles.css`; never hard-code a new color.
  - An aqua version (Pantone 2027) was tried and rejected by the owner.
- **Contrast**: text 4.5:1 or more, focus rings 3:1 or more. No white text on yellow, no yellow text on white.
- **Type**: LINE Seed KR for everything, bold (700) for the site name, tape numbers, titles and dates. The site name gets a thin same-color stroke because 700 is the heaviest cut. No ultra-heavy display font (owner found it too thick). Body 17px, nothing important under 15px.
- **Top**: site name, day count, and a decoration: a rust tape case (shows the age today, computed) sitting on the tape, with flat cut-out drawings of places from the videos. No video here: uploads are infrequent, so the newest one is simply first in the list (owner decision 2026-12-24).
- **Card**: title, date, description, in that order. The date is bold and full ink so it is easy to see.
- **Menu**: a brown line runs under it and the selected year stands on that line as a filled tab. 전체 / years / 웨딩, follows the scroll. Years come from `date`. Only the three newest years get a tab; older ones open from "이전" (`RECENT_YEARS` in `app.js`), so the menu stays at six tabs forever. Search covers old and new titles.
- **List**: two columns on desktop; a video without a partner takes the full row (`layout()` in `app.js`). One column at 760px and below.
- **Wedding**: oldest first, because it reads as a story.
- **Playback**: inline, one at a time. `#v=VIDEO_ID` opens that video.
- **Phone**: 44px touch targets, all six tabs fit at 390px; the header stays short enough that the first video shows on the first screen.
- **Avoid**: cream paper, polaroids, gradients, card shadows, slogans, heart emoji, pagination.
