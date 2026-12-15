import { createError, defineEventHandler } from 'nuxt/server'

export default defineEventHandler((event) => {
  if (event.url.pathname === '/cache/protected.md')
    throw createError({ statusCode: 403, statusMessage: 'Forbidden' })
  if (event.url.pathname === '/api/documents/rewritten.md')
    event.url.pathname = '/api/documents/rewritten.txt'
})
