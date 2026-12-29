# Mobile verification

What was checked for the phone experience, how, and what was not. All automated checks run in Chromium (Playwright
1.63) with phone emulation (390 × 844, `isMobile`, `hasTouch`) on 2026-12-28. Design: `mobile-design.md`; link format:
`qr-state-schema.md`.

| Check | How | Result |
|---|---|---|
| QR A decodes to `?view=mobile&lang=..#films` | `tests/browser.mjs`: screenshot of the rendered QR, decoded with jsQR | PASS |
| QR B decodes to the exact lab link, and opening it on an emulated phone restores the same lab snapshot (example, table, step, selected terminal) | `tests/browser.mjs` | PASS |
| QR B marks itself stale after an edit | `tests/browser.mjs` | PASS |
| Encoder output decodes to the exact URL for every lab example, partial steps and selected terminals | `tests/snapshot.test.mjs` (qrcode-generator → PNG → jsQR) | PASS |
| Invalid links (bad version, bad base64url, unknown field, unknown example, too many entries, bad ids, duplicate keys, bad step or terminal, too large) are rejected with a reason | `tests/snapshot.test.mjs`; browser: a version-2 link opens the default example with a banner naming `version` | PASS |
| Phone lab: only the lab, tabs switch panes (Verdicts shows the terminal table, hides the editor) | `tests/browser.mjs` | PASS |
| Phone view (`?view=mobile`): no element wider than the 390 px viewport outside scroll containers, page does not scroll sideways | `tests/browser.mjs` | PASS |
| View switch Auto / Phone / Desktop changes the layout and the URL | `tests/browser.mjs` | PASS |
| Lab buttons and selects at least 44 px tall in the phone layout | CSS rule (`site/css/site.css`); checked by eye on screenshots | PASS (by inspection) |
| Guide at the top names the three codes | `tests/browser.mjs` | PASS |
| Sync: off by default; on, the sync QR decodes to the link; the phone follows the film frame; next chapter, play and pause on the phone drive the video; editing stops following; switching off reaches the phone | `tests/browser.mjs` (two pages, BroadcastChannel) | PASS |
| Sync over MQTT between two separate browser contexts, encrypted, through a local broker | `tests/browser.mjs` + `tests/helpers/mini-broker.mjs` | PASS |
| Sync message validation | `tests/sync.test.mjs` | PASS |
| Sync through the real public brokers, two separate browsers, against the live site | `tests/browser.mjs --base …` in the Pages workflow (GitHub runner) | PASS |
| Real iPhone (Safari) and Android (Chrome) | not available in the build environment | NOT TESTED |
| Camera scanning of a printed or on-screen code with a real phone | not available | NOT TESTED |
| Web Share sheet on a real phone | the button falls back to copying when `navigator.share` is missing; the real sheet was not exercised | NOT TESTED |
