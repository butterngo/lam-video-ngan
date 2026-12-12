# Pronunciations (editable)

The spoken text is respelled with this table before it goes to the voice. The on-screen text and
the subtitles keep the original spelling. `scripts/build_props.mjs` and `scripts/make-video.mjs`
read every `| word | spoken |` pair in the tables below, so add a row to teach the voice a word.

Rules:

- Match is case-insensitive and ignores punctuation; a row may be a phrase of up to 3 words
  (`second brain`).
- It is applied when the script's `language` is `vi` (or `"respell": true`). English scripts with an
  English voice need no table.
- Never invent a respelling for a word you are not sure of: listen to the draft, then add the row.
- A multilingual / paid voice usually reads English as written; keep only the rows it gets wrong.

## Example: Vietnamese draft voice (vi-VN-NamMinhNeural)

Written by the project's author for the free Vietnamese voice; replace it with your own words.

| Word | Spoken | Word | Spoken |
|---|---|---|---|
| AI | ây ai | ontology | ôn tô lo gy |
| database | Đa ta bây | second brain | xé cần brên |
| company brain | căm pơ ni brên | agent | ây giần |
| harness | ha nít | model | mo đồ |
| team | tim | file | phai |
| code | cốt | chat | chát |
| ChatGPT | chát ji pi ti | Claude | cờ lốt |
| Claude Code | cờ lốt cốt | CLAUDE.md | cờ lốt chấm em đi |
| Custom instructions | cớt tầm in xtrắc sần | Project | pờ rô giéc |
| Graphiti | gờ ra phi ti | Neo4j | ni ô pho giây |
