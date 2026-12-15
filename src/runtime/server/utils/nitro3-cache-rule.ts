import { cache as nitroCache } from '#ai-ready-virtual/nitro-cache-rule.mjs'
import { markdownRequests, RE_MARKDOWN_PATH_CASE_INSENSITIVE } from './nitro3-markdown-requests'

const RE_MARKDOWN_CONSTRAINT = /\\\.md(?:\||\)$)/i

export const cache: typeof nitroCache = {
  ...nitroCache,
  handler(rule) {
    const handleCache = nitroCache.handler(rule)
    const lastSegment = rule.route.slice(rule.route.lastIndexOf('/') + 1)
    if (RE_MARKDOWN_PATH_CASE_INSENSITIVE.test(rule.route) || RE_MARKDOWN_CONSTRAINT.test(lastSegment))
      return handleCache
    return (event, next) => {
      if (markdownRequests.has(event))
        return next()
      return handleCache(event, next)
    }
  },
}
