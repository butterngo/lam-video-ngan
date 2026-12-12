# Video review rubric — v1

The reviewer scores one stage of a short vertical video from the evidence pack only. The pack
builder (`remotion/channel/tools/review-pack.mjs`) copies the Common part and the section of
the stage being reviewed into each pack as `rubric.md`; the item ids below are the keys of
`review.json`.

## Common

### Scale (every item, 0-10, whole numbers)

- 10 — nothing to point at; a careful viewer would not notice a flaw.
- 8-9 — good; one small spot that does not hurt the video.
- 6-7 — a clear problem in one place a viewer would notice.
- 3-5 — problems in several places, or one that hurts the message.
- 0-2 — fails the item outright (for `confidential`: anything confidential is visible at all).

Anchor every score to something you can point at: a frame file and its time, a transcript
time, or a line of an input file. Two reviewers on the same pack should land within one point.
Do not drift upward because the work "looks fine" overall. A score you cannot ground in the
pack is `null` with the reason "not in the pack: …" — only when the pack really lacks the input
(for example no script was given); never use `null` to avoid a judgement.

### Pass rule

- `overall` = the MINIMUM of the scored items, never the average.
- `pass` = every scored item ≥ 8.
- Below pass, the draft goes back to the builder with the top 3 fixes (at most 3 loops) before
  anything is sent to the owner. The owner still gives the final okay; a pass is not that okay.

### House rules the items refer to

- **Safe zone (TikTok / Reels UI).** On a 1080x1920 frame every title, card, number and
  subtitle stays inside the box left 60, right 170, top 220, bottom 480 px (so x 60-910,
  y 220-1440). Backgrounds may bleed to the edges; text may not. The overlay frames show the
  app UI mock as dark bands and the safe box as green lines: any text under a dark band or
  across a green line is a crossing.
- **Pronunciation** follows the project's `references/pronunciations.md` (the respelling
  table for the draft voice, for example "AI" spoken as "ây ai" in Vietnamese). A respelling
  not in the table is a fault (the builder must ask, not invent one). The on-screen text keeps
  the original spelling.

  In a Whisper transcript a respelled word shows as its sound, not its spelling; judge whether
  the voice said the respelling, not whether Whisper spelled it.
- **Confidential, never on screen:** user folder paths (a drive-letter user folder, `/home/…`), emails,
  usernames, tokens / keys / secrets, account / tenant / subscription ids, IPs and hostnames,
  employer or client names and their project ids, customer or
  personal data. Anything of this kind readable in any frame scores `confidential` 0-2, even
  when small or blurred but legible.
- **Numbers:** every number on screen has a source in the script with reliability medium or
  high. A low-reliability source never puts a number on screen.
- **Labels:** a simulated demo, made-up figure or illustrative scene carries a label on screen
  ("simulated" / "illustration", or the channel language's word for it) where the script says
  so (or where it obviously is one).
- **Shorts (house defaults, `references/rules.md`):** the spoken length is at most 45 s (hard
  gate), one tip, one story, readable on a phone. The first spoken sentence names the pain or
  the benefit (no recap, no "what is X", no logo intro). One copyable takeaway with a save
  call to action. The words speak to the scroller ("you"). The script compared itself with 2-3
  top videos on the topic before it was written.

## Stage: idea

Pack: the idea card, the audience research file, the content ledger when found, and any other
research notes given. Judge whether the idea is worth building, from these files only.

- `idea.pain_evidence` — The pain is named in the viewer's words and backed by evidence: links,
  counts of how often it appears, engagement, ranked by frequency × engagement. A pain stated
  without links or counts scores ≤ 4.
- `idea.research_depth` — The research actually opened and watched 20+ items (Facebook,
  TikTok, YouTube Shorts) and read their comments, with per item: link, length, engagement,
  hook, format, what viewers ask or complain about. Under 20 real items, or web-search
  descriptions only, scores ≤ 3.
- `idea.no_repeat` — The content ledger and past research were checked and quoted; the pain +
  angle + prompt is not one already covered. No sign the ledger was read scores ≤ 4.
- `idea.three_questions` — The card answers (1) what the video is about, its value and what
  that claim rests on; (2) real knowledge: sources each with where it came from (knowledge id
  or https url) and reliability high/medium/low with why; (3) why people will like it and
  follow the page (series promise, recurring format, what the next video gives).
- `idea.gate_honesty` — The value-gate scores (pain, audience, viewer value, hook,
  competitors with links of videos actually watched, edge, format, real proof, the 3
  questions) each carry evidence; overall = minimum; no score rose without new evidence;
  nothing is built while a score is below 9. Scores without evidence, or an average, ≤ 4.

## Stage: script

Pack: the script file (narration, on-screen text, shot plan, sources table) and the idea card
when given. Judge the script before anything is built.

- `script.hook` — The first spoken sentence names the viewer's pain or the benefit and fits in
  about 2-3 s. A hook that starts with a greeting, a recap, the channel, a logo or a definition
  ("what is X") scores ≤ 5.
- `script.one_thing` — One story, one number at most as the anchor, one takeaway the viewer can
  do after watching. Two stories or a list of tips ≤ 5.
- `script.length` — Estimated spoken length is at most 45 s (hard gate: over 45 s scores ≤ 3).
  Count the spoken words at the voice's pace (about 3 words per second for Vietnamese
  syllables, about 2.5 per second for English) plus about 0.4 s per slide change. State your
  estimate in the reason.
- `script.takeaway` — One copyable takeaway (a prompt, a rule, a checklist line) is shown on
  screen near the end and a save call to action asks the viewer to keep it. No takeaway or no
  save CTA ≤ 5.
- `script.speaks_to_viewer` — The narration addresses the scroller ("you", their situation),
  not a lecture about a topic. A neutral encyclopedia voice ≤ 5.
- `script.competitors` — The script (or its idea card) names 2-3 top videos on the topic that
  were actually watched, with links, and says what this one does differently. None ≤ 4.
- `script.sources` — Every number or factual claim shown or spoken has a row in the sources
  table with a url or knowledge id and reliability medium or high. A number from a low source
  scores ≤ 2.
- `script.labels` — Simulated or illustrative scenes are marked to carry a "simulated" /
  "illustration" label on screen.
- `script.pronunciation` — The spoken text uses only the respellings in the pronunciation table
  (no invented respelling); on-screen text keeps the original spelling.
- `script.visual_first` — Each shot names the picture that carries it (diagram, emoji scene,
  screen proof); on-screen text is short (a title of at most about 8 words, a few chips). Shots
  that are only a sentence on a card ≤ 5.
- `script.safe_zone` — The shot plan keeps text in the safe box (nothing planned at the very top,
  the right edge or the bottom caption area) and uses a 9:16 frame.
- `script.confidential` — Nothing confidential is planned on screen (no real paths, emails, ids,
  employer or client names); demos use a clean demo folder.

## Stage: draft

Pack: frames (clean and with the UI overlay), contact sheets, the Whisper transcript with word
times, per-frame "said" words, the script when given and a reference contact sheet (a finished
episode of the series) when given. Judge the rendered video.

Look:

- `look.alignment` — Items sit on one axis, equal-width items are equal, a block is centred,
  nothing is crooked, cut off or overlapping. Name the frame of the worst case.
- `look.visual_first` — A picture (diagram, emoji scene, screen proof) carries each scene; text
  is little. Scenes that are a sentence on a card ("text cards") score ≤ 4 when most scenes are
  like that.
- `look.density` — Each frame is neither empty (a lone word on a flat background) nor crowded
  (more than about 5 elements fighting for attention).
- `look.readability` — Clear hierarchy (one main thing per frame), text large and contrasted
  enough to read on a phone at the contact-sheet size.
- `look.consistency` — Matches the style of the reference sheet (palette, type,
  emoji/diagram language, subtitle card). `null` only when no reference is in the pack.
- `look.safe_zone` — No text crosses the safe box on any overlay frame.

Content:

- `content.text_matches_speech` — What is on screen (title, subtitle headline, chips) matches
  what is being said at that moment (see `frames.json` "said"). A headline that says something
  the voice does not say, or says it a scene early or late, is a fault; name the frame.
- `content.narration_match` — The transcript says the approved narration: no missing or extra
  sentences or words that change meaning. `null` only when no script is in the pack.
- `content.pronunciation` — Words are heard as the pronunciation table respells them; nothing is
  mispronounced in a way that changes the word.
- `content.numbers_sourced` — Every number on screen has a medium/high source in the script.
  With no script, judge whether numbers carry an on-screen source tag; untagged numbers ≤ 5.
- `content.labels` — a "simulated" / "illustration" label present where the video shows a
  simulation or an illustration (or where the script requires it).
- `content.confidential` — Nothing confidential in any frame (see house rules). Any readable
  path, email, token, id or employer name scores 0-2.
- `content.hook` — The first 2-3 s (first frame + first words) name the pain or the benefit; no
  recap, no definition, no logo intro.
- `content.takeaway` — One copyable takeaway the viewer can act on is on screen near the end,
  with a save call to action.
- `content.length` — Duration at most 45 s (hard gate: longer scores ≤ 3).

## Stage: final

Pack: frames of the final and of the approved draft side by side at the same times, both
transcripts and their word diff, loudness of the final, and the captions given. The final is a
voice swap of an approved draft; judge that nothing else drifted.

- `final.no_drift` — The final's transcript says the same words as the approved draft (the word
  diff shows only voice / Whisper noise, no added, removed or changed sentence).
- `final.visual_same` — Side-by-side frames show the same scenes, text and order; only timing
  shifts that follow the new voice.
- `final.pronunciation` — Words are heard as the pronunciation table says for the final voice.
- `final.loudness` — Integrated loudness −16 LUFS ± 1.5 and true peak ≤ −1 dBTP (lam-video-ngan's
  narration target).
- `final.captions` — Captions present for each platform the owner posts to, each names
  the pain in its first line, carries no confidential data and no claim the video does not
  make.
- `final.safe_zone` — No text crosses the safe box on any overlay frame of the final.
- `final.confidential` — Nothing confidential in any frame of the final or in the captions.
