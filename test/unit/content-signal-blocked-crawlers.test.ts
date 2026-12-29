import { describe, expect, it } from 'vitest'
import {
  applyContentSignalPolicy,
  findBlockedAiCrawlers,
  formatBlockedAiCrawlersWarning,
  resolveContentSignalPolicy,
} from '../../src/utils/content-signal'

describe('findBlockedAiCrawlers', () => {
  it('flags blocked AI search and user-retrieval crawlers under the default policy', () => {
    const groups = [
      {
        userAgent: ['*'],
        disallow: [''],
      },
      {
        userAgent: [
          'OAI-SearchBot',
          'ChatGPT-User',
          'PerplexityBot',
          'Perplexity-User',
          'Claude-SearchBot',
          'Claude-User',
          'MistralAI-User',
          'DuckAssistBot',
        ],
        disallow: ['/'],
      },
    ]

    const policy = resolveContentSignalPolicy(undefined)
    expect(findBlockedAiCrawlers(groups, policy)).toEqual([
      'OAI-SearchBot',
      'ChatGPT-User',
      'PerplexityBot',
      'Perplexity-User',
      'Claude-SearchBot',
      'Claude-User',
      'MistralAI-User',
      'DuckAssistBot',
    ])

    // Result stays identical after applying the policy to the groups.
    applyContentSignalPolicy(groups, policy)
    expect(findBlockedAiCrawlers(groups, policy)).toEqual([
      'OAI-SearchBot',
      'ChatGPT-User',
      'PerplexityBot',
      'Perplexity-User',
      'Claude-SearchBot',
      'Claude-User',
      'MistralAI-User',
      'DuckAssistBot',
    ])
  })

  it('ignores pure training crawlers when aiTrain is not allowed', () => {
    const groups = [
      {
        userAgent: ['*'],
        disallow: [''],
      },
      {
        userAgent: [
          'GPTBot',
          'CCBot',
          'ClaudeBot',
          'Google-Extended',
          'Applebot-Extended',
          'meta-externalagent',
          'Amazonbot',
          'MistralAI-Training',
        ],
        disallow: ['/'],
      },
    ]

    expect(findBlockedAiCrawlers(groups, resolveContentSignalPolicy(undefined))).toEqual([])
    expect(findBlockedAiCrawlers(groups, resolveContentSignalPolicy({
      search: true,
      aiInput: true,
      aiTrain: false,
    }))).toEqual([])
  })

  it('flags blocked training crawlers only when aiTrain is explicitly allowed', () => {
    const groups = [
      {
        userAgent: ['*'],
        disallow: [''],
      },
      {
        userAgent: ['GPTBot', 'CCBot', 'OAI-SearchBot'],
        disallow: ['/'],
      },
    ]

    expect(findBlockedAiCrawlers(groups, resolveContentSignalPolicy({
      aiTrain: true,
      search: false,
      aiInput: false,
    }))).toEqual(['GPTBot', 'CCBot'])
  })

  it('separates search crawlers from user-retrieval crawlers based on configured permissions', () => {
    const groups = [
      {
        userAgent: ['*'],
        disallow: [''],
      },
      {
        userAgent: ['OAI-SearchBot', 'ChatGPT-User', 'DuckAssistBot'],
        disallow: ['/'],
      },
    ]

    expect(findBlockedAiCrawlers(groups, resolveContentSignalPolicy({
      search: true,
      aiInput: false,
      aiTrain: false,
    }))).toEqual(['OAI-SearchBot', 'DuckAssistBot'])

    expect(findBlockedAiCrawlers(groups, resolveContentSignalPolicy({
      search: false,
      aiInput: true,
      aiTrain: false,
    }))).toEqual(['ChatGPT-User', 'DuckAssistBot'])
  })

  it.each([
    ['disabled', false as const],
    [
      'all false',
      { search: false, aiInput: false, aiTrain: false },
    ],
    ['empty object', {}],
  ])('returns nothing when policy is %s', (_label, option) => {
    const groups = [
      {
        userAgent: ['*'],
        disallow: [''],
      },
      {
        userAgent: ['OAI-SearchBot', 'ChatGPT-User', 'GPTBot'],
        disallow: ['/'],
      },
    ]

    expect(findBlockedAiCrawlers(groups, resolveContentSignalPolicy(option))).toEqual([])
  })

  it('returns nothing when the wildcard group blocks the whole site', () => {
    const groups = [
      {
        userAgent: ['*'],
        disallow: ['/'],
      },
      {
        userAgent: ['OAI-SearchBot', 'PerplexityBot'],
        disallow: ['/'],
      },
    ]

    expect(findBlockedAiCrawlers(groups, resolveContentSignalPolicy(undefined))).toEqual([])
  })

  it('still warns when wildcard Disallow: / has an Allow override', () => {
    const groups = [
      {
        userAgent: ['*'],
        disallow: ['/'],
        allow: ['/$'],
      },
      {
        userAgent: ['OAI-SearchBot'],
        disallow: ['/'],
      },
    ]

    expect(findBlockedAiCrawlers(groups, resolveContentSignalPolicy(undefined))).toEqual(['OAI-SearchBot'])
  })

  it('matches user agents case-insensitively and preserves canonical names', () => {
    const groups = [
      {
        userAgent: ['*'],
        disallow: [''],
      },
      {
        userAgent: ['oai-searchbot', 'PERPLEXITY-USER'],
        disallow: ['/'],
      },
    ]

    expect(findBlockedAiCrawlers(groups, resolveContentSignalPolicy(undefined))).toEqual([
      'OAI-SearchBot',
      'Perplexity-User',
    ])
  })

  it('respects Allow overrides within the same group or a separate group for the same agent', () => {
    const groups = [
      {
        userAgent: ['*'],
        disallow: [''],
      },
      {
        userAgent: ['OAI-SearchBot', 'ChatGPT-User'],
        disallow: ['/'],
      },
      {
        userAgent: ['oai-searchbot'],
        allow: ['/'],
      },
      {
        userAgent: ['PerplexityBot'],
        disallow: ['/'],
        allow: ['/docs'],
      },
      {
        userAgent: ['Claude-SearchBot'],
        disallow: ['/admin'],
      },
    ]

    expect(findBlockedAiCrawlers(groups, resolveContentSignalPolicy(undefined))).toEqual([
      'ChatGPT-User',
    ])
  })

  it('respects a site robots.txt Content-Signal that disables search and ai-input under default policy', () => {
    const groups = [
      {
        userAgent: ['*'],
        disallow: [''],
        contentSignal: { 'search': 'no', 'ai-input': 'no', 'ai-train': 'no' },
      },
      {
        userAgent: ['OAI-SearchBot', 'ChatGPT-User'],
        disallow: ['/'],
      },
    ]

    expect(findBlockedAiCrawlers(groups, resolveContentSignalPolicy(undefined))).toEqual([])
  })

  it('respects an explicit Content-Signal on the blocked named group itself', () => {
    const groups = [
      {
        userAgent: ['*'],
        disallow: [''],
      },
      {
        userAgent: ['OAI-SearchBot'],
        disallow: ['/'],
        contentSignal: ['search=no, ai-input=no'],
      },
    ]

    expect(findBlockedAiCrawlers(groups, resolveContentSignalPolicy({
      search: true,
      aiInput: true,
      aiTrain: false,
    }))).toEqual([])
  })

  it('keeps the default wildcard Content-Signal when only a blocked named group sets one', () => {
    const groups: Array<Record<string, unknown>> = [
      {
        userAgent: ['*'],
        disallow: [''],
      },
      {
        userAgent: ['OAI-SearchBot'],
        disallow: ['/'],
        contentSignal: ['search=no, ai-input=no'],
      },
      {
        userAgent: ['PerplexityBot'],
        disallow: ['/'],
      },
    ]
    const policy = resolveContentSignalPolicy(undefined)

    expect(findBlockedAiCrawlers(groups, policy)).toEqual(['PerplexityBot'])

    applyContentSignalPolicy(groups, policy)

    expect(groups[0]?.contentSignal).toEqual(['search=yes, ai-input=yes'])
    expect(groups[1]?.contentSignal).toEqual(['search=no, ai-input=no'])
    expect(findBlockedAiCrawlers(groups, policy)).toEqual(['PerplexityBot'])
  })

  it('yields when a blocked wildcard group sets its own Content-Signal', () => {
    const groups: Array<Record<string, unknown>> = [
      {
        userAgent: ['*'],
        disallow: ['/'],
        contentSignal: ['search=no, ai-train=no'],
      },
      {
        userAgent: ['Googlebot'],
        disallow: [''],
      },
    ]
    const policy = resolveContentSignalPolicy(undefined)

    applyContentSignalPolicy(groups, policy)

    expect(groups[0]?.contentSignal).toEqual(['search=no, ai-train=no'])
    expect(groups[1]?.contentSignal).toBeUndefined()
  })

  it('ignores non-AI crawlers and respects default yield when only a named group sets Content-Signal', () => {
    expect(findBlockedAiCrawlers([
      {
        userAgent: ['*'],
        disallow: [''],
      },
      {
        userAgent: ['Googlebot', 'AhrefsBot'],
        disallow: ['/'],
      },
    ], resolveContentSignalPolicy(undefined))).toEqual([])

    expect(findBlockedAiCrawlers([
      {
        userAgent: ['*'],
        disallow: [''],
      },
      {
        userAgent: ['Googlebot'],
        disallow: [''],
        contentSignal: ['search=yes'],
      },
      {
        userAgent: ['OAI-SearchBot'],
        disallow: ['/*'],
      },
    ], resolveContentSignalPolicy(undefined))).toEqual([])

    expect(findBlockedAiCrawlers([
      {
        userAgent: ['*'],
        disallow: [''],
      },
      {
        userAgent: ['OAI-SearchBot'],
        disallow: ['/*'],
      },
    ], resolveContentSignalPolicy(undefined))).toEqual(['OAI-SearchBot'])
  })

  it('ignores non-root path-scoped Content-Signal lines when resolving site-wide permissions', () => {
    const groups = [
      {
        userAgent: ['*'],
        disallow: [''],
        contentSignal: ['search=yes, ai-input=yes', '/private/ search=no, ai-input=no'],
      },
      {
        userAgent: ['OAI-SearchBot', 'ChatGPT-User'],
        disallow: ['/'],
      },
    ]

    expect(findBlockedAiCrawlers(groups, resolveContentSignalPolicy(undefined))).toEqual([
      'OAI-SearchBot',
      'ChatGPT-User',
    ])

    const rootScopedGroups = [
      {
        userAgent: ['*'],
        disallow: [''],
        contentSignal: ['/ search=yes, ai-input=no', '/docs/ search=no, ai-input=yes'],
      },
      {
        userAgent: ['OAI-SearchBot', 'ChatGPT-User'],
        disallow: ['/'],
      },
    ]

    expect(findBlockedAiCrawlers(rootScopedGroups, resolveContentSignalPolicy(undefined))).toEqual([
      'OAI-SearchBot',
    ])
  })
})

describe('formatBlockedAiCrawlersWarning', () => {
  it('names blocked crawlers and suggests blockAiBots training mode when blockAiBots is true', () => {
    const warning = formatBlockedAiCrawlersWarning(
      ['OAI-SearchBot', 'ChatGPT-User'],
      resolveContentSignalPolicy(undefined),
      { blockAiBots: true },
    )

    expect(warning).toContain('OAI-SearchBot, ChatGPT-User')
    expect(warning).toContain(`blockAiBots: 'training'`)
    expect(warning).toContain('aiReady: { contentSignal: false }')
  })

  it('omits blockAiBots training suggestion when aiTrain is explicitly allowed', () => {
    const warning = formatBlockedAiCrawlersWarning(
      ['GPTBot'],
      resolveContentSignalPolicy({ aiTrain: true, search: false, aiInput: false }),
      { blockAiBots: true },
    )

    expect(warning).toContain('GPTBot')
    expect(warning).not.toContain(`blockAiBots: 'training'`)
    expect(warning).toContain('aiReady.contentSignal')
  })

  it('omits blockAiBots training suggestion when ai-train=yes comes from robots.txt', () => {
    const groups = [
      {
        userAgent: ['*'],
        disallow: [''],
        contentSignal: ['ai-train=yes, search=yes, ai-input=yes'],
      },
      {
        userAgent: ['GPTBot', 'CCBot'],
        disallow: ['/'],
      },
    ]
    const policy = resolveContentSignalPolicy(undefined)
    const blocked = findBlockedAiCrawlers(groups, policy)

    expect(blocked).toEqual(['GPTBot', 'CCBot'])

    const warning = formatBlockedAiCrawlersWarning(blocked, policy, {
      blockAiBots: 'training',
      groups,
    })

    expect(warning).toContain('GPTBot, CCBot')
    expect(warning).not.toContain(`blockAiBots: 'training'`)
    expect(warning).toContain('robots.txt')

    const searchOnlyWarning = formatBlockedAiCrawlersWarning(['OAI-SearchBot'], policy, {
      blockAiBots: true,
      groups,
    })

    expect(searchOnlyWarning).not.toContain(`blockAiBots: 'training'`)
  })

  it('does not suggest blockAiBots training mode for manual bot blocks', () => {
    const warning = formatBlockedAiCrawlersWarning(
      ['OAI-SearchBot'],
      resolveContentSignalPolicy(undefined),
    )

    expect(warning).toContain('OAI-SearchBot')
    expect(warning).not.toContain(`blockAiBots: 'training'`)
    expect(warning).toContain('Remove their Disallow: / rules to allow them.')
    expect(warning).toContain('If the block is intentional, set a matching Content-Signal on their group.')
    expect(warning).toContain('aiReady: { contentSignal: false }')
  })
})
