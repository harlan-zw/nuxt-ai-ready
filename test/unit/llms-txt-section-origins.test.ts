import type { H3Event } from 'h3'
import type { LlmsTxtConfig } from '../../src/runtime/types'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { buildLlmsTxtFiles } from '../../src/runtime/llms-txt-utils'

const config = vi.hoisted(() => ({
  baseURL: '/',
  llmsTxt: { pages: false, sections: [] } as LlmsTxtConfig,
}))

vi.mock('#nuxtseo/nitro', () => ({
  useRuntimeConfig: () => ({
    'app': { baseURL: config.baseURL },
    'nuxt-ai-ready': { llmsTxt: config.llmsTxt },
  }),
}))
vi.mock('#site-config/server/composables/getSiteConfig', () => ({
  getSiteConfig: (event: H3Event) => ({ name: 'Example', url: event.context.siteOrigin }),
}))
vi.mock('#site-config/server/composables/utils', async () => {
  const { resolveSitePath } = await import('site-config-stack/urls')
  return {
    withSiteUrl: (event: H3Event, path: string) => resolveSitePath(path, {
      siteUrl: event.context.siteOrigin,
      base: config.baseURL,
      absolute: true,
      withBase: true,
    }),
    withSiteTrailingSlash: (_event: H3Event, path: string) => path,
  }
})
vi.mock('../../src/runtime/server/utils/sitemap', () => ({
  getSitemapsFromConfig: () => [],
}))

function event(origin: string): H3Event {
  const url = new URL(`${origin}${config.baseURL}llms.txt`)
  return {
    req: new Request(url),
    url,
    path: url.pathname,
    context: { siteOrigin: origin },
  } as unknown as H3Event
}

beforeEach(() => {
  config.baseURL = '/'
  config.llmsTxt = { pages: false, sections: [] }
})

describe('llms.txt section origins', () => {
  it.each(['localhost', '127.0.0.1', '[::1]'])('resolves baked %s links independently for each request', async (host) => {
    config.llmsTxt.sections = [
      {
        title: 'LLM Resources',
        links: [
          { title: 'Full Content', href: `http://${host}:3000/llms-full.txt?format=full#content` },
        ],
      },
    ]
    for (const origin of ['https://first.example.com', 'https://second.example.com']) {
      const files = await buildLlmsTxtFiles(event(origin))
      expect(files['/llms.txt']).toContain(`[Full Content](${origin}/llms-full.txt?format=full#content)`)
    }
    expect(config.llmsTxt.sections[0]!.links![0]!.href).toBe(`http://${host}:3000/llms-full.txt?format=full#content`)
  })

  it.each(['/docs/llms-full.txt', '/llms-full.txt'])('applies the app base once to %s', async (path) => {
    config.baseURL = '/docs/'
    config.llmsTxt.sections = [
      {
        title: 'Resources',
        links: [
          { title: 'Full Content', href: `http://localhost:3000${path}?format=full#content` },
        ],
      },
    ]
    const files = await buildLlmsTxtFiles(event('https://example.com'))
    expect(files['/llms.txt']).toContain('[Full Content](https://example.com/docs/llms-full.txt?format=full#content)')
  })

  it.each([
    'https://public.example.com/llms-full.txt?format=full#content',
    'https://localhost.example.com/guide',
    '/guide?format=full#content',
    '//localhost:3000/guide',
    'http://[invalid',
  ])('preserves other hrefs: %s', async (href) => {
    config.llmsTxt.sections = [
      {
        title: 'Resources',
        links: [
          { title: 'Guide', href },
        ],
      },
    ]
    const files = await buildLlmsTxtFiles(event('https://example.com'))
    expect(files['/llms.txt']).toContain(`[Guide](${href})`)
  })
})
