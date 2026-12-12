import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import { renderSite } from './src/render.js'
import * as community from './src/community.js'
import decksHandler from './api/decks/index.js'
import deckByIdHandler from './api/decks/[id].js'
import adminLoginHandler from './api/admin/login.js'
import adminLogoutHandler from './api/admin/logout.js'
import adminSessionHandler from './api/admin/session.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

function mountLocalApi(middlewares) {
  middlewares.use((req, res, next) => {
    const urlPath = (req.url || '/').split('?')[0]
    if (urlPath === '/admin' || urlPath === '/admin/') {
      req.url = '/admin.html'
      return next()
    }
    if (!urlPath.startsWith('/api/')) return next()

    const route = async () => {
      if (urlPath === '/api/decks') return decksHandler(req, res)
      if (urlPath.startsWith('/api/decks/')) {
        const id = decodeURIComponent(urlPath.slice('/api/decks/'.length))
        req.query = { ...(req.query || {}), id }
        return deckByIdHandler(req, res)
      }
      if (urlPath === '/api/admin/login') return adminLoginHandler(req, res)
      if (urlPath === '/api/admin/logout') return adminLogoutHandler(req, res)
      if (urlPath === '/api/admin/session') return adminSessionHandler(req, res)
      res.statusCode = 404
      res.setHeader('Content-Type', 'application/json')
      res.end(JSON.stringify({ error: 'API route not found.' }))
    }

    route().catch(err => {
      if (!res.headersSent) {
        res.statusCode = 500
        res.setHeader('Content-Type', 'application/json')
        res.end(JSON.stringify({ error: err.message || 'Server error.' }))
      }
    })
  })
}

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        main: path.resolve(__dirname, 'index.html'),
        admin: path.resolve(__dirname, 'admin.html'),
      },
    },
  },
  plugins: [
    {
      name: 'community-html',
      transformIndexHtml: {
        order: 'pre',
        handler(html, ctx) {
          if (ctx?.filename && ctx.filename.endsWith('admin.html')) return html
          return renderSite(html, community)
        },
      },
    },
    {
      name: 'local-vercel-api',
      configureServer(server) {
        mountLocalApi(server.middlewares)
      },
      configurePreviewServer(server) {
        mountLocalApi(server.middlewares)
      },
    },
  ],
})
