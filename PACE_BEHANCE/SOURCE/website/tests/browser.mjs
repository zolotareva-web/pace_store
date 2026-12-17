import { chromium } from 'playwright'
import fs from 'node:fs'
export const url = process.env.PACE_URL || 'http://127.0.0.1:5182'
export const launch = () =>
  chromium.launch({
    executablePath:
      process.env.CHROME ||
      [
        'C:/Program Files/Google/Chrome/Application/chrome.exe',
        'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
      ].find((p) => fs.existsSync(p)),
    headless: true,
  })
export const sizes = [
  [1440, 900],
  [390, 844],
  [320, 720],
  [1024, 768],
  [768, 1024],
  [1920, 1080],
]
export async function ready(p) {
  await p.waitForSelector('main')
  await p.evaluate(async () => {
    await document.fonts.ready
    await Promise.all(
      [...document.images]
        .filter((el) => el.getBoundingClientRect().top <= innerHeight)
        .map((el) => el.decode().catch(() => {})),
    )
  })
}
