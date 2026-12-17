// Copies third-party code and fonts into ../site so the website runs from plain files (no CDN, no build step for the site itself).
import { build } from 'esbuild';
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const site = new URL('../site/', import.meta.url), nm = new URL('./node_modules/', import.meta.url);
mkdirSync(new URL('vendor/', site), { recursive: true }); mkdirSync(new URL('fonts/', site), { recursive: true });
const ver = JSON.parse(readFileSync(new URL('three/package.json', nm))).version;
await build({ entryPoints: ['three-entry.js'], bundle: true, format: 'esm', minify: true, target: 'es2021', outfile: '../site/vendor/three.js', legalComments: 'none', banner: { js: `/* three.js ${ver} (MIT, https://threejs.org) trimmed for this site */` } });
copyFileSync(new URL('three/LICENSE', nm), new URL('vendor/three-LICENSE.txt', site));
const f = [
  ['@fontsource-variable/playfair-display/files/playfair-display-latin-wght-normal.woff2', 'playfair.woff2'],
  ['@fontsource-variable/playfair-display/files/playfair-display-latin-wght-italic.woff2', 'playfair-italic.woff2'],
  ['@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2', 'jakarta.woff2'],
  ['@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-400-normal.woff2', 'plex-mono-400.woff2'],
  ['@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-600-normal.woff2', 'plex-mono-600.woff2'],
];
for (const [from, to] of f) copyFileSync(new URL(from, nm), new URL('fonts/' + to, site));
writeFileSync(new URL('fonts/LICENSES.txt', site), 'Playfair Display, Plus Jakarta Sans, IBM Plex Mono: SIL Open Font License 1.1 (https://openfontlicense.org)\n');
console.log('three', ver, 'and fonts copied');
