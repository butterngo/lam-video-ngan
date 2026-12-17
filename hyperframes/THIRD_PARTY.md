# Third-party code and data in the hyperframes templates

## Ported from the hyperframes registry (Apache-2.0, "Copyright 2026 HeyGen, Inc.")

Source: https://github.com/heygen-com/hyperframes, path `registry/components/<item>`, commit
`849eb89743bbecab92099adc44922d2fa09a15c0`. Licence text: `licenses/hyperframes-registry-Apache-2.0.txt`
(copied from the upstream `LICENSE`; the upstream repo has no `NOTICE` file at that commit, so there is no NOTICE text to carry over).

The files below are **modified, not copied** (Apache-2.0 section 4(b)): each template is a rewrite of the same motion idea for this kit.

| Template here | Registry item | What the port changes |
|---|---|---|
| `headline-slam` | `headline-slam` | portrait 1080x1920 layout inside the safe box; words wrap on several lines; accent via `*word*`; Be Vietnam Pro font; vendored GSAP (no CDN); exit animation removed; kicker line added |
| `word-rise` | `per-word-rise` | same; accent via `*word*`; optional sub line; landing ease simplified to power3.out |
| `typewriter` | `typewriter` | several lines typed in turn inside a card; caret is a zero-width element; no monospace face |

`shared/lvn-hf-kin.js` and `shared/lvn-hf-kin.css` re-implement the hash-noise and text helpers of those components.
The registry items ship no images, video, audio, models or textures; nothing but the motion idea was used.

## Original templates

`bar-ranking`, `donut-split`, `before-after`, `vn-flight-map`, `world-globe-zoom`, `years-counter`, `two-hearts`,
`together-silhouettes` are original to this project (MIT, same as the repo). Sample data is made up or generic.

## Libraries and fonts (vendored in `shared/`)

- GSAP 3.15.1 - GreenSock standard "no charge" licence, https://gsap.com/standard-license (free to use, including commercially, but you may not use it to build a competing animation tool).
- three.js 0.187.0 - MIT.
- Be Vietnam Pro - SIL Open Font License 1.1 (`shared/fonts/OFL.txt`).

## Map data

- `shared/world-geo.js`, `shared/world-countries.js` (template `world-globe-zoom`): **Natural Earth** admin-0 countries, 10m, **Vietnam point-of-view** variant
  `ne_10m_admin_0_countries_vnm` (https://www.naturalearthdata.com/). Licence: **public domain** (Natural Earth terms: "All versions of Natural Earth raster + vector map data
  found on this website are in the public domain. You may use the maps in any manner, including modifying the content and design, electronic dissemination, and offset
  printing ... No permission is needed to use Natural Earth. Crediting the authors is unnecessary."). Changes: simplified, tiny rings dropped, re-encoded as integer deltas.
  Hoang Sa and Truong Sa are part of Vietnam in this variant.
- `shared/vn-geo.js` (template `vn-flight-map`): Natural Earth 10m, public domain, simplified the same way.
