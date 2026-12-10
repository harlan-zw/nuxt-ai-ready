import { createResolver } from '@nuxt/kit'
import { fetch, setup } from '@nuxt/test-utils/e2e'
import { describe, expect, it } from 'vitest'

const { resolve } = createResolver(import.meta.url)

function ardHref(html: string): string | undefined {
  const tag = html.match(/<link\s[^>]*rel="ard"[^>]*>/)?.[0]
  return tag?.match(/\shref="([^"]+)"/)?.[1]
}

// ARD v0.91 section 5.1: publishers serve /.well-known/ard.json and emit rel="ard".
describe('aRD discovery link', async () => {
  await setup({
    rootDir: resolve('../fixtures/mcp-server-card-late'),
    build: true,
    server: true,
  })

  it.each(['/', '/about', '/docs/docs/getting-started'])('links the ARD catalog from the head of %s', async (path) => {
    const html = await fetch(path).then(response => response.text())

    expect(ardHref(html)).toBe('/docs/.well-known/ard.json')
  })

  it('links the ARD catalog from the Link header', async () => {
    const response = await fetch('/docs/docs/getting-started')

    expect(response.status).toBe(200)
    expect(response.headers.get('link')).toContain('<https://late-mcp.example.com/docs/.well-known/ard.json>; rel="ard"')
  })

  it('links a catalog URL that resolves', async () => {
    const href = ardHref(await fetch('/').then(response => response.text()))
    const response = await fetch(href!)

    expect(response.status).toBe(200)
    expect(response.headers.get('content-type')).toContain('application/ai-catalog+json')
  })
})
