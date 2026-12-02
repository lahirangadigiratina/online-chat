import fs from "fs";
import path from "path";
import { createRequire } from "module";

const require = createRequire(import.meta.url);
const sharp = require("sharp");

const src = process.argv[2];
if (!src || !fs.existsSync(src)) {
  console.error("Usage: node scripts/ppgo-label-from-screenshot.mjs <input-image>");
  process.exit(1);
}

const out = path.join(process.cwd(), "public", "ppgo-label.png");

const { data, info } = await sharp(src).ensureAlpha().raw().toBuffer({
  resolveWithObject: true,
});

const isFlatBg = (r, g, b) =>
  r === g &&
  g === b &&
  r >= 26 &&
  r <= 48;

for (let i = 0; i < data.length; i += 4) {
  const r = data[i];
  const g = data[i + 1];
  const b = data[i + 2];
  if (isFlatBg(r, g, b)) {
    data[i + 3] = 0;
  } else {
    data[i + 3] = 255;
  }
}

const tmp = out + ".tmp";
await sharp(data, {
  raw: {
    width: info.width,
    height: info.height,
    channels: 4,
  },
})
  .png({ compressionLevel: 9 })
  .toFile(tmp);

fs.renameSync(tmp, out);
console.log(`Wrote ${info.width}x${info.height} -> ${out}`);