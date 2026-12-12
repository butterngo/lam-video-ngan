# Script file (step 4)

`samples/sample.script.json` (English) and `samples/sample-vi.script.json` (Vietnamese) are
complete examples. The file is JSON:

```
{
  "title": "...",
  "language": "en" | "vi",          // "vi" applies references/pronunciations.md
  "theme": "dark" | "light" | "black",
  "voice": { "engine": "edge" | "elevenlabs", "name": "<voice name or id>", "rate": 0 },
  "scenes": [ { "text": "...", "kind": "...", ...fields }, ... ],
  "takeaway": "the one copyable line",
  "captions": { ... }
}
```

## A scene

- `text`: the spoken line (what the voice says; also the subtitle). Scenes are read one after the
  other in one flowing passage (add `"passage": 2` to start a new voice call).
- `kind`: the picture. One of `compare`, `metaphor`, `route`, `phone`, `cta`, `waterfall`, `hub`,
  `loop`, `grid`, `equation`, `number`, `list`, `quote`, `diagram`, `source`, `title`. Field
  shapes: `template/src/types.ts` (the `Scene` interface) and `template/README.md`.
- Common fields: `title` (short headline, at most about 8 words), `hi` (the part of the title
  highlighted), `emoji` (a name from `template/public/emoji/`), `nodes`, `chips`, `tone`
  (`warn` red / `good` green), `illustration` (a small "illustration" pill for a made-up example).
- **Cues.** Any object may carry `"cue": "<word>"`: it appears when the voice says that word
  (matched on the scene's own words, accents and case ignored, prefix allowed). `subCue` -> the
  `subAt` field, any `<x>Cue` -> `<x>At`. Without a cue an item appears with the first word.

## Rules the file must obey (checked by the gate and the reviewer)

- The first scene's text names the pain or the benefit (default 2).
- The last scene is a `cta` carrying the takeaway and the save call to action (default 3).
- Total speech <= 45 s (default 1; `build_props.mjs` fails over it).
- Few words on screen: a title and a few chips; the picture carries the scene, not a sentence on a
  card.
- Anything made up carries `"illustration"`.
