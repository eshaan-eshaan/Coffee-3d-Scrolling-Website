# Brewers Coffee: the 3D roast

Scroll is the heat. One bean falls from morning mist, through a glowing roaster, into the cooling tray, the bag and the cup.

Live: https://eshaan-eshaan.github.io/Coffee-3d-Scrolling-Website/ (GitHub Pages, deployed from `site/` by `.github/workflows/pages.yml` on every push to `main`).

## Run it
```
node tools/dev-server.mjs site 5195
```
Open http://localhost:5195. The `site` folder is the whole website: plain files, no build step, nothing loaded from other servers.

Handy addresses: `?flat` shows the version for devices without 3D, `?q=low`, `?q=medium` or `?q=high` forces a quality level.

## Change things
| To change | Edit |
|---|---|
| Coffees, notes, prices, drop points, colours (the bag label follows) | `site/site.config.js` |
| Plans, brew recipes, shipping rules, the range you will sell | `site/site.config.js` |
| The words in the film | `site/index.html` |
| Camera path, light and colour of each scene | `site/js/scene/director.js` |
| Bag shape and label artwork | `site/js/scene/bag.js` |
| Fonts, spacing, layout | `site/css/site.css` |
| Share picture | `site/img/share.jpg` (1200 x 630) |

### The photographs
The hero bean, the flying beans, the bag, the cup, the inside of the drum and the misty hills are real-looking photographs made with Gemini (Nano Banana 3), placed in the 3D as flat cards that face the camera. They live in `site/img/photo/` and are wired up in `site/js/scene/photo.js`.

| File | Where it shows | Rule when replacing it |
|---|---|---|
| `bean-025`, `bean-165`, `bean-190`, `bean-200`, `bean-205` (1280 x 1280, transparent) | the hero bean, blended by roast temperature | all five must share the same outline and position, or the bean jumps while it roasts |
| `bag.webp` (transparent) | the shop; each coffee's label is printed onto it by code | keep it blank: no text or logo |
| `cup-empty`, `cup-full` (transparent) | the brew timer fills one into the other | same cup, same pixels except the coffee; if the coffee sits elsewhere, update `LIQ` in `photo.js` |
| `beans-green`, `beans-roasted` (1024 x 1024, transparent, 4 x 4) | every flying bean; each is one of the 16 photographs, tinted along the roast colour curve | same bean in the same cell in both; cut a new sheet with `tools/atlas.py` (the roasted one with the green atlas as reference) and update `CARD` in `photo.js` if the beans change size |
| `drum.webp`, `mist.webp` (16:9) | backdrops inside the roaster and on the first screen | keep the middle of the drum in the centre; keep the mist pale so dark text stays readable |

Originals and cleaned PNGs stay on the computer they were made on (`image-prompts/`, not in the repository); the tools that cleaned them are in `tools/`: `image-prompts/raw`, `image-prompts/clean`, `tools/clean.py` (crop and remove the corner mark; `--soft` keeps a soft shadow), `tools/unmark.py` (remove the mark from an opaque picture) `tools/align.py` (check that two stages line up) and `tools/atlas.py` (cut a 4 x 4 bean sheet into an atlas). `bean-228` is kept for later and not used yet.

## Before it goes live
- **Checkout is a demonstration.** It takes no payment and sends nothing. A real shop needs a payment provider (Stripe, Razorpay, Shopify).
- **Set the full address** of `og:image` and `og:url` in `index.html` again if the site moves to its own domain; link previews need it.
- **Confirm these claims are true**, they came from the original site: 12 kg batches, sealed within an hour of cooling, altitudes, shipping included on plans, orders of $35 or more ship free.
- **Left out until confirmed:** two named testimonials, "14,200+ batches", "36 hr", "±0.4°C", farm and co-op names, farm-gate prices, "14%" and "19% member savings".

## Test it
```
cd tools
npm install
node verify.mjs        # behaviour, every screen size, reduced motion, no-3D
node perf.mjs          # frame rate and page weight
```

## Credits
three.js (MIT). Playfair Display, Plus Jakarta Sans, IBM Plex Mono (SIL Open Font License). Every 3D object is modelled in code for this site.
