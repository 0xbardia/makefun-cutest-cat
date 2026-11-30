// Entry for make.fun's "Cutest Cat Picture Showdown" bounty
// (u-mfnakmal-cutest-cat-picture-showdown-f9f5e429).
// Writes one AI-generated picture of a cat — a tiny cream kitten
// peeking out of a knitted mustard beanie — to /output/entry.png.
// Fully deterministic: a fixed file copied byte for byte, no
// randomness, no time, no network.

import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const OUTPUT_PATH = join(OUTPUT_DIR, "entry.png");

const repoDir = dirname(fileURLToPath(import.meta.url));
const SOURCE_PATH = join(repoDir, "entry.png");

const image = readFileSync(SOURCE_PATH);

// Fail loudly instead of producing a bad entry: the gate requires a
// whole PNG or JPEG of at most 1 MiB and 1024 by 1024 pixels.
if (image.length === 0 || image.length > 1_048_576) {
  throw new Error(
    `entry.png must be 1-1048576 bytes, got ${image.length}`,
  );
}

// Validate the PNG signature and read the width/height from the IHDR
// chunk (bytes 16-23) so a corrupt or oversized image is refused here
// instead of failing the gate.
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
if (image.length < 24 || !image.subarray(0, 8).equals(PNG_SIGNATURE)) {
  throw new Error("entry.png is not a valid PNG file");
}
const width = image.readUInt32BE(16);
const height = image.readUInt32BE(20);
if (width === 0 || width > 1024 || height === 0 || height > 1024) {
  throw new Error(`entry.png must be at most 1024x1024, got ${width}x${height}`);
}

mkdirSync(OUTPUT_DIR, { recursive: true });

// Write atomically via a temp file so a partial write can never
// leave a corrupt entry behind, then verify what landed on disk.
const tmpPath = `${OUTPUT_PATH}.tmp`;
writeFileSync(tmpPath, image);
renameSync(tmpPath, OUTPUT_PATH);

const written = readFileSync(OUTPUT_PATH);
if (!written.equals(image)) {
  throw new Error("Verification failed: /output/entry.png does not match");
}

console.log(
  `Wrote ${width}x${height} ${written.length}-byte entry to ${OUTPUT_PATH}`,
);
