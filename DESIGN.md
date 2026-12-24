# DESIGN.md — 또유네 비디오

Idea: a yellow tape measure (height chart) runs down the page. Its marks are 또유's age (months up to 23, then one mark per year: 2살, 3살), computed from `site.birthday` and each video's `date`. Videos hang beside the age they were filmed at.

- **Color**: white page, brown-black ink, tape yellow `#ffcd38`. Red only for the 12-month mark and focus rings. Dark theme: `#1b1813` page, same tape. Tokens sit at the top of `styles.css`.
- **Type**: Gasoek One for the site name and tape numbers only. LINE Seed KR for everything else. Body 17px, nothing important under 15px.
- **Top**: site name, day count, newest video (picked from the data, no manual step).
- **Menu**: 전체 / years / 웨딩, follows the scroll. Years come from `date`. Search covers old and new titles.
- **List**: two columns on desktop; a video without a partner takes the full row (`layout()` in `app.js`). One column at 760px and below.
- **Wedding**: oldest first, because it reads as a story.
- **Playback**: inline, one at a time. `#v=VIDEO_ID` opens that video.
- **Phone**: 44px touch targets, all six tabs fit at 390px, newest video is full-bleed.
- **Avoid**: cream paper, polaroids, gradients, card shadows, slogans, heart emoji, pagination.
