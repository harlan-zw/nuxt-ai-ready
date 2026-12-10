import { describe, expect, it } from 'vitest'
import { applyContentSignalPolicy, resolveContentSignalPolicy } from '../../src/utils/content-signal'

describe('content signal policy in named groups', () => {
  it('writes the policy to a named group that allows part of a blocked site', () => {
    const groups: Record<string, unknown>[] = [
      {
        userAgent: ['*'],
        disallow: [''],
      },
      {
        userAgent: ['GPTBot'],
        disallow: ['/'],
        allow: ['/blog'],
      },
    ]

    applyContentSignalPolicy(groups, resolveContentSignalPolicy({ aiTrain: false, search: true, aiInput: true }))

    expect(groups[1]?.contentSignal).toEqual(['ai-train=no, search=yes, ai-input=yes'])
  })

  it('writes nothing when the policy is disabled', () => {
    const groups: Record<string, unknown>[] = [
      {
        userAgent: ['Googlebot'],
        disallow: [''],
      },
    ]

    applyContentSignalPolicy(groups, resolveContentSignalPolicy(false))

    expect(groups).toEqual([
      {
        userAgent: ['Googlebot'],
        disallow: [''],
      },
    ])
  })
})
