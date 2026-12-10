import { fileURLToPath } from 'node:url'
import { fetch, setup } from '@nuxt/test-utils/e2e'
import { describe, expect, it } from 'vitest'

describe('query-dependent Markdown', async () => {
  await setup({
    rootDir: fileURLToPath(new URL('../fixtures/basic', import.meta.url)),
    dev: true,
    server: true,
  })

  it('keeps the query when Accept negotiation redirects to the Markdown twin', async () => {
    const response = await fetch('/search?q=x', {
      headers: { accept: 'text/markdown' },
      redirect: 'manual',
    })
    expect(response.status).toBe(307)
    expect(response.headers.get('location')).toBe('/search.md?q=x')
  })

  it.each(['x', 'nuxt'])('renders the page for q=%s', async (term) => {
    const response = await fetch(`/search.md?q=${term}`)
    expect(response.status).toBe(200)
    const markdown = await response.text()
    expect(markdown).toContain(`Results for ${term}`)
    expect(markdown).toContain('canonical_url: "https://test.example.com/search"')
  })

  it('keeps tracking parameters out of the canonical URL', async () => {
    const response = await fetch('/search.md?utm_source=x')
    expect(response.status).toBe(200)
    expect(await response.text()).toContain('canonical_url: "https://test.example.com/search"\n')
    const link = response.headers.get('link')
    expect(link).toContain('<https://test.example.com/search>; rel="canonical"')
    expect(link).toContain('<https://test.example.com/search?utm_source=x>; rel="alternate"; type="text/html"')
  })

  it('advertises the Markdown alternate with the query', async () => {
    const response = await fetch('/search?q=x', {
      headers: { accept: 'text/html' },
    })
    expect(response.headers.get('link')).toContain('/search.md?q=x>')
  })

  it('keeps encoded query values in alternate links', async () => {
    const response = await fetch('/search.md?q=a%26b%3Dc')
    expect(response.headers.get('link')).toContain('/search?q=a%26b%3Dc>')
    expect(await response.text()).toContain('Results for a&b=c')
  })

  it('redirects when the HTML page changes its query', async () => {
    const response = await fetch('/search.md?q=x&move=all', { redirect: 'manual' })
    expect(response.status).toBe(302)
    expect(response.headers.get('location')).toBe('/search.md?q=all')
  })
})
