import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const ROOT = process.cwd();
const LOGO_BLUE = path.join(ROOT, "public/Images/logo-blue.svg");
const LOGO_WHITE = path.join(ROOT, "public/Images/logo-white.svg");
const ICONS_DIR = path.join(ROOT, "public/icons");
const SPLASH_DIR = path.join(ROOT, "public/splash");
const SCREENSHOTS_DIR = path.join(ROOT, "public/screenshots");

const IOS_SPLASH_SIZES = [
  [1290, 2796],
  [1179, 2556],
  [1284, 2778],
  [1170, 2532],
  [1125, 2436],
  [1242, 2688],
  [828, 1792],
  [750, 1334],
  [2048, 2732],
  [1668, 2388],
  [1640, 2360],
  [1620, 2160],
];

const BG_WHITE = { r: 255, g: 255, b: 255, alpha: 1 };
const BG_SURFACE = { r: 247, g: 247, b: 254, alpha: 1 };

async function renderIcon(svgBuf, size, logoRatio, background, outPath) {
  const logoSize = Math.round(size * logoRatio);
  const logoPng = await sharp(svgBuf, { density: 300 })
    .resize(logoSize, logoSize, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer();

  await sharp({
    create: {
      width: size,
      height: size,
      channels: 4,
      background,
    },
  })
    .composite([{ input: logoPng, gravity: "center" }])
    .png()
    .toFile(outPath);
}

function wrapPngAsIco(pngBuf, size) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // ICO type
  header.writeUInt16LE(1, 4); // 1 image

  const entry = Buffer.alloc(16);
  entry.writeUInt8(size >= 256 ? 0 : size, 0);
  entry.writeUInt8(size >= 256 ? 0 : size, 1);
  entry.writeUInt8(0, 2);
  entry.writeUInt8(0, 3);
  entry.writeUInt16LE(1, 4);
  entry.writeUInt16LE(32, 6);
  entry.writeUInt32LE(pngBuf.length, 8);
  entry.writeUInt32LE(22, 12);

  return Buffer.concat([header, entry, pngBuf]);
}

async function generateScreenshots(logoWhiteBuf) {
  await fs.mkdir(SCREENSHOTS_DIR, { recursive: true });

  const makeMockSvg = (w, h, isWide) => `
    <svg width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg">
      <rect width="${w}" height="${h}" fill="#f7f7fe"/>
      <rect width="${w}" height="${isWide ? 72 : 64}" fill="#1c398e"/>
      <text x="${isWide ? 40 : 24}" y="${isWide ? 45 : 40}" fill="#ffffff" font-family="sans-serif" font-size="24" font-weight="bold">Lingo — Learn English by talking</text>
      <rect x="${isWide ? 40 : 20}" y="${isWide ? 110 : 96}" width="${isWide ? 540 : w - 40}" height="120" rx="20" fill="#ffffff"/>
      <text x="${isWide ? 64 : 40}" y="${isWide ? 160 : 144}" fill="#282828" font-family="sans-serif" font-size="18" font-weight="600">Hi! I'm Jennifer, your personal AI language coach.</text>
      <text x="${isWide ? 64 : 40}" y="${isWide ? 192 : 176}" fill="#868686" font-family="sans-serif" font-size="14">Tap Replay or Speak to practise naturally.</text>
      <rect x="${isWide ? w - 460 : 40}" y="${isWide ? 260 : 240}" width="${isWide ? 420 : w - 60}" height="88" rx="20" fill="#2e3bc7"/>
      <text x="${isWide ? w - 436 : 64}" y="${isWide ? 312 : 292}" fill="#ffffff" font-family="sans-serif" font-size="18" font-weight="600">Let's practise ordering coffee!</text>
      <rect x="${isWide ? 40 : 20}" y="${h - 90}" width="${w - (isWide ? 80 : 40)}" height="60" rx="16" fill="#ffffff"/>
      <text x="${isWide ? 64 : 40}" y="${h - 54}" fill="#868686" font-family="sans-serif" font-size="16">Type a message or tap the mic...</text>
    </svg>
  `;

  const logoBadge = await sharp(logoWhiteBuf, { density: 200 })
    .resize(28, 28, { fit: "contain" })
    .png()
    .toBuffer();

  await sharp(Buffer.from(makeMockSvg(390, 844, false)))
    .composite([{ input: logoBadge, top: 18, left: 342 }])
    .png()
    .toFile(path.join(SCREENSHOTS_DIR, "narrow.png"));

  await sharp(Buffer.from(makeMockSvg(1280, 800, true)))
    .composite([{ input: logoBadge, top: 22, left: 1212 }])
    .png()
    .toFile(path.join(SCREENSHOTS_DIR, "wide.png"));
}

async function main() {
  await fs.mkdir(ICONS_DIR, { recursive: true });
  const logoBlue = await fs.readFile(LOGO_BLUE);
  const logoWhite = await fs.readFile(LOGO_WHITE);

  // Standard icons (logo at ~80% size on solid white background)
  await renderIcon(logoBlue, 96, 0.8, BG_WHITE, path.join(ICONS_DIR, "icon-96.png"));
  await renderIcon(logoBlue, 192, 0.8, BG_WHITE, path.join(ICONS_DIR, "icon-192.png"));
  await renderIcon(logoBlue, 512, 0.8, BG_WHITE, path.join(ICONS_DIR, "icon-512.png"));

  // Maskable icons (logo inside central 60% safe zone, full-bleed surface background)
  await renderIcon(logoBlue, 192, 0.56, BG_SURFACE, path.join(ICONS_DIR, "icon-maskable-192.png"));
  await renderIcon(logoBlue, 512, 0.56, BG_SURFACE, path.join(ICONS_DIR, "icon-maskable-512.png"));

  // Apple touch icon (180x180, opaque white)
  await renderIcon(logoBlue, 180, 0.78, BG_WHITE, path.join(ICONS_DIR, "apple-touch-icon.png"));

  // Favicons
  const fav32Path = path.join(ICONS_DIR, "favicon-32.png");
  await renderIcon(logoBlue, 32, 0.82, BG_WHITE, fav32Path);
  const fav32Buf = await fs.readFile(fav32Path);
  await fs.writeFile(path.join(ROOT, "public/favicon.ico"), wrapPngAsIco(fav32Buf, 32));
  await renderIcon(logoBlue, 192, 0.8, BG_WHITE, path.join(ROOT, "src/app/icon.png"));

  await fs.mkdir(SPLASH_DIR, { recursive: true });
  for (const [width, height] of IOS_SPLASH_SIZES) {
    const logoSize = Math.round(Math.min(width, height) * 0.24);
    const logoPng = await sharp(logoBlue, { density: 300 })
      .resize(logoSize, logoSize, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .png()
      .toBuffer();

    await sharp({
      create: {
        width,
        height,
        channels: 4,
        background: BG_SURFACE,
      },
    })
      .composite([{ input: logoPng, gravity: "center" }])
      .png()
      .toFile(path.join(SPLASH_DIR, `apple-splash-${width}x${height}.png`));
  }

  await generateScreenshots(logoWhite);
  console.log("Generated PWA icons, iOS splash screens, and screenshots");
}

main().catch((err) => {
  console.error("Failed to generate icons:", err);
  process.exit(1);
});
