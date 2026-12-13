// Open Graph image (the preview shown when the site is shared), generated at build time.
// satori turns a small layout into SVG with the text converted to shapes, so the result
// does not depend on the fonts installed on the build machine; sharp turns it into a PNG.
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import type { APIRoute } from 'astro'
import satori from 'satori'
import sharp from 'sharp'
import site from '../content/site.json'

const WIDTH = 1200
const HEIGHT = 630

const fontFile = (file: string) => readFile(path.join(process.cwd(), 'node_modules/@fontsource', file))

type Node = { type: string; props: { style?: Record<string, unknown>; children?: Node[] | string } }
const el = (style: Record<string, unknown>, children: Node[] | string): Node => ({
  type: 'div',
  props: { style: { display: 'flex', ...style }, children },
})

export const GET: APIRoute = async () => {
  const [serif, serifBold, mono] = await Promise.all([
    fontFile('source-serif-4/files/source-serif-4-latin-400-normal.woff'),
    fontFile('source-serif-4/files/source-serif-4-latin-600-normal.woff'),
    fontFile('jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff'),
  ])

  const tree = el(
    {
      width: WIDTH,
      height: HEIGHT,
      flexDirection: 'column',
      justifyContent: 'space-between',
      padding: '72px 84px',
      backgroundColor: '#fdfdfc',
      color: '#1b1b1a',
      borderLeft: '18px solid #1554c0',
      fontFamily: 'Serif',
    },
    [
      el(
        { fontFamily: 'Mono', fontSize: 26, letterSpacing: 3, color: '#5a5d63' },
        site.kicker.toUpperCase(),
      ),
      el({ flexDirection: 'column' }, [
        el({ fontSize: 104, fontWeight: 600, letterSpacing: -2 }, site.name),
        el({ fontSize: 42, color: '#5a5d63', marginTop: 12 }, site.tagline),
      ]),
      el({ fontFamily: 'Mono', fontSize: 26, color: '#5a5d63' }, 'github.com/Flavioce1'),
    ],
  )

  const svg = await satori(tree as unknown as Parameters<typeof satori>[0], {
    width: WIDTH,
    height: HEIGHT,
    fonts: [
      { name: 'Serif', data: serif, weight: 400, style: 'normal' },
      { name: 'Serif', data: serifBold, weight: 600, style: 'normal' },
      { name: 'Mono', data: mono, weight: 400, style: 'normal' },
    ],
  })
  const png = await sharp(Buffer.from(svg)).png().toBuffer()

  return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } })
}
