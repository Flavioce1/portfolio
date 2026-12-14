import { defineConfig } from 'astro/config'
import mdx from '@astrojs/mdx'
import sitemap from '@astrojs/sitemap'
import { unified } from '@astrojs/markdown-remark'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'

// The public URL is not hard-coded: set SITE_URL once the domain is chosen.
// On Vercel, the production URL of the project is used as a fallback.
const site =
  process.env.SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : 'http://localhost:4321')

export default defineConfig({
  site,
  compressHTML: true,
  // The style sheets are written into each page, so they cost no extra request before the
  // first paint. They are a few kB, except on a note, which also carries KaTeX's (30 kB).
  build: { inlineStylesheets: 'always' },
  integrations: [mdx(), sitemap({ filter: (page) => !page.includes('/lab') })],
  markdown: {
    // remark-math + rehype-katex give LaTeX support in notes ($...$ and $$...$$).
    processor: unified({ remarkPlugins: [remarkMath], rehypePlugins: [rehypeKatex] }),
    // Two themes, switched in CSS with light-dark(): no JavaScript needed.
    shikiConfig: { themes: { light: 'github-light', dark: 'github-dark' }, defaultColor: false },
  },
})
