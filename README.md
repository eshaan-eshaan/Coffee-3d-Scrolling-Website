<div align="center">

# Brewers Coffee · the 3D roast

**Scroll is the heat.** One coffee bean falls from morning mist, through a glowing roaster, into the cooling tray, the bag and the cup. Your scroll drives all of it, and scrolling back rewinds it.

### [Open the live site →](https://eshaan-eshaan.github.io/Coffee-3d-Scrolling-Website/)

[![Deploy to GitHub Pages](https://github.com/eshaan-eshaan/Coffee-3d-Scrolling-Website/actions/workflows/pages.yml/badge.svg)](https://github.com/eshaan-eshaan/Coffee-3d-Scrolling-Website/actions/workflows/pages.yml)
![three.js 0.187](https://img.shields.io/badge/three.js-0.187-000000?logo=threedotjs)
![Plain HTML, CSS and JS](https://img.shields.io/badge/build_step-none-3c5a33)
![Checks](https://img.shields.io/badge/behaviour_checks-64%2F64-3c5a33)

<img src="docs/demo.webp" alt="Scrolling through the site: a green bean in the mist, the roaster drum, first crack, the cooling tray, the coffee bag, the roast lab and the cup" width="960">

</div>

## The film

The whole page is one continuous scene. As you scroll, the temperature on the wall rises and the bean roasts in front of you.

| Scroll | What you see |
|---|---|
| **Green** · 25° | A raw green bean floats in the mist over coffee hills at dawn. |
| **Into the drum** | The camera follows the beans into a glowing roaster drum. |
| **Browning** | Yellow, then cinnamon, then brown; the beans swell as they heat. |
| **First crack** · 205° | The seam splits open and chaff bursts off the bean. |
| **Cooling** | The gate opens, the beans hit the cooling tray and the number drops. |
| **Sealed** | The roast falls into a bag that seals itself. |
| **Five coffees** | The bag turns from coffee to coffee; each label is printed from the shop's data. |
| **Roast it yourself** | Drag the dial from 25° to 240° and watch the beans darken, crack and smoke. |
| **Brew** | Pick a method and dose; the timer runs the recipe and fills the cup. |

## What's inside

- **A scroll-driven 3D film.** A single number, `T` (0 to 9), comes from the scroll position. The camera, the light, the colours, the temperature and every bean are pure functions of `T`, so nothing drifts and scrolling back plays everything in reverse. Native scrolling is untouched: no scroll-jacking.
- **Photographs inside the 3D.** The hero bean, the flying beans, the bag, the cup, the inside of the drum and the misty hills are photographs. Each sits in the scene as a flat card that faces the camera. The hero bean blends five aligned roast stages by temperature, and the 16 flying beans come from two matching atlases, green and roasted, tinted along the roast colour curve.
- **A working demo shop.** Five single origins, a bag that remembers its contents, a checkout with validation, subscriptions with a free sample, and a roast lab and brew calculator that follow the coffee you picked. The checkout is a demonstration: it charges nothing and sends nothing anywhere.
- **Accessible.** Everything works from the keyboard, focus returns where it came from, controls are labelled, and reduced motion holds every scene still. Without WebGL the page becomes a calm, complete document (try `?flat`).
- **Fast to open.** The words and the shop work straight away; the 3D streams in behind them, piece by piece. Quality tiers and a resolution governor keep it smooth on modest laptops and phones.

<details>
<summary><b>Screenshots</b></summary>
<br>

<img src="docs/preview.jpg" alt="Six moments: the opening, first crack, the cooling tray, Ethiopia Guji in the shop, the roast lab and the brewing cup" width="100%">

<p align="center"><img src="docs/phone.jpg" alt="The same film on a phone" width="620"></p>

</details>

## Run it locally

```sh
git clone https://github.com/eshaan-eshaan/Coffee-3d-Scrolling-Website.git
cd Coffee-3d-Scrolling-Website
node tools/dev-server.mjs site 5195
```

Open http://localhost:5195. The `site` folder is the whole website: plain files, no build step, nothing loaded from other servers. The dev server needs only Node.js.

Handy addresses: `?flat` shows the version without 3D; `?q=low`, `?q=medium` or `?q=high` forces a quality level.

## How it is built

```
site/
  index.html, site.config.js        words, and the coffees, prices, plans and recipes
  css/site.css                      layout and type
  js/acts.js                        scroll position → T
  js/scene/director.js              the score: camera path, light and colour of every scene, by T
  js/scene/photo.js                 the photographs: hero bean, flying beans, bag, cup
  js/scene/beans.js                 where every flying bean is, and the chaff
  js/scene/sets.js, bag.js, air.js  the drum, the cooling tray, the sealing bag, backdrops and steam
  js/scene/quality.js               quality tiers and the frame-rate governor
  js/ui/                            shop, coffees, roast lab, brew timer, subscriptions
  img/photo/                        the photographs (WebP)
  vendor/three.js                   three.js, trimmed to what the site uses
tools/                              dev server, tests, screenshots and the image tools
```

Pushing to `main` publishes `site/` to GitHub Pages through `.github/workflows/pages.yml`.

## Change things

| To change | Edit |
|---|---|
| Coffees, notes, prices, drop points, colours (the bag label follows) | `site/site.config.js` |
| Plans, brew recipes, shipping rules, the range you will sell | `site/site.config.js` |
| The words in the film | `site/index.html` |
| Camera path, light and colour of each scene | `site/js/scene/director.js` |
| Label artwork | `site/js/scene/bag.js` |
| Fonts, spacing, layout | `site/css/site.css` |
| Share picture | `site/img/share.jpg` (1200 x 630) |

### Replacing a photograph

The photographs were generated with Google Gemini (Nano Banana 3) and cleaned with the scripts in `tools/`.

| File in `site/img/photo/` | Where it shows | Rule when replacing it |
|---|---|---|
| `bean-025`, `bean-165`, `bean-190`, `bean-200`, `bean-205` (1280 x 1280, transparent) | the hero bean, blended by roast temperature | all five must share the same outline and position, or the bean jumps while it roasts |
| `beans-green`, `beans-roasted` (1024 x 1024, transparent, 4 x 4) | every flying bean | the same bean in the same cell in both; cut a new sheet with `tools/atlas.py` (the roasted one with the green atlas as reference) and update `CARD` in `photo.js` if the beans change size |
| `bag.webp` (transparent) | the shop; each coffee's label is printed onto it by code | keep it blank: no text or logo |
| `cup-empty`, `cup-full` (transparent) | the brew timer fills one into the other | the same cup, the same pixels except the coffee; if the coffee sits elsewhere, update `LIQ` in `photo.js` |
| `drum.webp`, `mist.webp` (16:9) | backdrops inside the roaster and on the first screen | keep the middle of the drum in the centre; keep the mist pale so dark text stays readable |

Image tools: `tools/clean.py` crops and removes the corner mark (`--soft` keeps a soft shadow), `tools/unmark.py` removes the mark from an opaque picture, `tools/align.py` checks that two stages line up, and `tools/atlas.py` cuts a 4 x 4 bean sheet into an atlas. The originals stay outside the repository. `bean-228` is included for later and not used yet.

## Test it

```sh
cd tools
npm install
node dev-server.mjs ../site 5195   # in a second terminal
node verify.mjs                    # 64 checks: the film, the shop, the lab, the timer, every screen size, reduced motion, no-3D
node perf.mjs                      # frame rate through the film, page weight and an accessibility scan
```

The test scripts drive Chrome from its default Windows location (`verify.mjs` also reads a `CHROME` path).

**Last measured** in Chrome on a laptop with integrated AMD Radeon graphics: 108 to 145 frames a second through the film, about 2.9 MB for the whole site, largest paint of the first screen in about 2 seconds locally, and 64 of 64 checks passing on the live site. Tested in Chrome only so far; Safari, Firefox and real phones are still to check.

## Notes before taking real orders

- **The checkout is a demonstration.** A real shop needs a payment provider such as Stripe, Razorpay or Shopify.
- **Check these claims**, which came from the original design: 12 kg batches, sealed within an hour of cooling, altitudes, shipping included on plans, free shipping from $35.
- **Left out until confirmed:** testimonials, batch counts, roast tolerances, farm names, farm-gate prices and member savings.
- If the site moves to its own domain, update `og:image` and `og:url` in `index.html` so link previews keep working.

## Credits

[three.js](https://threejs.org) (MIT). Playfair Display, Plus Jakarta Sans and IBM Plex Mono (SIL Open Font License). Photographs generated with Google Gemini for this project. The roaster's faceplate, the cooling tray and the sealing bag are modelled in code.
