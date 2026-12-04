import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { createResolver } from '@nuxt/kit'
import { $fetch, fetch, setup, url, useTestContext } from '@nuxt/test-utils/e2e'
import { describe, expect, it } from 'vitest'

const { resolve } = createResolver(import.meta.url)
const fixtureRoot = resolve('../fixtures/basic')

const RE_MD_H1 = /^# /
const RE_MD_PAGES_HEADING = /## (Prerendered )?Pages/
const RE_MD_SOURCE_URL = /- \*\*Source:\*\* https?:\/\//
const RE_MD_H1_M = /^# /m
const RE_LLMS_LINK = /^- \[[^\]]+\]\([^)]+\)(?:: .*)?$/

function expectStrictFileListSections(markdown: string) {
  let section: string | undefined
  let linkCount = 0
  const expectSectionLinks = () => {
    if (section)
      expect(linkCount, `${section} must contain at least one file-list link`).toBeGreaterThan(0)
  }

  for (const line of markdown.split('\n')) {
    if (line.startsWith('## ')) {
      expectSectionLinks()
      section = line
      linkCount = 0
      continue
    }
    if (section && line.trim()) {
      expect(line, `Invalid entry beneath ${section}`).toMatch(RE_LLMS_LINK)
      linkCount++
    }
  }
  expectSectionLinks()
}

function getPublicDir() {
  const buildDir = useTestContext().nuxt?.options.buildDir
  if (!buildDir)
    throw new Error('nuxt.options.buildDir not available in test context')
  return join(buildDir, 'output/public')
}

describe('nuxt generate (static build)', async () => {
  await setup({
    rootDir: fixtureRoot,
    build: true,
    server: true,
    nuxtConfig: {
      imports: {
        autoImport: false,
      },
      aiReady: {
        contentNegotiation: false,
      },
      sitemap: {
        // Reproduces sitemap sites that emit canonical trailing slashes. The
        // prerender route itself is stored without one.
        urls: [
          '/',
          '/about',
          '/docs/getting-started',
          '/docs/configuration',
          '/docs/usage',
          '/docs/api',
          '/docs/faq',
          '/render-error/intentional',
          '/render-count/',
        ],
      },
      nitro: {
        prerender: {
          crawlLinks: true,
          routes: [
            '/',
            '/about/',
            '/docs/getting-started',
            '/docs/api',
            '/render-count',
          ],
          failOnError: false,
        },
      },
    },
  })

  describe('llms.txt format', () => {
    it('has valid markdown structure', async () => {
      const llmsTxt = await $fetch('/llms.txt', { responseType: 'text' })

      // Header with site name
      expect(llmsTxt).toMatch(RE_MD_H1)

      // Canonical Origin section
      expect(llmsTxt).toContain('Canonical Origin:')

      // Pages section (either "## Pages" or "## Prerendered Pages" when both types exist)
      expect(llmsTxt).toMatch(RE_MD_PAGES_HEADING)
    })

    it('includes page routes with descriptions', async () => {
      const llmsTxt = await $fetch('/llms.txt', { responseType: 'text' })

      // Pages listed as "- [Title](https://site/route.md): description"
      expect(llmsTxt).toMatch(/- \[[^\]]+\]\(https:\/\/test\.example\.com\/index\.md\): /)
      expect(llmsTxt).toMatch(/- \[[^\]]+\]\(https:\/\/test\.example\.com\/about\.md\): /)
    })

    it('includes page descriptions', async () => {
      const llmsTxt = await $fetch('/llms.txt', { responseType: 'text' })

      expect(llmsTxt).toContain('A test site for the Nuxt AI Search module')
      expect(llmsTxt).toContain('Learn about this test site')
    })

    it('includes LLM Resources section', async () => {
      const llmsTxt = await $fetch('/llms.txt', { responseType: 'text' })

      expect(llmsTxt).toContain('## LLM Resources')
      expect(llmsTxt).toContain('llms-full.txt')
    })

    it('contains only file-list links beneath H2 sections', async () => {
      const llmsTxt = await $fetch<string>('/llms.txt', { responseType: 'text' })

      expectStrictFileListSections(llmsTxt)
    })
  })

  describe('llms-full.txt format', () => {
    it('has valid structure with page sections', async () => {
      const llmsFullTxt = await $fetch('/llms-full.txt', { responseType: 'text' })

      // Header
      expect(llmsFullTxt).toMatch(RE_MD_H1)

      // Independent page boundary and metadata
      expect(llmsFullTxt).toContain('\n---\n\n- **Page:** ')
      expect(llmsFullTxt).toContain('- **Source:** ')
      expect(llmsFullTxt).not.toContain('## Pages')
    })

    it('includes page source URLs', async () => {
      const llmsFullTxt = await $fetch('/llms-full.txt', { responseType: 'text' })

      // Source URLs for pages
      expect(llmsFullTxt).toMatch(RE_MD_SOURCE_URL)
    })

    it('preserves markdown content from pages', async () => {
      const llmsFullTxt = await $fetch('/llms-full.txt', { responseType: 'text' })

      // Content from index page
      expect(llmsFullTxt).toContain('AI-powered semantic search')

      // Content from about page
      expect(llmsFullTxt).toContain('Technology Stack')
    })
  })

  describe('uTF-8 encoding', () => {
    it('preserves UTF-8 characters in llms.txt files', async () => {
      const llmsTxt = await $fetch('/llms.txt', { responseType: 'text' })
      const llmsFullTxt = await $fetch('/llms-full.txt', { responseType: 'text' })

      expect(llmsTxt).toContain('/about')
      expect(llmsFullTxt).toContain('About · Test Site — UTF-8 Support')

      // Key UTF-8 chars preserved
      expect(llmsFullTxt).toContain('·')
      expect(llmsFullTxt).toContain('—')

      // No corruption
      expect(llmsFullTxt).not.toContain('Â·')
      expect(llmsFullTxt).not.toContain('â€"')

      // Diverse UTF-8
      expect(llmsFullTxt).toContain('é')
      expect(llmsFullTxt).toContain('ñ')
      expect(llmsFullTxt).toContain('中文')
      expect(llmsFullTxt).toContain('🚀')
    })
  })

  describe('static .md files', () => {
    it('renders catch-all pages with metadata and Markdown links', async () => {
      const html = await $fetch<string>('/docs/foo/bar', { responseType: 'text' })
      expect(html).toContain('href="/docs/foo/bar.md"')

      const markdown = await $fetch<string>('/docs/foo/bar.md', { responseType: 'text' })
      expect(markdown).toContain('title: "Docs - /docs/foo/bar"')
      expect(markdown).toContain('canonical_url: "https://test.example.com/docs/foo/bar"')

      const llmsTxt = await $fetch<string>('/llms.txt', { responseType: 'text' })
      expect(llmsTxt).toContain('[Docs - /docs/faq](https://test.example.com/docs/faq.md)')
    })

    it('serves prerendered Markdown with its correct content type', async () => {
      const [markdownResponse, htmlResponse] = await Promise.all([
        fetch(url('/about.md')),
        fetch(url('/about')),
      ])

      expect(markdownResponse.headers.get('content-type')).toBe('text/markdown; charset=utf-8')
      expect(markdownResponse.headers.get('vary')).toContain('Accept')
      expect(htmlResponse.headers.get('content-type')).toContain('text/html')
    })

    it('generates .md files for prerendered pages', async () => {
      const aboutMd = await $fetch('/about.md', { responseType: 'text' })

      // Valid markdown content
      expect(aboutMd).toContain('About')
      expect(aboutMd).toContain('Technology Stack')
    })

    it('points each prerendered Markdown page at llms.txt right after its frontmatter', async () => {
      const aboutMd = await $fetch<string>('/about.md', { responseType: 'text' })
      expect(aboutMd).toMatch(/^---\n[\s\S]*?\n---\n\n> Index of every page on this site: \[llms\.txt\]\(https:\/\/test\.example\.com\/llms\.txt\)\n\n/)
      expect(aboutMd.match(/llms\.txt\)/g)).toHaveLength(1)
    })

    it('.md files have proper heading structure', async () => {
      const indexMd = await $fetch('/index.md', { responseType: 'text' })

      // h1 and h2 headings converted
      expect(indexMd).toMatch(RE_MD_H1_M)
      expect(indexMd).toContain('## Features')
    })

    it('does not generate in-directory index.md twins for trailing-slash routes', () => {
      const publicDir = getPublicDir()
      expect(existsSync(join(publicDir, 'about.md'))).toBe(true)
      expect(existsSync(join(publicDir, 'about/index.html'))).toBe(true)
      expect(existsSync(join(publicDir, 'about/index.md'))).toBe(false)
    })
  })

  describe('single render per page', () => {
    it('reuses the page render for its .md twin instead of re-rendering', async () => {
      // The page bakes its SSR render count into the body; the .md twin is
      // converted from the captured first render, so a second render (the old
      // event.fetch double-render path) would surface here as ssr-renders:2.
      const md = await $fetch('/render-count.md', { responseType: 'text' })
      expect(md).toContain('ssr-renders:1')
      expect(md).not.toContain('ssr-renders:2')
    })

    it('does not re-render trailing-slash sitemap entries for llms.txt', async () => {
      const llmsTxt = await $fetch('/llms.txt', { responseType: 'text' })
      expect(llmsTxt).toContain('ssr-renders:1')
      expect(llmsTxt).not.toContain('ssr-renders:2')
    })

    it('renders a sitemap route that fails only once', async () => {
      // This sitemap-only route throws during render, so its .md fetch answers 500. ofetch
      // retries a 500 once by default, which rendered every broken page a
      // second time for a result the indexer discards either way.
      const counts = JSON.parse(await readFile(resolve('../fixtures/basic/.data/render-counts.json'), 'utf-8'))
      expect(counts['/render-error/intentional']).toBe(1)
    })
  })

  describe('error page filtering', () => {
    it('excludes error pages from llms.txt', async () => {
      const llmsTxt = await $fetch('/llms.txt', { responseType: 'text' })

      // The /missing link from index.vue should not appear in llms.txt
      // because it renders as an error page
      expect(llmsTxt).not.toContain('/missing')
    })

    it('excludes error pages from llms-full.txt', async () => {
      const llmsFullTxt = await $fetch('/llms-full.txt', { responseType: 'text' })

      // Error pages should not be in the full content
      expect(llmsFullTxt).not.toContain('/missing')
    })

    it('returns the intentional fixture error', async () => {
      const response = await fetch(url('/render-error/intentional'))
      expect(response.status).toBe(500)
      expect(await response.text()).toContain('Intentional fixture render failure')
    })
  })
})
