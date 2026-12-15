import { createRouteRulesMatcher, cache as nitroCache } from '#ai-ready-virtual/nitro-cache-rule.mjs'
import { markdownRequests, RE_MARKDOWN_PATH_CASE_INSENSITIVE } from './nitro3-markdown-requests'

const constrainedMatchers = new Map<string, ReturnType<typeof createRouteRulesMatcher>>()

function matchesLegacyCacheRule(route: string, method: string, pathname: string) {
  let match = constrainedMatchers.get(route)
  if (!match) {
    match = createRouteRulesMatcher({
      '/**.md': { cache: false },
      [route]: { cache: {} },
    }, {
      handlers: { cache: undefined },
    })
    constrainedMatchers.set(route, match)
  }
  return match(method, pathname).routeRules.cache !== undefined
}

export const cache: typeof nitroCache = {
  ...nitroCache,
  handler(rule) {
    const handleCache = nitroCache.handler(rule)
    if (RE_MARKDOWN_PATH_CASE_INSENSITIVE.test(rule.route))
      return handleCache
    const constrained = rule.route.includes('(')
    return (event, next) => {
      const pathname = markdownRequests.get(event)
      if (pathname !== undefined && !(constrained && matchesLegacyCacheRule(rule.route, event.req.method, pathname)))
        return next()
      return handleCache(event, next)
    }
  },
}
