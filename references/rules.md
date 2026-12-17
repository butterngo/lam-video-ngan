# House rules (the defaults)

These are the defaults lam-video-ngan ships with. They come from a creator who made many shorts and
watched what viewers skipped. Change them in your fork, but change them on purpose: every gate
and rubric item refers to them.

## 1. Spoken length is at most 45 s (hard gate)

A short that runs long loses the scroller before the takeaway. Count the time from the first
spoken word to the last. `scripts/build_props.mjs` measures it from the voice's own word times
and exits 3 when it is over 45 s; the reviewer scores `script.length` / `content.length` at 3
or less. The fix is always cutting, never a faster voice. Rough budget: about 3 spoken words per
second plus 0.4 s per scene change, so about 110-120 words for 45 s.

## 2. The first sentence names the pain or the benefit

Not a recap of the last video, not "X is what", not a logo or a channel intro, not a greeting.
The viewer decides in 2-3 s. Good: "Your AI forgets your rules in every new chat." Bad: "Hi
everyone, in today's video we look at memory."

## 3. One copyable takeaway with a save call to action

Near the end, one line the viewer can copy and use now (a prompt, a rule, a checklist line), shown
on screen, then "save this". Saves are the signal that a short was useful; a takeaway nobody can
copy is not saved.

## 4. Speak to the scroller

Address "you" and their situation in their words (from the pain note). Do not lecture about
the topic.

## 5. Know what already exists, and say what is different

Before scripting, ask the owner what already exists on this pain (videos, posts or guides they
know, links they paste). The script says what yours does differently (a better proof, a shorter
path, a real before/after). If you have nothing different, pick another topic. Never go browsing
a social site for this.

## 6. One story, one tip, at most one number

A number needs a medium or high reliability source; a low source never puts a number on screen.

## 7. Safe zone

On 1080x1920 keep every title, card, number and subtitle inside: left 60, right 170, top 220,
bottom 480 px (conservative house values, not an official platform spec). The app UI covers the
search bar at the top, the like/comment/share column on the right and the caption bar at the
bottom. `template/tools/frame-check.mjs` mocks that UI and fails when text crosses.

## 8. Confidential on screen

Hide or black out: user folder paths, emails, usernames, tokens, keys, secrets, account / tenant
ids, IPs, hostnames, employer or client names, customer or personal data. Prefer not showing it
at all (a demo folder, a clean prompt).

## 9. Draft first, publish on the owner's okay

Every video starts as a draft with the free voice. The paid voice, the final export and the
posting happen only after the owner approves that specific video.
