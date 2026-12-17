// Everything the site knows about heat: bean colour by temperature, and what each temperature tastes like.
import { clamp } from './util.js';
export const T_MIN = 25, T_MAX = 240;
const STOPS = [[25, 146, 165, 112], [120, 158, 170, 114], [155, 188, 176, 112], [176, 194, 154, 92], [190, 168, 116, 64], [200, 128, 78, 44], [208, 96, 56, 30], [220, 58, 32, 18], [230, 34, 21, 15], [240, 22, 17, 15]];
/** Bean colour in sRGB 0..1 */
export function beanRgb(temp, out = [0, 0, 0]) {
  const t = clamp(temp, T_MIN, T_MAX);
  let i = 0; while (i < STOPS.length - 2 && t > STOPS[i + 1][0]) i++;
  const a = STOPS[i], b = STOPS[i + 1], u = (t - a[0]) / (b[0] - a[0]);
  for (let k = 0; k < 3; k++) out[k] = (a[k + 1] + (b[k + 1] - a[k + 1]) * u) / 255;
  return out;
}
export const beanCss = (t) => `rgb(${beanRgb(t).map((v) => Math.round(v * 255)).join(' ')})`;
export function stage(temp, o) {
  const t = Math.round(temp);
  if (o && Math.abs(t - o.drop) <= 1) return { head: o.dropHead, body: o.dropBody, drop: true };
  if (t < 150) return { head: 'Still green.', body: 'Grassy, hay, not coffee yet.' };
  if (t < 190) return { head: 'Yellowing, then cinnamon.', body: 'Bready and sour.' };
  if (t < 196) return { head: 'Almost there.', body: 'Sweet on the nose, thin in the cup.' };
  if (t < 206) return { head: 'First crack.', body: 'Bright, tea-like, floral.' };
  if (t < 216) return { head: 'Past first crack.', body: 'Sweet, juicy, balanced.' };
  if (t < 224) return { head: 'Between the cracks.', body: 'Round, nutty, chocolate.' };
  if (t < 229) return { head: 'Second crack.', body: 'Dark, syrupy, smoky.' };
  return { head: 'Charcoal.', body: 'We’d never.' };
}
