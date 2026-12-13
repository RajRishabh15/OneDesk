import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

function odeeApiDevPlugin(env) {
  return {
    name: 'odee-api-dev-middleware',
    configureServer(server) {
      server.middlewares.use('/api/odee-chat', async (req, res, next) => {
        if (req.url && req.url !== '/' && !req.url.startsWith('/?')) {
          return next()
        }

        if (env.GEMINI_API_KEY && !globalThis.process?.env?.GEMINI_API_KEY) {
          globalThis.process.env.GEMINI_API_KEY = env.GEMINI_API_KEY
        }

        let rawBody = ''
        req.on('data', (chunk) => {
          rawBody += chunk
        })
        req.on('end', async () => {
          try {
            if (rawBody) {
              try {
                req.body = JSON.parse(rawBody)
              } catch {
                req.body = rawBody
              }
            } else {
              req.body = {}
            }

            let statusCode = 200
            const vercelRes = {
              status(code) {
                statusCode = code
                return this
              },
              json(payload) {
                res.statusCode = statusCode
                res.setHeader('Content-Type', 'application/json')
                res.end(JSON.stringify(payload))
                return this
              },
            }

            const { default: handler } = await import('./api/odee-chat.js')
            await handler(req, vercelRes)
          } catch (err) {
            res.statusCode = 500
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify({ fallback: true, error: err?.message || 'Dev API error' }))
          }
        })
      })
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, globalThis.process.cwd(), '')
  return {
    plugins: [react(), tailwindcss(), odeeApiDevPlugin(env)],
    optimizeDeps: {
      include: ['@vercel/analytics/react'],
    },
  }
})
