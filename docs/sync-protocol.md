# Phone sync: a lab bench that follows the film

Beside the film player there is a **Sync the lab** card with a **Sync to phone** switch, off by default. Switching it
on makes a new room and a QR code. A phone that scans it opens `?view=sync&lang=..#room=<id>.<key>`: the lab alone,
with a follow bar on top. While the film plays on the computer, the phone shows the frame on screen as a lab state
(example, table, step, selected terminal), with the chapter, time and caption. From the phone you can play, pause and
jump to the previous or next chapter. Editing the table on the phone stops following (the film no longer overwrites
the learner's edits) until **Follow the film** is switched back on. Switching the computer's switch off sends a
goodbye and closes the room; a new switch-on makes a new room and a new code.

## Channel (shared with the DRC lesson)

`site/js/sync/sync.js` and `site/js/sync/mqtt-ws.js`, copied unchanged from Su3037/drc-lesson04-spacing (`sync.js` at commit
`115f9a3`, `mqtt-ws.js` at `9ae54aa`, MIT). The sites are static, so the two devices meet on public MQTT-over-WebSocket brokers that need no
account: `broker.hivemq.com:8884`, `broker.emqx.io:8084`, `test.mosquitto.org:8081` (wss). Messages go to every
reachable broker and are de-duplicated.

- The room is two random 128-bit values, `<id>.<key>`. The id names the MQTT topic; the **key never leaves the two
  devices**: it is only in the URL fragment, which browsers do not send to servers.
- Every message is AES-GCM encrypted with that key (topic as associated data), so brokers and anyone guessing the
  topic see only ciphertext. A message from the same role is ignored, so a host never hears another host.
- A link can never choose the broker. Tests set `DRC_SYNC_TRANSPORT = 'broadcast'` (BroadcastChannel) or
  `DRC_SYNC_BROKERS` (a local test broker, `tests/helpers/mini-broker.mjs`) before the page loads.
- Public brokers are best-effort services. If none is reachable the card stays at "waiting"; the rest of the lesson
  is unaffected, and QR B (lab state in the link) still works without any channel.

## Messages (`site/js/phone-sync.js`, version 1)

Inside the encrypted envelope, every message is validated field by field (`checkMessage`, `tests/sync.test.mjs`).

| From | `k` | Fields |
|---|---|---|
| computer | `state` | `film`, `vlang`, `t`, `dur`, `playing`, `cue`, `title`, `caption {zh, en}`, `chapters [{cue, t, title}]`, `lab {scene, binding, step, sel}` or null |
| computer | `bye` | switch turned off |
| phone | `hello` | asks for the current state |
| phone | `cmd` | `play`, `pause`, `seek` (`t`), `chapter` (`dir` ±1), `film` (`film`) |

The computer sends `state` when the picture changes (debounced to about 6 per second at most) and once a second
while it plays; a heartbeat resends the whole state every 3 s even while paused, because public brokers deliver
at QoS 0 and a message can be lost (every message carries the full state, so one arrival is enough to catch up); `lab` is exactly what "Try this frame in the lab" would hand over (`timeline.labHandoff`), so the
phone and the in-page lab always agree. Ids, terminals and steps use the same limits as the QR state schema.

## What the phone shows per film

| Film | Phone bench |
|---|---|
| Story | the binding board of each cue (wrong net, missing row, case difference, NAND); title and geometry cues show "no lab picture" |
| Concise | the copy / sort steps as partial states, validation, every terminal, the wrong-net example, gaps, types, duplicates |
| Advanced | direction and case, sorting, complete vs correct, fixed labels, the NAND2 and crossed devices, source audit, empty tables |
| Lab walkthrough | no lab state (the film shows screenshots of the page); the phone still shows chapter, time and controls |

## Tests

- `tests/sync.test.mjs`: room format and parsing, message validation for both directions.
- `tests/browser.mjs`: switch off by default; on, the QR decodes to the sync link; a phone page follows a seek to
  the same scene, its next-chapter and play / pause buttons drive the video, editing stops following, switching off
  reaches the phone. A second test runs two separate browser contexts through a local MQTT broker, so the
  encrypted MQTT path is exercised end to end.
- Against the deployed site (`node tests/browser.mjs --base https://su3037.github.io/lvs-lesson06-pin-binding/`, run by
  the Pages workflow on a GitHub runner): two separate browsers meet through the real public brokers, the phone
  follows a seek and its next-chapter button moves the video. (The local-broker test is skipped there, because an
  https page cannot open the runner's plain ws:// test broker.)
- Not tested: real phones.
