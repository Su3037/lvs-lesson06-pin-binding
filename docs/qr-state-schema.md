# QR state schema · `lvs06/1`

QR B on the lab encodes a link that opens the **current lab state** on a phone:

```
https://su3037.github.io/lvs-lesson06-pin-binding/?view=lab&lang=<zh|en>#state=<payload>
```

`payload` = base64url (no padding) of the UTF-8 JSON object below. The state is in the fragment, so it is never sent
to any server, and nothing is stored outside the reader's browser. Implementation: `site/js/snapshot.js`; tests:
`tests/snapshot.test.mjs`.

| Key | Type | Meaning |
|---|---|---|
| `v` | integer, must be `1` | schema version |
| `s` | string, one of the 16 lab example ids | which example's netlists to use |
| `d` | array of `[layoutDevice, schematicDevice]` | the device map as currently edited |
| `n` | array of `[layoutNet, schematicNet]` | the net map as currently edited |
| `k` | optional integer 0–999 | stepper position (absent = run complete) |
| `t` | optional `DEV.PIN` | selected terminal |

Only the edited table travels; the netlists come from the example, so a link cannot inject a new circuit.

## Bounds and validation

- Payload at most **1400** characters (QR version ≤ 25 at error-correction level M; typical links are 250–400
  characters). The encoder refuses to make a larger link and the card says so.
- Each map at most **32** entries; every id matches `^[A-Za-z0-9_.-]{1,32}$`; no duplicate keys.
- No other keys are accepted.
- Decoding rejects, with a named reason: `empty`, `too-large`, `not-base64url`, `not-json`, `not-an-object`,
  `unknown-field`, `version`, `scene`, `d-size` / `n-size`, `d-entry` / `n-entry`, `d-duplicate-key` /
  `n-duplicate-key`, `step`, `terminal`. A rejected link opens the default example with a banner naming the reason.
- A valid link restores exactly: `decode(encode(state)) = state` is tested on every example and on random edits, and
  the browser test decodes the rendered QR image with jsQR and compares the restored lab snapshot.

## Staleness

QR B is a snapshot. After any edit the card marks the code as stale ("this QR code is the state at HH:MM; later changes are not in it") until the
reader presses Refresh, so a phone never silently shows an older state.

## Versioning

A future change of meaning gets `v: 2`; version-1 links keep working only if the decoder still accepts `1`. Unknown
versions are rejected, never guessed.
