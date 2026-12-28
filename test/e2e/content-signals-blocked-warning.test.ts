import type { ConsolaReporter } from 'consola'
import { createResolver, loadNuxt } from '@nuxt/kit'
import { consola } from 'consola'
import { describe, expect, it } from 'vitest'

const { resolve } = createResolver(import.meta.url)

async function collectRobotsWarnings(options: {
  dev?: boolean
  overrides?: Record<string, unknown>
}) {
  const warnings: string[] = []
  const reporter: ConsolaReporter = {
    log(log) {
      if (log.type === 'warn' && log.tag === 'nuxt-ai-ready')
        warnings.push(log.args.join(' '))
    },
  }
  consola.addReporter(reporter)
  const nuxt = await loadNuxt({
    cwd: resolve('../fixtures/content-signals-default'),
    dev: options.dev ?? false,
    ready: false,
    overrides: options.overrides,
  })
  await nuxt.ready().finally(async () => {
    consola.removeReporter(reporter)
    await nuxt.close()
  })
  return warnings.filter(warning => warning.includes('robots.txt blocks AI crawlers'))
}

describe('blocked AI search crawler warnings', () => {
  it('warns when robots.blockAiBots blocks AI search crawlers allowed by Content-Signal', async () => {
    const warnings = await collectRobotsWarnings({
      overrides: {
        robots: {
          groups: [],
          blockAiBots: true,
        },
      },
    })

    expect(warnings).toHaveLength(1)
    expect(warnings[0]).toContain('OAI-SearchBot')
    expect(warnings[0]).toContain('ChatGPT-User')
    expect(warnings[0]).toContain('PerplexityBot')
    expect(warnings[0]).not.toContain('GPTBot')
    expect(warnings[0]).toContain(`blockAiBots: 'training'`)
    expect(warnings[0]).toContain('aiReady: { contentSignal: false }')
  }, 60000)

  it('stays silent when blockAiBots only blocks training crawlers', async () => {
    const warnings = await collectRobotsWarnings({
      overrides: {
        robots: {
          groups: [],
          blockAiBots: 'training',
        },
      },
    })

    expect(warnings).toEqual([])
  }, 60000)

  it('stays silent when contentSignal is disabled', async () => {
    const warnings = await collectRobotsWarnings({
      overrides: {
        robots: {
          groups: [],
          blockAiBots: true,
        },
        aiReady: {
          contentSignal: false,
        },
      },
    })

    expect(warnings).toEqual([])
  }, 60000)

  it('stays silent when site.indexable is false', async () => {
    const warnings = await collectRobotsWarnings({
      overrides: {
        site: {
          indexable: false,
        },
        robots: {
          groups: [],
          blockAiBots: true,
        },
      },
    })

    expect(warnings).toEqual([])
  }, 60000)

  it('stays silent during nuxt prepare', async () => {
    const warnings = await collectRobotsWarnings({
      overrides: {
        _prepare: true,
        robots: {
          groups: [],
          blockAiBots: true,
        },
      },
    })

    expect(warnings).toEqual([])
  }, 60000)
})
