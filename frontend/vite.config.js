import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// Public pages search engines may list. Logged-in screens all live under "/"
// and sign-in pages are marked noindex at runtime (see App.jsx).
const PUBLIC_PAGES = ['/', '/privacy', '/terms']

// Fills the site address into index.html (__SITE_URL__) and writes
// robots.txt + sitemap.xml with it. One setting: VITE_SITE_URL.
function seoFiles(siteUrl) {
  // /auth/ is not blocked here: Google must be able to open those pages to
  // read their "noindex" tag, or it may list the bare address anyway.
  const robots = `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl}/sitemap.xml\n`
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    PUBLIC_PAGES.map(p => `  <url><loc>${siteUrl}${p === '/' ? '/' : p}</loc></url>`).join('\n') + `\n</urlset>\n`
  const files = { '/robots.txt': ['text/plain', robots], '/sitemap.xml': ['application/xml', sitemap] }
  return {
    name: 'sloty-seo-files',
    transformIndexHtml: (html) => html.replaceAll('__SITE_URL__', siteUrl),
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const f = files[req.url]
        if (!f) return next()
        res.setHeader('Content-Type', f[0])
        res.end(f[1])
      })
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: robots })
      this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: sitemap })
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const siteUrl = (env.VITE_SITE_URL || 'https://sloty.app').replace(/\/+$/, '')
  return {
    plugins: [react(), seoFiles(siteUrl)],
    server: {
      port: 5173
    }
  }
})
