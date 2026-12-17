// Source of the image prompts. Builds one self-contained page with copy buttons:  node prompts.mjs
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
const DIR = new URL('../image-prompts/', import.meta.url), REF = new URL('references/', DIR); mkdirSync(new URL('raw/', DIR), { recursive: true });

const LIGHT = 'Light: one large softbox from the upper left and slightly in front, a weak neutral fill from the right, daylight white balance.';
const CUT = 'Output: isolated on a transparent background as a PNG with a real alpha channel, clean natural edge, the object alone.';
const FROM_REF = 'Use the attached image only as a guide for shape, camera angle, position and size in the frame. It is a rough 3D render. Replace every material and all of the lighting with a real photograph.';
const HOLD = 'Keep everything else exactly the same: shape, tilt, size, position in the frame, camera, light and transparent background.';

const sets = [
  { id: 'bean', round: 1, title: 'Hero bean, 6 roast stages', why: 'Site ka main character. Scroll karne pe ye 6 photos ek doosre mein blend hongi, isliye bean apni jagah se hilna nahi chahiye.', ratio: '1:1', alpha: true, ref: 'ref-bean', chat: 'Chhe ke chhe ek hi chat mein, isi order mein.', items: [
    ['bean-025.png', 'Attach: ref-bean.png', `${FROM_REF}

Subject: one single unroasted Arabica coffee bean, extreme macro. Pale sage green, base tone #A9B47F, slightly yellower toward the edges. The surface is dry and matte, with fine wrinkles, tiny pits, faint lengthwise fibres and small natural blemishes. Thin papery silverskin, pale cream #E4DBC0, sits deep inside the S-shaped centre seam with torn, frayed edges.

Camera: 100 mm macro lens, focus-stacked so the whole bean is sharp from front to back. Three-quarter tilt as in the reference, seam facing the camera.
${LIGHT} Soft highlight along the upper edge, natural shading underneath.
Framing: centred, the bean fills about 80 percent of the frame width, even space on all sides.
${CUT} No cast shadow. It is the hero object of a coffee roaster's website and will be placed over a misty green scene.`],
    ['bean-165.png', 'Same chat', `Same bean, later in the roast. Change only the stage of roast. It is now at 165 °C: straw yellow to light tan, base tone #C4A465, patchy and uneven the way real beans colour. Still matte and dry, wrinkles slightly deeper. The silverskin in the seam is lightly toasted, #D9C08C.

${HOLD}`],
    ['bean-190.png', 'Same chat', `Same bean, now at 190 °C: cinnamon brown, base tone #A0703F, darker on the raised ridges and near the tips. The surface is tightening and getting smoother, with a very faint sheen. The silverskin is golden and flaking at its edges.

${HOLD}`],
    ['bean-200.png', 'Same chat', `Same bean, now at 200 °C, seconds before first crack: medium brown, base tone #7E4D2C, smooth and taut, satin sheen. The seam is still closed but under tension, with the silverskin standing out pale gold against the brown.

${HOLD}`],
    ['bean-205-crack.png', 'Same chat. Sabse important shot', `Same bean at the exact moment of first crack, 205 °C. The centre seam has burst open along its length. The gap is widest in the middle, about 15 percent of the bean's width, and narrows toward both tips. Inside are dry, golden, fibrous layers of torn chaff and a rough, porous, lighter brown interior. Fine hairline fractures run outward from both ends of the seam. A few thin flakes of chaff are still attached to the torn edges. Body colour #6B4024, satin sheen.

${HOLD}`],
    ['bean-228.png', 'Same chat', `Go back to the closed bean at 200 °C and roast it further, to 228 °C, past second crack: very dark brown, base tone #2E1B12, smooth and swollen, with a thin film of oil that gives small, sharp highlights. The silverskin in the seam is almost burnt away, only a thin brown line.

${HOLD}`],
  ] },
  { id: 'bag', round: 1, title: 'Coffee bag, bina text ke', why: 'Bag blank rakhna hai. Label ka text main code se print karunga, taaki paancho coffees ke naam aur prices hamesha perfect aur editable rahein.', ratio: '3:4', alpha: true, ref: 'ref-bag-closed', chat: 'Dono ek hi chat mein.', items: [
    ['bag-closed.png', 'Attach: ref-bag-closed.png', `${FROM_REF}

Subject: one sealed 250 g stand-up coffee pouch, full of whole beans, completely unprinted. Matte cream film, #E6DFCF, with a soft-touch finish. The shapes of the beans press very slightly through the lower half. Realistic folds: sharp creases running down from the heat seal, soft dents along both sides, a rounded gusset at the base. A flat heat-sealed strip with fine horizontal ribs runs across the top, with a small tear notch on each side. One round copper one-way degassing valve, #C07A4E, sits where the reference shows it. The centre of the front panel is fairly smooth, because a label will be added there later.

Camera: 85 mm lens at label height, straight on, the whole pouch sharp.
${LIGHT} Gentle shading across the folds so the pouch looks full and heavy.
Framing: centred, the pouch fills about 88 percent of the frame height.
${CUT} No cast shadow. Every surface of the pouch is plain, with no lettering, logo or label.`],
    ['bag-open.png', 'Same chat', `Same pouch, before it was sealed. Change only the top: the heat-sealed strip is now open and the mouth of the pouch gapes toward the camera in a natural oval. You can see the dark inside and the top layer of medium-brown roasted beans just below the rim. The upper third of the film is a little looser.

Keep the lower two thirds, the valve, the colour, the size, the position, the camera, the light and the transparent background exactly the same.`],
  ] },
  { id: 'cup', round: 1, title: 'Cup jo bharta hai, aur steam', why: 'Brew timer chalega to ye cup sach mein bharta dikhega.', ratio: '4:3', alpha: true, ref: 'ref-cup', chat: 'Pehle teen ek hi chat mein. Steam ke liye nayi chat.', items: [
    ['cup-empty.png', 'Attach: ref-cup.png', `${FROM_REF}

Subject: one empty handmade ceramic coffee cup on its matching saucer. Outside and saucer: deep green reactive glaze, #35452F, glossy, with tiny pinholes, slight pooling of the glaze near the foot and a thin toffee-brown line where it breaks over the rim. Inside: warm cream glaze, #F3EAD9. The walls are slightly uneven, the way hand-thrown pottery is.

Camera: 85 mm lens, looking down at about 30 degrees as in the reference, everything sharp.
${LIGHT} One soft window-shaped reflection on the side of the cup.
Framing: centred, the saucer fills about 85 percent of the frame width.
Output: isolated on a transparent background as a PNG with a real alpha channel. Include only a soft contact shadow under the saucer, falling to the lower right, semi-transparent in the alpha channel.`],
    ['cup-half.png', 'Same chat', `Same cup, now half full of freshly brewed black filter coffee. Deep brown, #2A1308, reddish and translucent at the thin edge where it meets the cream glaze. A few small bubbles near the wall. The liquid surface is level and reflects the softbox.

Keep the cup, saucer, shadow, size, position, camera, light and transparent background exactly the same.`],
    ['cup-full.png', 'Same chat', `Same cup, now full, with the coffee about 6 mm below the rim. Same liquid, same colour. A thin ring of tiny golden bubbles sits against the wall.

Keep the cup, saucer, shadow, size, position, camera, light and transparent background exactly the same.`],
    ['steam.png', 'Nayi chat, koi attachment nahi. Ratio 3:4', `A single wisp of steam rising from a hot cup of coffee, photographed with a fast shutter and lit from behind. It starts narrow at the bottom centre, curls slowly, splits into two thin ribbons and fades away completely before the top of the frame. Soft, smoky, natural.

The steam is pale warm white and semi-transparent in the alpha channel: denser along the folds, almost invisible at the edges. Portrait 3:4.
Output: only the steam, isolated on a transparent background as a PNG with a real alpha channel.`],
  ] },
  { id: 'sheet', round: 2, title: 'Udte hue beans, 16 angles', why: 'Hawa mein tairte aur drum mein girte saare beans yahin se aayenge.', ratio: '1:1', alpha: true, ref: null, chat: 'Dono ek hi chat mein. 4K option mile to wahi lena.', items: [
    ['beans-green.png', 'Attach: apni bani hui bean-025.png', `Use the attached photo as the exact look for colour, surface and light.

Create a sprite sheet of 16 separate unroasted green coffee beans in a strict grid of 4 columns and 4 rows. Every bean is a different individual seen from a different angle: some show the seam facing the camera, some the smooth rounded back, some from the side, some end-on, some tumbling diagonally. Sizes and outlines vary slightly, as real beans do.

Each bean is centred in its own cell and fills about 70 percent of the cell, with clear empty space all around, so that each one can be cut out on its own. All beans share the same camera distance and the same light: a large softbox from the upper left.
Output: isolated on a transparent background as a PNG with a real alpha channel. No cast shadows, no grid lines, no numbers.`],
    ['beans-roasted.png', 'Same chat', `Same sheet, same 16 beans. Change only the stage of roast: every bean is now medium brown at 205 °C, base tone #6B4024, varying a little from bean to bean, with a smooth satin surface and pale gold silverskin in the seams.

Keep every bean in exactly the same cell, at the same angle, size and outline, with the same light and transparent background.`],
  ] },
  { id: 'ring', round: 2, title: 'Roaster ka muh', why: 'Camera is ring ke beech se andar jaayega, isliye beech ka hissa khaali aur transparent hona zaroori hai.', ratio: '1:1', alpha: true, ref: 'ref-roaster-ring', chat: 'Ek hi prompt.', items: [
    ['roaster-ring.png', 'Attach: ref-roaster-ring.png', `${FROM_REF}

Subject: the round front plate of a vintage industrial coffee roaster, seen exactly straight on. Heavy cast iron with black enamel, #23241F, fine orange-peel texture, light wear and dust around the bolts. Polished copper, #C47A4A, forms the thick inner lip and the outer rim, with soft brushed reflections and a little heat discolouration on the inner lip. 24 steel hex bolts are spaced evenly near the outer edge.

Lettering: raised cast-metal letters with worn copper faces, following the curve of the ring. Across the top, in a bold geometric sans serif: "BREWERS COFFEE". Along the bottom, smaller and widely spaced: "ROASTED TO THE SECOND". Both are spelled exactly like that and read the right way up.

The large round opening in the middle is an empty hole. It is fully transparent in the alpha channel, so another image can show through it.
Camera: straight on, no perspective, everything sharp. The ring touches neither edge and fills 94 percent of the frame.
Light: low workshop light from the upper left, with a faint warm orange glow reaching the copper inner lip from inside.
Output: isolated on a transparent background as a PNG with a real alpha channel.`],
  ] },
  { id: 'drum', round: 2, title: 'Drum ke andar', why: 'Laptop ke liye wide aur phone ke liye tall.', ratio: '16:9, phir 9:16', alpha: false, ref: 'ref-drum-wide', chat: 'Dono ek hi chat mein. 4K option mile to wahi lena.', items: [
    ['drum-wide.png', 'Attach: ref-drum-wide.png. Ratio 16:9', `${FROM_REF}

Subject: the inside of an empty, working coffee roasting drum, seen from its mouth and looking straight down its axis to the round back plate. The cylinder wall is thick perforated stainless steel, stained by years of heat: straw, bronze and a little blue. Thousands of small round holes glow ember orange, #FF6A1E, from the burner behind them, brightest along the floor and fading to deep red and black toward the top. Five steel mixing vanes run the length of the drum. The back plate is dark iron with concentric rings of smaller glowing holes.

Thin, hot haze hangs in the air and catches the orange light. Fine coffee dust and a few specks of chaff lie on the floor of the drum. The drum contains no beans.
Camera: 24 mm lens placed exactly on the axis, deep focus, slight natural vignette.
Light: only the glow through the holes. Rich blacks, with detail still visible in the metal.
Composition: the back plate is in the exact centre. The lower left third stays dark and quiet, because a headline sits there.
Landscape 16:9, full frame, opaque.`],
    ['drum-tall.png', 'Same chat. Attach: ref-drum-tall.png. Ratio 9:16', `Same drum, same metal, same light and haze. Recompose it as a portrait 9:16 image for phones, matching the framing of the attached reference. The back plate stays in the centre and is slightly cropped at the left and right. The bottom 40 percent stays darker and quieter, because text sits there. Opaque, full frame.`],
  ] },
  { id: 'tray', round: 2, title: 'Cooling tray, alag alag layers mein', why: 'Nano Banana 3 ki naye layer isolation ka seedha use: tray, beans aur copper arms alag honge, isliye arms sach mein ghoomengi.', ratio: '1:1', alpha: true, ref: 'ref-tray-overhead', chat: 'Chaaro ek hi chat mein, isi order mein.', items: [
    ['tray-complete.png', 'Attach: ref-tray-overhead.png', `${FROM_REF}

Subject: the round cooling tray of a professional coffee roaster, photographed from exactly overhead. A perforated stainless steel plate with thousands of small round holes, brushed and lightly scratched from use, inside a thick rolled steel rim. In the middle is a domed copper hub, #C47A4A, with three copper stirring arms, each carrying small angled steel paddles. The tray is empty and clean, with a trace of coffee dust around the hub.

Camera: perfectly overhead, no perspective, so the rim is an exact circle. Everything sharp.
Light: large soft daylight source from the upper left, soft reflections on the steel.
Framing: centred, the rim fills 94 percent of the frame.
${CUT} No cast shadow outside the rim.`],
    ['tray-arms.png', 'Same chat', `From that image, isolate only the copper hub, the three arms and their paddles. Keep them at their exact original position and size on the full canvas. Do not re-centre, enlarge or crop. Make everything else fully transparent, including the steel plate and the rim.

Output: PNG with a real alpha channel.`],
    ['tray-empty.png', 'Same chat', `Go back to the complete tray. Remove the copper hub, the three arms and the paddles, and rebuild the perforated plate behind them so the hole pattern continues without a break. Keep the rim, plate, light, size, position and transparent background exactly the same.`],
    ['tray-beans.png', 'Same chat', `Now cover that empty plate with one loose layer of freshly roasted coffee beans, medium brown, #6B4024, satin surface, pale gold seams, lying at random angles with about a third showing the seam. Small gaps let the steel show through here and there. Each bean is about 1/22 of the tray's width. A few flakes of chaff lie between them. The beans stay inside the rim and cast small soft shadows on each other.

Keep the rim, light, size, position and transparent background exactly the same.`],
  ] },
  { id: 'notes', round: 3, title: 'Tasting notes, har coffee ke 3 ingredients', why: 'Har coffee ke bag ke aas paas uske apne flavours tairenge.', ratio: '16:9', alpha: true, ref: null, chat: 'Paancho ek hi chat mein, taaki light same rahe.', items: [
    ['notes-ethiopia.png', 'Nayi chat, koi attachment nahi', `Three separate groups of ingredients in one row, food photography for a premium coffee brand.
Left: a small sprig of fresh jasmine with three open white flowers and two pink-tipped buds.
Middle: one bergamot orange, the citrus fruit Citrus bergamia, with bumpy yellow-green skin, cut in half, plus one thin curl of its peel.
Right: half a ripe white peach showing pale flesh with a red blush around the stone, and one thin slice.

Each group is compact, seems to float, and fills about a quarter of the frame width, with wide empty gaps between groups so they can be cut apart. Real textures: pores, fine fuzz, tiny water drops.
Camera: 100 mm lens, everything sharp. ${LIGHT}
Landscape 16:9. Output: isolated on a transparent background as a PNG with a real alpha channel. No cast shadows, no dishes, no text.`],
    ['notes-kenya.png', 'Same chat', `Same layout, camera, light and transparent background, with new ingredients.
Left: a short hanging cluster of ripe blackcurrants on its green stem, with a dusty bloom on the skin and one berry split open.
Middle: two short cut lengths of fresh rhubarb stalk, crimson fading to green, with fibres visible at the cut ends.
Right: one thick wedge of pink grapefruit with glistening segments and pale pith.`],
    ['notes-colombia.png', 'Same chat', `Same layout, camera, light and transparent background, with new ingredients.
Left: a quarter of a crisp red apple with white flesh, skin and two seeds showing.
Middle: a rough broken chunk of panela, the Colombian unrefined cane sugar, golden brown, grainy and slightly crumbly, with a few loose crumbs.
Right: half an open cacao pod with ridged orange-brown skin and white pulpy seeds inside, with three dry cacao beans beside it.`],
    ['notes-brazil.png', 'Same chat', `Same layout, camera, light and transparent background, with new ingredients.
Left: three hazelnuts, one whole in its shell, one cracked open, one peeled.
Middle: four broken shards of milk chocolate with clean snapped edges and a soft satin surface.
Right: three pieces of butter toffee, amber and slightly translucent at the edges, one with a small trail of melted caramel.`],
    ['notes-sumatra.png', 'Same chat', `Same layout, camera, light and transparent background, with new ingredients.
Left: three curled shavings and one small block of red cedar wood with a visible grain.
Middle: four broken shards of very dark chocolate with a light dusting of cocoa powder.
Right: one whole dried golden-brown tobacco leaf, folded over once, showing its veins.`],
  ] },
  { id: 'mist', round: 3, title: 'Opening ka mist background', why: 'Pehli screen ke peeche. Text aur bean iske upar aayenge, isliye bahut halka hona chahiye.', ratio: '16:9, phir 9:16', alpha: false, ref: null, chat: 'Dono ek hi chat mein.', items: [
    ['mist-wide.png', 'Nayi chat. Ratio 16:9', `A very quiet background photograph for a website: thick dawn mist over terraced coffee hills. Three or four soft ridgelines are barely visible in the bottom quarter of the frame, each one paler than the one in front, with the faint outline of coffee shrubs on the nearest. Above them is only smooth, glowing mist.

Colours: pale green-white, #EEF2E4, at the top, easing to soft sage, #C2D0AE, at the bottom. Very low contrast everywhere, so that dark text stays readable on top of it.
Camera: 200 mm lens from a distance, slightly soft. Light: even, just before sunrise, no visible sun.
The landscape is empty and still. Landscape 16:9, full frame, opaque.`],
    ['mist-tall.png', 'Same chat. Ratio 9:16', `Same place, same mist, same colours and light, recomposed as a portrait 9:16 image for phones. The ridgelines stay in the bottom fifth. Everything above is smooth mist. Opaque, full frame.`],
  ] },
];
const fixes = [
  ['Abhi bhi 3D render jaisa lag raha hai', 'This still looks like a computer render. Keep the shape, pose, size and framing exactly the same, but rebuild the surface as a real macro photograph: uneven colour, small natural flaws, fine dust, irregular highlights and true material texture.'],
  ['Object apni jagah se hil gaya', 'The object moved. Match the position, tilt, size and outline of the first image in this chat exactly, and change only what I asked for.'],
  ['Background transparent nahi hai', 'The background has been painted into the image. Return the same object, unchanged, as a PNG with a real alpha channel where everything outside the object is fully transparent.'],
  ['Kinaaron pe halki line dikh rahi hai', 'There is a pale fringe along the outline. Clean the edge so the object\'s own colour runs right up to it, and keep everything else the same.'],
  ['Text ki spelling galat hai', 'Correct only the lettering. It must read exactly "BREWERS COFFEE" across the top and "ROASTED TO THE SECOND" along the bottom. Keep everything else the same.'],
];
const api = [
  ['bean-200-normal.png', 'bean-200.png se. Light mouse ke saath bean pe ghoomegi', 'Create a camera-space surface normal map of this object, aligned pixel for pixel with the image. Surfaces facing the camera are light blue (128, 128, 255). Surfaces facing left are pinkish red (255, 128, 128), facing right teal (0, 128, 128), facing up light green (128, 255, 128), facing down purple (128, 0, 128). Blend smoothly over the curves and show the small wrinkles and the seam as real relief. Remove all colour, light and shadow. Keep the outline and position identical.'],
  ['drum-wide-depth.png', 'drum-wide.png se. Scroll pe drum mein asli gehrayi aayegi', 'Create a smooth greyscale depth map of this image, aligned pixel for pixel. The nearest parts of the drum wall at the edges of the frame are white, the back plate in the centre is black, with a continuous gradient between them. Show only geometry: ignore the glow of the holes, the haze, all colours, light and shadow.'],
];

const thumb = (n) => { const t = `${process.env.TEMP || '/tmp'}/_${n}.webp`; execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', new URL(`${n}.png`, REF).pathname.replace(/^\/(\w:)/, '$1'), '-vf', 'scale=-1:220', '-quality', '82', t]); const d = readFileSync(t).toString('base64'); rmSync(t); return `data:image/webp;base64,${d}`; };
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const card = (file, note, text) => `<article class="p"><header><div><h3>${esc(file)}</h3><p>${esc(note)}</p></div><button type="button">Copy</button></header><pre tabindex="0">${esc(text)}</pre></article>`;
const total = sets.reduce((n, s) => n + s.items.length, 0), rounds = ['', 'Round 1: sabse pehle ye', 'Round 2: roaster ke andar ka scene', 'Round 3: finishing'];
const body = [1, 2, 3].map((r) => `<h2 class="round" id="r${r}">${rounds[r]}</h2>` + sets.filter((s) => s.round === r).map((s) => `<section id="${s.id}"><div class="head"><div><h2>${esc(s.title)}</h2><p>${esc(s.why)}</p><ul><li><b>Ratio</b> ${esc(s.ratio)}</li><li><b>Background</b> ${s.alpha ? 'Transparent PNG' : 'Normal, full image'}</li><li><b>Chat</b> ${esc(s.chat)}</li></ul></div>${s.ref ? `<figure><img src="${thumb(s.ref)}" alt="Reference render: ${s.ref}"><figcaption>references/${s.ref}.png</figcaption></figure>` : ''}</div>${s.items.map((i) => card(...i)).join('')}</section>`).join('')).join('');
writeFileSync(new URL('prompts.html', DIR), `<!doctype html><html lang="hi-Latn"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Brewers Coffee: Nano Banana 3 prompts</title><style>
:root{--ink:#261d17;--mut:#65543f;--paper:#f6efe2;--card:#fffaf0;--line:#26190f22;--btn:#261d17}*{box-sizing:border-box}body{margin:0;background:var(--paper);color:var(--ink);font:17px/1.6 "Plus Jakarta Sans",system-ui,"Segoe UI",sans-serif}main{max-width:860px;margin:0 auto;padding:40px 20px 90px}h1{font:600 clamp(34px,6vw,54px)/1.08 "Playfair Display",Georgia,serif;margin:0 0 14px}h2,h3{margin:0}p{margin:0}
.intro ol{padding-left:22px;margin:16px 0 0}.intro li{margin:6px 0}.intro code{background:#26190f12;border-radius:5px;padding:1px 6px;font:14.5px ui-monospace,Consolas,monospace;overflow-wrap:anywhere}.round{font:600 30px/1.2 "Playfair Display",Georgia,serif;margin:56px 0 0;padding-top:22px;border-top:2px solid var(--ink)}
section{margin-top:34px}.head{display:flex;justify-content:space-between;gap:24px;margin-bottom:14px}.head h2{font-size:22px;line-height:1.25}.head p{color:var(--mut);margin-top:4px;max-width:34em}.head ul{list-style:none;padding:0;margin:10px 0 0;font-size:15.5px}.head li b{display:inline-block;min-width:104px}figure{margin:0;flex:none;width:150px;text-align:center}figure img{max-width:150px;max-height:130px;background:#8f9a86;border-radius:10px;padding:6px}figcaption{font-size:12.5px;color:var(--mut);overflow-wrap:anywhere;line-height:1.35;margin-top:4px}
.p{background:var(--card);border:1px solid var(--line);border-radius:14px;margin-top:12px;overflow:hidden}.p header{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:14px 16px 12px}.p h3{font:600 16px ui-monospace,Consolas,monospace;overflow-wrap:anywhere}.p header p{font-size:14.5px;color:var(--mut);line-height:1.4}.p pre{margin:0;padding:14px 16px 18px;border-top:1px solid var(--line);white-space:pre-wrap;overflow-wrap:anywhere;font:15px/1.6 "Plus Jakarta Sans",system-ui,"Segoe UI",sans-serif;max-height:250px;overflow:auto}
button{flex:none;min-width:92px;min-height:44px;border:0;border-radius:999px;background:var(--btn);color:#fff8ec;font:600 15px inherit;font-family:inherit;cursor:pointer}button.ok{background:#3c5a33}:focus-visible{outline:3px solid #b8622f;outline-offset:2px}@media(max-width:620px){.head{flex-direction:column}figure{text-align:left}}
</style></head><body><main><h1>Nano Banana 3 prompts</h1><div class="intro"><p>${total} images, teen rounds mein. Round 1 bana ke bhej do, main turant site mein laga dunga.</p><ol>
<li>Gemini app mein Nano Banana 3 chuno. Jis set mein reference photo dikhe, use prompt ke saath attach karo. Saari references yahan hain: <code>D:\\Coding\\PROJECTS\\brewers-coffee\\image-prompts\\references</code></li>
<li>Ek set = ek chat. Agla prompt usi chat mein daalna, tabhi object same rahega.</li>
<li>2K ya usse upar download karo, original PNG. Screenshot ya WhatsApp se mat bhejna, transparency chali jaati hai.</li>
<li>Likhe hue naam se yahan save karo: <code>D:\\Coding\\PROJECTS\\brewers-coffee\\image-prompts\\raw</code></li>
<li>Round 1 ke bean aur cup acche aa jayein to unhe Gemini mein custom style ki reference bana lo. Round 3 ke prompts mein us style ko @mention karoge to light match karegi.</li></ol></div>
${body}
<h2 class="round" id="fix">Kuch gadbad ho to</h2><section>${fixes.map((f) => card(f[0], 'Usi chat mein paste karo', f[1])).join('')}</section>
<h2 class="round" id="api">Bonus: sirf AI Studio ya API mein</h2><section><div class="head"><p>Google ke docs mein depth aur normal maps sirf Gemini API ke features hain. Paid API key, ya AI Studio mein Pro ya Ultra plan chahiye. Na ho to chhod do, site inke bina bhi achhi chalegi.</p></div>${api.map((a) => card(...a)).join('')}</section>
</main><script>document.querySelectorAll('.p button').forEach(function(b){b.addEventListener('click',function(){var pre=b.closest('.p').querySelector('pre'),t=pre.textContent,done=function(){b.textContent='Copied';b.classList.add('ok');setTimeout(function(){b.textContent='Copy';b.classList.remove('ok')},1600)},old=function(){var r=document.createRange();r.selectNodeContents(pre);var s=getSelection();s.removeAllRanges();s.addRange(r);try{document.execCommand('copy');done()}catch(e){}};navigator.clipboard?navigator.clipboard.writeText(t).then(done,old):old()})});</script></body></html>`);
console.log(total, 'prompts +', api.length, 'bonus');
