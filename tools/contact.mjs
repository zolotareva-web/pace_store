import sharp from 'sharp'
import fs from 'node:fs'
import { sizes } from '../tests/browser.mjs'
for (const [width, height] of sizes) {
  const files = fs
    .readdirSync('case/final')
    .filter((x) => x.startsWith(width + '-'))
    .sort()
  const w = width < 500 ? 195 : width < 900 ? 258 : 312,
    h = Math.round((w * height) / width)
  const cols = width < 500 ? 6 : 4,
    rows = Math.ceil(files.length / cols)
  const images = await Promise.all(
    files.map(async (name, i) => ({
      input: await sharp('case/final/' + name)
        .resize(w, h)
        .png()
        .toBuffer(),
      left: (i % cols) * (w + 6),
      top: Math.floor(i / cols) * (h + 6),
    })),
  )
  await sharp({
    create: {
      width: cols * (w + 6),
      height: rows * (h + 6),
      channels: 3,
      background: '#adb3b1',
    },
  })
    .composite(images)
    .jpeg({ quality: 90 })
    .toFile('qa/sheet' + width + '.jpg')
}
