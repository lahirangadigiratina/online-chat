import fs from "fs";
import path from "path";
import { createRequire } from "module";

const require = createRequire(import.meta.url);
const sharp = require("sharp");

const logoPath = path.join(process.cwd(), "public", "ppgo-label.png");
const sourcePath = path.join(process.cwd(), "public", "ppgo-label-source-black.png");

if (!fs.existsSync(sourcePath)) {
  console.error("Missing source", sourcePath);
  process.exit(1);
}

const inputPath = sourcePath;

const { data, info } = await sharp(inputPath)
  .ensureAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true });

// Flat black → transparent. Left/mid white → navy on light UI (#0B1B32). Orange GO + outline (x ≥ 880) unchanged.
const NAVY = { r: 11, g: 27, b: 50 };
const GO_MARK_X = 880;

for (let i = 0; i < data.length; i += 4) {
  const px = (i / 4) % info.width;
  const r = data[i];
  const g = data[i + 1];
  const b = data[i + 2];

  if (r === 0 && g === 0 && b === 0) {
    data[i + 3] = 0;
    continue;
  }

  const isWhite = r > 200 && g > 200 && b > 200;
  if (isWhite && px < GO_MARK_X) {
    data[i] = NAVY.r;
    data[i + 1] = NAVY.g;
    data[i + 2] = NAVY.b;
  }

  data[i + 3] = 255;
}

await sharp(data, {
  raw: {
    width: info.width,
    height: info.height,
    channels: 4,
  },
})
  .png({ compressionLevel: 9, adaptiveFiltering: true })
  .toFile(logoPath + ".tmp");

fs.renameSync(logoPath + ".tmp", logoPath);

const meta = await sharp(logoPath).metadata();
console.log(`Wrote transparent logo ${meta.width}x${meta.height} -> ${logoPath}`);