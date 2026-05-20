// Regenerate build/icon.png and build/icon.ico from build/icon.svg.
// Run with `npm run icon`. Commit the resulting binaries — electron-builder
// reads them at package time.

const fs = require('node:fs');
const path = require('node:path');
const { Resvg } = require('@resvg/resvg-js');
const pngToIco = require('png-to-ico').default;

const BUILD_DIR = __dirname;
const SVG_PATH = path.join(BUILD_DIR, 'icon.svg');
const PNG_PATH = path.join(BUILD_DIR, 'icon.png');
const ICO_PATH = path.join(BUILD_DIR, 'icon.ico');

// Windows .ico convention: include each size for crisp rendering at every UI scale.
const ICO_SIZES = [16, 24, 32, 48, 64, 128, 256];

function renderPng(svg, size) {
  const resvg = new Resvg(svg, { fitTo: { mode: 'width', value: size } });
  return resvg.render().asPng();
}

async function main() {
  const svg = fs.readFileSync(SVG_PATH);

  // Master 512×512 PNG (used by macOS/Linux + as electron-builder fallback)
  fs.writeFileSync(PNG_PATH, renderPng(svg, 512));
  console.log(`✓ ${path.relative(process.cwd(), PNG_PATH)} (512×512)`);

  // Multi-size .ico for Windows
  const buffers = ICO_SIZES.map((s) => renderPng(svg, s));
  const ico = await pngToIco(buffers);
  fs.writeFileSync(ICO_PATH, ico);
  console.log(`✓ ${path.relative(process.cwd(), ICO_PATH)} (${ICO_SIZES.join(', ')} px)`);
}

main().catch((e) => { console.error(e); process.exit(1); });
