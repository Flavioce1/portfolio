// robots.txt, generated so that the sitemap URL always matches the deployed domain.
import type { APIRoute } from 'astro'

export const GET: APIRoute = ({ site }) => {
  const sitemap = new URL('/sitemap-index.xml', site).href
  // /lab is kept out of search results by its `noindex` tag. It is not disallowed here:
  // a crawler that may not fetch a page never sees that tag.
  return new Response(`User-agent: *\nAllow: /\n\nSitemap: ${sitemap}\n`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  })
}
