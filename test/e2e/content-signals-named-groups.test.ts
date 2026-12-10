import { createResolver } from '@nuxt/kit'
import { $fetch, setup } from '@nuxt/test-utils/e2e'
import { describe, expect, it } from 'vitest'

const { resolve } = createResolver(import.meta.url)

/** Split robots.txt into groups, keyed by their first User-agent line. */
function robotsGroups(robotsTxt: string): Map<string, string[]> {
  const groups = new Map<string, string[]>()
  for (const block of robotsTxt.split(/\n\s*\n/)) {
    const lines = block.split('\n').map(line => line.trim()).filter(line => line && !line.startsWith('#'))
    const userAgent = lines.find(line => line.startsWith('User-agent:'))
    if (userAgent)
      groups.set(userAgent.slice('User-agent:'.length).trim(), lines)
  }
  return groups
}

// RFC 9309 section 2.2.1: a crawler with its own named group ignores the `*` group.
describe('robots.txt content signals in named groups', async () => {
  await setup({
    rootDir: resolve('../fixtures/content-signals-content-usage'),
    build: true,
    server: true,
    nuxtConfig: {
      robots: {
        blockAiBots: true,
        groups: [
          {
            userAgent: ['Googlebot'],
            disallow: ['/private'],
          },
          {
            userAgent: ['Bingbot'],
            disallow: [''],
            contentSignal: { 'search': 'yes', 'ai-input': 'no', 'ai-train': 'no' },
          },
        ],
      },
    },
  })

  it('writes the configured policy to a named group', async () => {
    const group = robotsGroups(await $fetch<string>('/robots.txt')).get('Googlebot')

    expect(group).toContain('Content-Signal: ai-train=yes, search=yes, ai-input=no')
    expect(group?.some(line => line.startsWith('Content-Usage:'))).toBe(true)
  })

  it('keeps the policy in the wildcard group', async () => {
    const group = robotsGroups(await $fetch<string>('/robots.txt')).get('*')

    expect(group).toContain('Content-Signal: ai-train=yes, search=yes, ai-input=no')
  })

  it('keeps a named group policy that the site sets', async () => {
    const group = robotsGroups(await $fetch<string>('/robots.txt')).get('Bingbot')

    expect(group?.filter(line => line.startsWith('Content-Signal:'))).toEqual(['Content-Signal: search=yes, ai-input=no, ai-train=no'])
  })

  it('leaves groups that block the whole site unchanged', async () => {
    const robotsTxt = await $fetch<string>('/robots.txt')
    const blocked = [
      ...robotsGroups(robotsTxt).values(),
    ].filter(lines => lines.includes('Disallow: /'))

    expect(blocked).not.toHaveLength(0)
    for (const lines of blocked)
      expect(lines.some(line => /^Content-(?:Signal|Usage):/.test(line))).toBe(false)
  })
})
