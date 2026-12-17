# BRIEF: Brewers Coffee, the 3D roast

## Concept
**Scroll is the heat.** One continuous fall, from a green bean in morning mist to a full cup. Scroll down and the roast climbs; scroll back up and the beans turn green again.

## Experience
Archetype: C (3D scroll film) with real shop sections from A. Motion 9, variance 7, density 3.
Devices: desktop and phone equally (default). Opens in 3D; the page text is readable before the 3D arrives (default).

## Design system
From ui-ux-pro-max (`design-system/brewers-coffee/MASTER.md`): immersive pattern, skip option, cinematic dark for focus, spacious scale, accessibility checklist.
Overruled on purpose: its font (Amatic SC / Cabin) and indigo-dark style, because the brand already has its own.

| Token | Value |
|---|---|
| Display / text / data | Playfair Display / Plus Jakarta Sans / IBM Plex Mono (self-hosted, OFL) |
| Mist (25°) | `#e9eee2` to `#c3cfb3`, ink `#1d2a1a` |
| Ember (150° to 205°) | `#120805` to `#2a1206`, glow `#ff8a3a`, ink `#f6e9d6` |
| Cream (sealed, brewed) | `#f4ece0`, ink `#261d17` |
| Coffees | Ethiopia `#E8D8C0`, Kenya `#5B254B`, Colombia `#B9523D`, Brazil `#C8B088`, Sumatra `#1E271B` |

## Sections and what the scroll does
| # | Section | Scroll motion |
|---|---|---|
| 1 | Green, 25° | One large bean and a drifting cloud in mist; a giant temperature stands behind them |
| 2 | Charge, 25° to 150° | Beans swirl into the mouth of the roaster; the brand name is lettered around its ring |
| 3 | Drum, 150° to 195° | Camera inside the glowing drum; beans tumble and brown live |
| 4 | First crack, 196° to 205° | Time slows; the bean splits along its seam and chaff bursts out, frame by frame with the scroll |
| 5 | Drop | Gate opens, beans pour into the cooling tray; the number falls while the beans stay brown |
| 6 | Seal | Beans fill the bag, the top closes, the bag turns to face you |
| 7 | Five coffees | One 3D bag spins to each origin; the whole world changes colour |
| 8 | Roast it yourself | Drag the heat; beans, background and roast log react |
| 9 | Brew | Calculator and timer beside a 3D cup that fills with the timer |
| 10 | Subscriptions, footer | Plain, fast HTML; giant wordmark |

## Assets
All 3D objects (beans, drum, tray, bag, cup) are modelled in code, with no downloaded models. Bag label is redrawn from the supplied site's own artwork.

## Claims policy
Kept from the supplied site: name, slogan, coffees, tasting notes, altitudes, prices, plans.
Left out until the owner confirms they are true: both named testimonials, "14,200+ batches", "36 hr", "±0.4°C", farm and co-op names, farm-gate prices, "14% / 19% member savings".

## Problems in the old site that must not come back
Bag button off screen on tablets · no phone menu · dial blocking touch scroll · unlimited free samples · Subscribe forgetting the chosen coffee · duplicate bag lines · inverted arrow keys · timer that won't restart · checkout that claims to charge.

## Performance budget
First view 5 MB at most, page text visible immediately, 3D streams in behind it. Quality tiers for weak machines.

## Deliverables
Localhost link, zip, list of what the owner still needs to supply. Publishing only when asked.
