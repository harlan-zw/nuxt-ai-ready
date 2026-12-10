import { defineEventHandler, getQuery, sendRedirect, setHeader } from 'h3'

// A page whose content depends on its query string.
export default defineEventHandler((event) => {
  const query = getQuery(event)
  if (query.move === 'all')
    return sendRedirect(event, '/search?q=all', 302)
  const term = typeof query.q === 'string' && query.q ? query.q : 'nothing'
  setHeader(event, 'content-type', 'text/html; charset=utf-8')
  return `<!DOCTYPE html><html><head><title>Results for ${term}</title></head><body><main><h1>Results for ${term}</h1><p>Search term: ${term}</p></main></body></html>`
})
