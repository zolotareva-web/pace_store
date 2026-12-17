import sharp from 'sharp'
import fs from 'node:fs'
import { products } from '../src/products.ts'
const sources = JSON.parse(fs.readFileSync('originals/prompts.json'))
sources.editorial =
  "A square four-photo contact sheet of exquisite realistic running brand campaign photography, exact seamless edge-to-edge 2 BY 2 GRID with NO margins or borders, no logos or text, no writing. Four different full bleed 1:1 photographs. Crisp sunlight, expressive composition, off-center framing, high-end 35mm film with vivid cobalt haze. All humans are adult Slavic members of a Russian-speaking running club. TOP LEFT photo, rear wide view of a group of four adult runners, two men and two women with different body builds wearing white and blue technical running clothing running away from the camera along a bright white minimalist concrete Moscow urban embankment, long shadows, candid morning atmosphere, airy and blue, modern architecture, epic perspective. TOP RIGHT photograph, a very different dark low angle dynamic motion blur close-up of a single Slavic female runner's lower legs in small white socks and vibrant royal blue cushioned mesh running shoes with a white foam sole and lime heel detail flying through a stride over a blurred gray asphalt pavement; abstract purposeful tracking shot, only legs and trainers with natural light and long dark shadows on the ground, NO logos or text. BOTTOM LEFT photograph, a mid shot of a Slavic young adult male relaxed stocky everyday runner wearing dark blue t-shirt and a thin waist running belt fitting snugly around his waist, checking watch in urban morning sunlight under white bridge, soft bokeh. BOTTOM RIGHT photo is styled sports flat lay on sunlit concrete of a folded ivory running shirt, neutral white and blue socks, black shorts and cobalt running cap, morning shadow stripes, bold soft side lighting. Vivid tactile details throughout. No letters, no text, no watermarks, no logos."
Object.assign(sources, {
  track:
    'Wide 2:1 ultra-realistic campaign photography for an independent running store. Full bleed low sideways tracking shot at shin height, fast athletic adult male Russian Slavic runner sprinting away to right, only legs knees down on RIGHT HALF of picture. Close up of white ribbed athletic socks, vivid lime running shoes with chunky cream foam soles in flight lit by bright morning light, clear real texture, no visible branding. Blue stadium track with white curved running lane stripes blurring into dynamic arcs parallel with horizon. Very deep rich cobalt shadows. Leave entire LEFT HALF completely empty dark blue blue track with lateral motion blur for designer negative space. No other people, no text, no marks. Strong natural daylight. Dynamic tight crop. Luxury editorial film grain.',
  trail:
    'Panoramic 2:1 cinematic sports campaign photograph. An athletic thirty-something adult male Slavic runner with short brown hair and stubble in a lightweight bright orange technical hooded windbreaker and black shorts strides vigorously right on forest mountain trail. Show full adult runner with feet in contact with ground, occupying the RIGHT THIRD at x=72%, dark dramatic pine forests, warm sun flare and rugged steep mountains in background. ENTIRE LEFT HALF IS DEEP GREEN SHADOW blurred dark trees and foliage in foreground. Natural sunlight from right, dynamic editorial analogue film athletic campaign. No logos, no visible text, no overlays, no other people. Wide aspect ratio.',
})
fs.writeFileSync('originals/prompts.json', JSON.stringify(sources, null, 2))
fs.mkdirSync('public/img', { recursive: true })
const files = []
async function output(im, key, name, placement, crop, angle) {
  for (const small of [false, true]) {
    const filename = 'public/img/' + name + (small ? '-s' : '') + '.webp'
    const result = await im
      .clone()
      .resize({
        width: small ? (key.startsWith('gear') || key.startsWith('shoe') ? 320 : 920) : 1900,
        withoutEnlargement: true,
      })
      .webp({ quality: small ? 84 : 92 })
      .toFile(filename)
    const { width, height, size } = result
    files.push({
      filename,
      key,
      width,
      height,
      ratio: width / height,
      bytes: size,
      placement,
      crop,
      angle,
    })
  }
}
for (const key of Object.keys(sources)) {
  const file = 'originals/' + key + '.png',
    im = sharp(file)
  const { width: w, height: h } = await im.metadata()
  if (['track', 'trail', 'hero'].includes(key)) {
    await output(im, key, key, 'Главная, журнал', null, 'Кампания')
    continue
  }
  const club = key === 'club' || key === 'editorial',
    shoe = key.startsWith('shoe'),
    n = +key.at(-1),
    rows = club ? 2 : shoe ? 3 : 4
  const cuts = club
    ? [0, 1, 2]
    : shoe
      ? [0, 1, 2, 3]
      : [
          [0, 128, 255, 389, 510],
          [0, 129, 255, 396, 510],
          [0, 109, 240, 352, 510],
          [0, 128, 252, 380, 510],
          [0, 127, 272, 399, 510],
          [0, 131, 231, 379, 510],
        ][n]
  for (let r = 0; r < rows; r++)
    for (let col = 0; col < 2; col++) {
      const a = r * 2 + col,
        id = shoe ? n : 6 + n * 4 + r
      const y = (i) => Math.round((cuts[i] * h) / cuts.at(-1))
      const crop = {
        left: Math.floor(w / 2) * col + 3,
        top: y(r) + 3,
        width: Math.floor(w / 2) - 6,
        height: y(r + 1) - y(r) - 6,
      }
      const name =
        key === 'editorial'
          ? ['river', 'stride', 'watch', 'outfit'][a]
          : club
            ? ['foot', 'club', 'path', 'lace'][a]
            : id + '-' + (shoe ? a : col)
      await output(
        sharp(file).extract(crop),
        key,
        name,
        club ? 'Журнал, подбор, цели' : products[id].name + ' · карточка, каталог, комплект',
        crop,
        club
          ? 'Репортаж'
          : shoe
            ? ['Профиль', 'Второй цвет', 'Три четверти', 'Сверху', 'Протектор', 'Материал'][a]
            : 'Спереди',
      )
    }
}
fs.writeFileSync('ASSET_MANIFEST.json', JSON.stringify({ sources, files }, null, 2))
console.log(
  files.length,
  files.reduce((s, f) => s + f.bytes, 0),
)
