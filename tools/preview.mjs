// Composes a mock gameplay frame from the rebuilt art: node tools/preview.mjs
import sharp from 'sharp';
import { fileURLToPath } from 'node:url';
const at = (p) => fileURLToPath(new URL(p, import.meta.url));
const A = (f) => at(`../public/assets/${f}`);
const FLOOR = 670, K = 1.25; // game units to preview pixels
const layers = [];
async function put(file, x, bottom, w) {
  const { data, info } = await sharp(A(file)).resize({ width: Math.round(w * K) }).png().toBuffer({ resolveWithObject: true });
  layers.push({ input: data, left: Math.round(x * K), top: Math.round(bottom * K) - info.height });
}
await put('characters/f1.png', 80, 520, 63);
for (let i = 0; i < 4; i++) await put(`characters/f${i + 1}.png`, 190 + i * 75, FLOOR, 63);
for (let i = 0; i < 3; i++) await put('apple.png', 240 + i * 36, 420, 30);
for (let i = 0; i < 5; i++) await put('apple.png', 700 + i * 36, 520, 30);
await put('characters/goodscientist.png', 600, FLOOR, 48);
await put('characters/evilscientistnet.png', 1080, FLOOR, 94);
for (const [f, x, y] of [['pinUp', 480, 300], ['pinDown', 740, 260], ['pinS', 1000, 400]])
  await put(`obs/${f}.png`, x, y, 192.5);
await sharp(A('bg/lab.webp')).resize(1600, 900, { fit: 'fill' }).composite(layers).png().toFile(at('./preview.png'));
