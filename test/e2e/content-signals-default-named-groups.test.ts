import { createResolver } from '@nuxt/kit'
import { $fetch, setup } from '@nuxt/test-utils/e2e'
import { describe, expect, it } from 'vitest'

const { resolve } = createResolver(import.meta.url)

describe('robots.txt default content signal in named groups', async () => {
  await setup({
    rootDir: resolve('../fixtures/content-signals-default'),
    build: true,
    server: true,
    nuxtConfig: {
      robots: {
        groups: [
          {
            userAgent: ['Googlebot'],
            disallow: ['/private'],
          },
        ],
      },
    },
  })

  it('writes the default policy to the wildcard and named groups', async () => {
    const robotsTxt = await $fetch<string>('/robots.txt')

    expect(robotsTxt.match(/^Content-Signal:.*$/gm)).toEqual([
      'Content-Signal: search=yes, ai-input=yes',
      'Content-Signal: search=yes, ai-input=yes',
    ])
  })
})
