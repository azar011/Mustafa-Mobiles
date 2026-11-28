const sharp = require('sharp');
const fs = require('fs');

async function main() {
  const size = 512;
  const radius = 252;
  const circleSvg = Buffer.from(
    `<svg width="${size}" height="${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${radius}" fill="#fff" /></svg>`
  );

  // 1. Generate 512x512 circular PNG with transparent background
  await sharp('public/logo-website.jpg')
    .resize(size, size)
    .composite([{ input: circleSvg, blend: 'dest-in' }])
    .png()
    .toFile('public/icon.png');
  console.log('Created public/icon.png');

  // 2. Generate 192x192 for Next.js App Router icon
  await sharp('public/icon.png')
    .resize(192, 192)
    .png()
    .toFile('src/app/icon.png');
  console.log('Created src/app/icon.png');

  // 3. Generate 48x48 favicon.png
  await sharp('public/icon.png')
    .resize(48, 48)
    .png()
    .toFile('public/favicon.png');
  console.log('Created public/favicon.png');

  // 4. Overwrite favicon.ico
  await sharp('public/icon.png')
    .resize(48, 48)
    .png()
    .toFile('public/favicon.ico');
  console.log('Created public/favicon.ico');

  // Remove old icon.jpg
  if (fs.existsSync('src/app/icon.jpg')) {
    fs.unlinkSync('src/app/icon.jpg');
    console.log('Deleted src/app/icon.jpg');
  }
}

main().catch(console.error);
