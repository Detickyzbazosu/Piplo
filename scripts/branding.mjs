import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
for (const dir of ['android/app/src/main/res', 'ios/App/App/Assets.xcassets']) {
  for (const file of fs
    .readdirSync(dir, { recursive: true })
    .filter((x) => x.endsWith('.png'))) {
    const dest = path.join(dir, file),
      { width, height } = await sharp(dest).metadata()
    const size = Math.round(
      Math.min(width, height) *
        (file.includes('splash')
          ? 0.2
          : file.includes('foreground')
            ? 0.575
            : 0.78),
    )
    const image = await sharp('public/pip.svg', { density: 1500 })
      .resize(size, size)
      .png()
      .toBuffer()
    const png = await sharp({
      create: {
        width,
        height,
        channels: 4,
        background: file.includes('foreground') ? 'transparent' : '#c3f6ef',
      },
    })
      .composite([{ input: image }])
      .png()
      .toBuffer()
    fs.writeFileSync(
      dest,
      file.includes('AppIcon')
        ? await sharp(png).removeAlpha().png().toBuffer()
        : png,
    )
  }
}
