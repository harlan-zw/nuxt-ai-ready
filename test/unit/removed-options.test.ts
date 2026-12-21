import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { installModule } from '@nuxt/kit'
import { loadNuxt } from 'nuxt'
import { describe, expect, it } from 'vitest'
import module from '../../src/module'
import { resolveRemovedOptionsError } from '../../src/utils/removed-options'

describe('resolveRemovedOptionsError', () => {
  it('names the replacement and keeps the configured value', () => {
    const message = resolveRemovedOptionsError({ cacheMaxAgeSeconds: 300 })
    expect(message).toContain('`cacheMaxAgeSeconds`')
    expect(message).toContain('aiReady: { llmsTxtCacheSeconds: 300 }')
  })

  it('reports a key that is present with an undefined value', () => {
    expect(resolveRemovedOptionsError({ cacheMaxAgeSeconds: undefined })).toContain('llmsTxtCacheSeconds')
  })

  it('accepts the replacement option', () => {
    expect(resolveRemovedOptionsError({ llmsTxtCacheSeconds: 300 })).toBeUndefined()
  })
})

describe('removed module options', () => {
  async function setup(config: { inline?: Record<string, unknown>, aiReady?: Record<string, unknown> }) {
    const rootDir = await mkdtemp(join(tmpdir(), 'ai-ready-removed-'))
    const nuxt = await loadNuxt({
      cwd: rootDir,
      ready: false,
      dev: false,
      overrides: {
        modules: [],
        ...(config.aiReady
          ? { aiReady: config.aiReady }
          : {}),
      },
    })
    const run = installModule(module, { database: false, agentSkills: false, ...config.inline }, nuxt)
    return {
      run,
      async cleanup() {
        await nuxt.close()
        await rm(rootDir, { recursive: true, force: true })
      },
    }
  }

  it.each([
    {
      source: 'inline options',
      config: {
        inline: { cacheMaxAgeSeconds: 300 },
      },
    },
    {
      source: 'the aiReady key',
      config: {
        aiReady: { cacheMaxAgeSeconds: 300 },
      },
    },
  ])('fails the build when $source set cacheMaxAgeSeconds', async ({ config }) => {
    const { run, cleanup } = await setup(config)
    try {
      await expect(run).rejects.toThrow('aiReady: { llmsTxtCacheSeconds: 300 }')
    }
    finally {
      await cleanup()
    }
  })

  it('skips the check when the module is disabled', async () => {
    const { run, cleanup } = await setup({
      inline: { enabled: false, cacheMaxAgeSeconds: 300 },
    })
    try {
      await expect(run).resolves.toBeUndefined()
    }
    finally {
      await cleanup()
    }
  })
})
