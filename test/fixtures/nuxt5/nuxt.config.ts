import type { Nuxt } from 'nuxt/schema'
import { getNitroVersion } from '@nuxt/kit'
import NuxtAiReady from 'nuxt-ai-ready'
import NuxtRobots from '@nuxtjs/robots'
import NuxtSitemap from '@nuxtjs/sitemap'
import NuxtSiteConfig from 'nuxt-site-config'

function verifyBuilder(_options: unknown, nuxt: Nuxt) {
  nuxt.hook('modules:done', () => {
    const expected = 3
    const actual = getNitroVersion(nuxt)
    if (actual !== expected)
      throw new Error(`Expected Nitro ${expected}, resolved ${actual}`)
  })
}

export default defineNuxtConfig({
  workspaceDir: import.meta.dirname,
  future: { compatibilityVersion: 5 },
  modules: [NuxtSiteConfig, verifyBuilder,NuxtRobots, NuxtSitemap, NuxtAiReady],
  mcp: false,
  aiReady: {
    agentSkills: false,
    apiCatalog: {
      entries: [{ anchor: '/mcp', item: { href: '/mcp', type: 'application/json' } }],
    },
    database: {
      type: 'sqlite',
    },
  },
  site: {
    url: 'https://nuxt5.example.com',
  },
  runtimeConfig: {
    aiReadyCompatMarker: 'nuxt-5',
  },
  router: { options: { sensitive: false } },
  routeRules: {
    '/': { headers: { 'CONTENT-SIGNAL': 'ai-train=no' } },
    '/cache/**': { cache: { maxAge: 3600, varies: ['accept'] } },
    '/api/**': { cache: { maxAge: 3600, varies: ['accept'] } },
    '/api/documents/cached.md': { cache: { maxAge: 3600 } },
  },
  nitro: {
    output: { dir: '.output', publicDir: '.output/public' },
    prerender: { routes: ['/'] },
  },
  vite: {
    resolve: {
      dedupe: ['nuxt', 'vue', 'vue-router'],
    },
  },
  compatibilityDate: '2026-06-10',
})
