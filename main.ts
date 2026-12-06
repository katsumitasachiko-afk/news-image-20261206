// Frozen early edition of 6 December 2026; reporting and publication times are in RESEARCH.md.
// Node 22 writes the bundled PNG without invoking a renderer or accessing the network.
import { readFileSync, writeFileSync, mkdirSync, chmodSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, resolve } from 'node:path';

const bundledImage = new URL('./assets/entry.png', import.meta.url);
const localPreview = fileURLToPath(new URL('./screenshots/', import.meta.url));
const destinationDirectory = resolve(process.env.MAKEFUN_OUTPUT_DIR || localPreview);
const destination = join(destinationDirectory, 'entry.png');
const imageBytes = readFileSync(bundledImage);

// Reject an absent, truncated, or incorrectly sized bundled asset.
const pngMagic = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
if (imageBytes.length < 33 || !imageBytes.subarray(0, 8).equals(pngMagic)) {
  throw new Error('The bundled news illustration is not a PNG.');
}
if (imageBytes.readUInt32BE(8) !== 13
    || imageBytes.toString('ascii', 12, 16) !== 'IHDR'
    || imageBytes.readUInt32BE(16) !== 1024
    || imageBytes.readUInt32BE(20) !== 683
    || imageBytes[24] !== 8
    || imageBytes[25] !== 2) {
  throw new Error('The news illustration must be 1024 by 683 pixels in 8-bit RGB.');
}
const pngEnd = Buffer.from('0000000049454e44ae426082', 'hex');
if (!imageBytes.subarray(-12).equals(pngEnd)) {
  throw new Error('The bundled PNG is incomplete: its final IEND chunk is missing.');
}

// The grader owns its output mount. Create it only if needed, then write inside it.
mkdirSync(destinationDirectory, { recursive: true, mode: 0o755 });
writeFileSync(destination, imageBytes, { mode: 0o644 });
chmodSync(destination, 0o644);
if (!readFileSync(destination).equals(imageBytes)) {
  throw new Error('The written image differs from the bundled illustration.');
}
console.log(`Wrote entry.png: 1024x683, ${imageBytes.length} bytes`);
