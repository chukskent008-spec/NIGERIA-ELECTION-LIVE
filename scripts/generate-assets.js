const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

async function main() {
  const root = path.resolve(__dirname, '..');
  const assets = path.join(root, 'assets');
  const svg = fs.readFileSync(path.join(assets, 'brand-logo.svg'));
  await sharp(svg).resize(1024, 1024).png().toFile(path.join(assets, 'icon.png'));
  await sharp(svg).resize(1024, 1024).png().toFile(path.join(assets, 'adaptive-icon.png'));
  await sharp(svg).resize(600, 600).png().toFile(path.join(assets, 'splash.png'));
  console.log('Generated launcher icon, adaptive icon and splash artwork.');
}
main().catch(error => { console.error(error); process.exit(1); });
