import type { RuntimeI18nConfig, RuntimeRouteContext } from './i18n'
import { parseURL } from 'ufo'
import { ARD_PATH } from '../../ard'
import { resolveLocaleAlternateUrl } from '../../i18n-url'
import { toMarkdownPath } from '../../markdown-path'
import { computeLocaleAlternates } from './i18n'

const RE_ENCODED_ESCAPE = /%25(?=[\dA-F]{2})/gi

/**
 * Encode a URL path for safe inclusion in an HTTP header value.
 * HTTP header values must be ASCII-only per RFC 9110 §5.5, so paths containing
 * non-Latin characters (e.g. Chinese, Cyrillic) must be percent-encoded or
 * Cloudflare (and other RFC-compliant runtimes) will reject the header.
 * `encodeURI` preserves `/` separators and other reserved URL characters.
 * Existing percent escapes, such as `%26` in a query value, stay as they are.
 */
export function encodePathForHeader(path: string): string {
  return encodeURI(path).replace(RE_ENCODED_ESCAPE, '%')
}

type LinkUrlResolver = (path: string) => string

export const LLMS_TXT_PATH = '/llms.txt'

interface LinkHeaderConfig {
  apiCatalog?: { href: string }
  /** Set when the module serves the ARD catalog. */
  aiCatalog?: unknown
  aiTerms?: { href: string }
  describedby?: boolean
  markdownAvailable?: false
  i18n?: RuntimeI18nConfig | null
}

function resolveHeaderUrl(path: string, resolveUrl?: LinkUrlResolver): string {
  if (!resolveUrl)
    return path
  try {
    return resolveUrl(path)
  }
  catch {
    return path
  }
}

/** Build the request-specific links shared by success and error responses. */
function buildBaseParts(
  path: string,
  variant: 'html' | 'markdown',
  config: LinkHeaderConfig,
  resolveUrl?: LinkUrlResolver,
): string[] {
  const parts: string[] = []
  if (variant === 'html') {
    if (config.markdownAvailable !== false) {
      const href = resolveHeaderUrl(toMarkdownPath(path), resolveUrl)
      parts.push(`<${encodePathForHeader(href)}>; rel="alternate"; type="text/markdown"`)
    }
  }
  else {
    const href = resolveHeaderUrl(path, resolveUrl)
    parts.push(`<${encodePathForHeader(href)}>; rel="alternate"; type="text/html"`)
    // The canonical drops the query, so tracking parameters cannot split it.
    const canonical = resolveHeaderUrl(parseURL(path).pathname, resolveUrl)
    parts.push(`<${encodePathForHeader(canonical)}>; rel="canonical"`)
  }

  if (config.describedby !== false) {
    const href = resolveHeaderUrl(LLMS_TXT_PATH, resolveUrl)
    parts.push(`<${encodePathForHeader(href)}>; rel="describedby"`)
  }

  if (config.aiTerms)
    parts.push(`<${config.aiTerms.href}>; rel="ai-terms"`)

  return parts
}

function appendLocaleParts(
  parts: string[],
  path: string,
  variant: 'html' | 'markdown',
  config: LinkHeaderConfig,
  resolveUrl: LinkUrlResolver | undefined,
  routeContext: RuntimeRouteContext,
) {
  if (config.i18n) {
    const { pathname, search } = parseURL(path)
    const alternates = computeLocaleAlternates(pathname, config.i18n, routeContext)
    for (const alt of alternates) {
      const alternatePath = variant === 'markdown'
        ? toMarkdownPath(`${alt.path}${search}`)
        : `${alt.path}${search}`
      const href = resolveLocaleAlternateUrl(
        { ...alt, path: alternatePath },
        candidate => resolveHeaderUrl(candidate, resolveUrl),
      )
      parts.push(`<${encodePathForHeader(href)}>; rel="alternate"; hreflang="${alt.hreflang}"`)
    }
  }
}

function buildCatalogParts(config: LinkHeaderConfig, resolveUrl?: LinkUrlResolver): string[] {
  const parts: string[] = []
  if (config.apiCatalog)
    parts.push(`<${encodePathForHeader(config.apiCatalog.href)}>; rel="api-catalog"`)
  if (config.aiCatalog)
    parts.push(`<${encodePathForHeader(resolveHeaderUrl(ARD_PATH, resolveUrl))}>; rel="ard"`)
  return parts
}

export function buildLinkHeader(
  path: string,
  variant: 'html' | 'markdown',
  config: LinkHeaderConfig,
  resolveUrl?: LinkUrlResolver,
  routeContext: RuntimeRouteContext = {},
): string {
  const parts = buildBaseParts(path, variant, config, resolveUrl)
  appendLocaleParts(parts, path, variant, config, resolveUrl, routeContext)
  parts.push(...buildCatalogParts(config, resolveUrl))
  return parts.join(', ')
}

/** Resolve request-specific URLs once for both success and error responses. */
export function buildStatusAwareLinkHeaders(
  path: string,
  variant: 'html' | 'markdown',
  config: LinkHeaderConfig,
  resolveUrl?: LinkUrlResolver,
  routeContext: RuntimeRouteContext = {},
): { error: string, success: string } {
  const parts = buildBaseParts(path, variant, config, resolveUrl)
  const catalog = buildCatalogParts(config, resolveUrl)
  const error = [
    ...parts,
    ...catalog,
  ].join(', ')
  if (!config.i18n)
    return { error, success: error }

  appendLocaleParts(parts, path, variant, config, resolveUrl, routeContext)
  parts.push(...catalog)
  return {
    error,
    success: parts.join(', '),
  }
}
