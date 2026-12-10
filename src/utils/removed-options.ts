const MIGRATION_GUIDE = 'https://nuxtseo.com/docs/ai-ready/releases/v4'

/**
 * Report a module option that a major release removed.
 *
 * A removed option has no effect, so the module fails the build instead of
 * ignoring it. The message names the replacement option.
 */
export function resolveRemovedOptionsError(options: object): string | undefined {
  if (!('cacheMaxAgeSeconds' in options))
    return undefined
  const value = (options as { cacheMaxAgeSeconds?: unknown }).cacheMaxAgeSeconds
  const replacement = typeof value === 'number'
    ? `aiReady: { llmsTxtCacheSeconds: ${value} }`
    : '`llmsTxtCacheSeconds`'
  return [
    '[nuxt-ai-ready] Nuxt AI Ready v4 removed the `cacheMaxAgeSeconds` option.',
    `Rename it to ${replacement}.`,
    `See ${MIGRATION_GUIDE}`,
  ].join('\n  ')
}
