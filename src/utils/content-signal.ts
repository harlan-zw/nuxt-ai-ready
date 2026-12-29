import type { ModuleOptions } from '../runtime/types'

/**
 * The Content-Signal line robots.txt gets when `aiReady.contentSignal` is not
 * configured. It allows search and AI input and states no training
 * preference, so `ai-train` is left out.
 */
export const DEFAULT_CONTENT_SIGNAL = 'search=yes, ai-input=yes'

export type ContentSignalPolicy
  = | { _tag: 'Disabled' }
    | { _tag: 'Default' }
    | { _tag: 'Configured', contentSignal: string, contentUsage?: string }

/**
 * An object states the whole policy, so a permission it leaves out is sent
 * as `no`. Only an unset option gets the default.
 */
export function resolveContentSignalPolicy(option: ModuleOptions['contentSignal']): ContentSignalPolicy {
  if (option === false)
    return { _tag: 'Disabled' }
  if (option === undefined)
    return { _tag: 'Default' }
  const value = (allowed?: boolean) => allowed ? 'yes' : 'no'
  const usage = (allowed?: boolean) => allowed ? 'y' : 'n'
  return {
    _tag: 'Configured',
    // One comma-separated line: validators reject one line per signal.
    contentSignal: `ai-train=${value(option.aiTrain)}, search=${value(option.search)}, ai-input=${value(option.aiInput)}`,
    // Opt-in: Lighthouse's robots-txt audit fails Content-Usage as an unknown directive.
    // draft-ietf-aipref-vocab-08 defines train-ai, search and ai-use. `ai-use`
    // covers content given to a generative AI model as input, as `ai-input` does.
    ...(option.contentUsage === true && {
      contentUsage: `train-ai=${usage(option.aiTrain)}, search=${usage(option.search)}, ai-use=${usage(option.aiInput)}`,
    }),
  }
}

export interface RobotsGroup {
  userAgent?: string | string[]
  disallow?: string | string[]
  allow?: string | string[]
  contentSignal?: unknown
  contentUsage?: unknown
}

type ContentSignalPermission = 'search' | 'aiInput' | 'aiTrain'

interface SignalPermissions {
  search: boolean
  aiInput: boolean
  aiTrain: boolean
}

interface AiCrawlerSpec {
  name: string
  permissions: readonly ContentSignalPermission[]
}

/**
 * Known AI crawlers grouped by the Content-Signal permission they represent.
 * Dedicated search and user-retrieval crawlers are checked when `search` or
 * `ai-input` is allowed; training crawlers are checked only when `ai-train`
 * is explicitly allowed.
 */
const AI_CRAWLERS: readonly AiCrawlerSpec[] = [
  // AI search & user-directed retrieval crawlers
  {
    name: 'OAI-SearchBot',
    permissions: ['search'],
  },
  {
    name: 'ChatGPT-User',
    permissions: ['aiInput'],
  },
  {
    name: 'PerplexityBot',
    permissions: ['search'],
  },
  {
    name: 'Perplexity-User',
    permissions: ['aiInput'],
  },
  {
    name: 'Claude-SearchBot',
    permissions: ['search'],
  },
  {
    name: 'Claude-User',
    permissions: ['aiInput'],
  },
  {
    name: 'MistralAI-User',
    permissions: ['aiInput'],
  },
  {
    name: 'MistralAI-Index',
    permissions: ['search'],
  },
  {
    name: 'DuckAssistBot',
    permissions: ['search', 'aiInput'],
  },
  {
    name: 'Amzn-SearchBot',
    permissions: ['search'],
  },
  {
    name: 'Amzn-User',
    permissions: ['aiInput'],
  },
  {
    name: 'meta-webindexer',
    permissions: ['search'],
  },
  {
    name: 'meta-externalfetcher',
    permissions: ['aiInput'],
  },
  // AI training crawlers (flagged only when aiTrain is explicitly allowed)
  {
    name: 'GPTBot',
    permissions: ['aiTrain'],
  },
  {
    name: 'ClaudeBot',
    permissions: ['aiTrain'],
  },
  {
    name: 'CCBot',
    permissions: ['aiTrain'],
  },
  {
    name: 'Google-Extended',
    permissions: ['aiTrain'],
  },
  {
    name: 'Applebot-Extended',
    permissions: ['aiTrain'],
  },
  {
    name: 'meta-externalagent',
    permissions: ['aiTrain'],
  },
  {
    name: 'Amazonbot',
    permissions: ['aiTrain'],
  },
  {
    name: 'MistralAI-Training',
    permissions: ['aiTrain'],
  },
]

const AI_TRAINING_CRAWLERS = new Set(
  AI_CRAWLERS
    .filter(crawler => crawler.permissions.includes('aiTrain'))
    .map(crawler => crawler.name.toLowerCase()),
)

function hasContentSignal(value: unknown): boolean {
  if (Array.isArray(value))
    return value.some(Boolean)
  if (value && typeof value === 'object')
    return Object.keys(value).length > 0
  return Boolean(value)
}

function groupUserAgents(group: RobotsGroup): string[] {
  if (group.userAgent === undefined)
    return ['*']
  const list = Array.isArray(group.userAgent)
    ? group.userAgent
    : [group.userAgent]
  return list.length > 0
    ? list
    : ['*']
}

function isWildcardGroup(group: RobotsGroup): boolean {
  const userAgents = groupUserAgents(group)
  return userAgents.length === 1 && userAgents[0] === '*'
}

function wildcardGroup(groups: RobotsGroup[]): RobotsGroup {
  const existing = groups.find(isWildcardGroup)
  if (existing)
    return existing
  const group: RobotsGroup = {
    userAgent: ['*'],
    disallow: [''],
  }
  groups.push(group)
  return group
}

function asList(value?: string | string[]): string[] {
  if (value === undefined)
    return []
  if (Array.isArray(value))
    return value
  return [value]
}

function isWholeSiteDisallow(rule: string): boolean {
  const trimmed = rule.trim()
  return trimmed === '/' || trimmed === '/*'
}

function rulesBlockWholeSite(disallow: string[], allow: string[]): boolean {
  return disallow.some(isWholeSiteDisallow) && !allow.some(rule => rule.trim().length > 0)
}

/** A crawler that matches `Disallow: /` with no `Allow` rule fetches nothing, so it needs no policy. */
function blocksWholeSite(group: RobotsGroup): boolean {
  return rulesBlockWholeSite(asList(group.disallow), asList(group.allow))
}

function wildcardBlocksWholeSite(groups: ReadonlyArray<RobotsGroup>): boolean {
  const wildcardGroups = groups.filter(group => groupUserAgents(group).some(ua => ua.trim() === '*'))
  if (wildcardGroups.length === 0)
    return false
  return rulesBlockWholeSite(
    wildcardGroups.flatMap(group => asList(group.disallow)),
    wildcardGroups.flatMap(group => asList(group.allow)),
  )
}

function parseSignalEntries(value: unknown): Partial<SignalPermissions> {
  const result: Partial<SignalPermissions> = {}
  const applyPair = (key: string, raw: string) => {
    const normalized = raw.trim().toLowerCase()
    if (normalized !== 'yes' && normalized !== 'no')
      return
    const allowed = normalized === 'yes'
    switch (key.trim().toLowerCase()) {
      case 'search':
        result.search = allowed
        break
      case 'ai-input':
        result.aiInput = allowed
        break
      case 'ai-train':
        result.aiTrain = allowed
        break
    }
  }
  const parseLine = (line: string) => {
    const trimmed = line.trim()
    if (!trimmed)
      return
    let expr = trimmed
    if (trimmed.startsWith('/')) {
      const spaceIndex = trimmed.search(/\s/)
      if (spaceIndex === -1 || trimmed.slice(0, spaceIndex) !== '/')
        return
      expr = trimmed.slice(spaceIndex + 1).trim()
    }
    for (const part of expr.split(',')) {
      const [key, val] = part.split('=')
      if (key && val)
        applyPair(key, val)
    }
  }
  if (typeof value === 'string') {
    parseLine(value)
  }
  else if (Array.isArray(value)) {
    for (const item of value) {
      if (typeof item === 'string')
        parseLine(item)
    }
  }
  else if (value && typeof value === 'object') {
    for (const [key, val] of Object.entries(value)) {
      if (typeof val === 'string')
        applyPair(key, val)
    }
  }
  return result
}

function hasDefaultYieldSignal(groups: ReadonlyArray<RobotsGroup>): boolean {
  return groups.some(group => (isWildcardGroup(group) || !blocksWholeSite(group)) && hasContentSignal(group.contentSignal))
}

function resolveSitePermissions(groups: ReadonlyArray<RobotsGroup>, policy: ContentSignalPolicy): SignalPermissions {
  switch (policy._tag) {
    case 'Disabled':
      return { search: false, aiInput: false, aiTrain: false }
    case 'Configured': {
      const parsed = parseSignalEntries(policy.contentSignal)
      return {
        search: parsed.search === true,
        aiInput: parsed.aiInput === true,
        aiTrain: parsed.aiTrain === true,
      }
    }
    case 'Default': {
      if (!hasDefaultYieldSignal(groups))
        return { search: true, aiInput: true, aiTrain: false }
      const merged: Partial<SignalPermissions> = {}
      for (const group of groups) {
        if (isWildcardGroup(group) && hasContentSignal(group.contentSignal))
          Object.assign(merged, parseSignalEntries(group.contentSignal))
      }
      return {
        search: merged.search === true,
        aiInput: merged.aiInput === true,
        aiTrain: merged.aiTrain === true,
      }
    }
  }
}

/**
 * Find known AI crawlers blocked across the whole site (`Disallow: /` with no
 * `Allow` rule) whose purpose is allowed by the active Content-Signal policy.
 *
 * Returns an empty list when Content-Signal is disabled, when no relevant
 * permission is allowed, or when the wildcard `*` group itself blocks the
 * whole site (for example on staging or non-indexable environments).
 */
export function findBlockedAiCrawlers(groups: ReadonlyArray<RobotsGroup>, policy: ContentSignalPolicy): string[] {
  const sitePermissions = resolveSitePermissions(groups, policy)
  if (!sitePermissions.search && !sitePermissions.aiInput && !sitePermissions.aiTrain)
    return []
  if (wildcardBlocksWholeSite(groups))
    return []

  const groupsByAgent = new Map<string, RobotsGroup[]>()
  for (const group of groups) {
    const seen = new Set<string>()
    for (const rawAgent of groupUserAgents(group)) {
      const normalized = rawAgent.trim().toLowerCase()
      if (!normalized || normalized === '*' || seen.has(normalized))
        continue
      seen.add(normalized)
      const list = groupsByAgent.get(normalized)
      if (list)
        list.push(group)
      else
        groupsByAgent.set(normalized, [group])
    }
  }

  const blocked: string[] = []
  for (const crawler of AI_CRAWLERS) {
    const matchingGroups = groupsByAgent.get(crawler.name.toLowerCase())
    if (!matchingGroups)
      continue
    if (!rulesBlockWholeSite(
      matchingGroups.flatMap(group => asList(group.disallow)),
      matchingGroups.flatMap(group => asList(group.allow)),
    )) {
      continue
    }
    const hasOwnSignal = matchingGroups.some(group => hasContentSignal(group.contentSignal))
    const effective: SignalPermissions = hasOwnSignal
      ? (() => {
          const own: Partial<SignalPermissions> = {}
          for (const group of matchingGroups) {
            if (hasContentSignal(group.contentSignal))
              Object.assign(own, parseSignalEntries(group.contentSignal))
          }
          return {
            search: own.search === true,
            aiInput: own.aiInput === true,
            aiTrain: own.aiTrain === true,
          }
        })()
      : sitePermissions
    if (crawler.permissions.some(permission => effective[permission]))
      blocked.push(crawler.name)
  }
  return blocked
}

export function formatBlockedAiCrawlersWarning(
  crawlers: readonly string[],
  policy: ContentSignalPolicy,
  options?: {
    blockAiBots?: boolean | 'training'
    groups?: ReadonlyArray<RobotsGroup>
  },
): string {
  const list = crawlers.join(', ')
  const sitePermissions = resolveSitePermissions(options?.groups ?? [], policy)
  const allowsAiTrain = sitePermissions.aiTrain
    || crawlers.some(crawler => AI_TRAINING_CRAWLERS.has(crawler.toLowerCase()))
  const manualFix = 'Remove their Disallow: / rules to allow them. If the block is intentional, set a matching Content-Signal on their group.'
  if (allowsAiTrain) {
    return [
      `robots.txt blocks AI crawlers that Content-Signal allows: ${list}.`,
      manualFix,
      'To update Content-Signal, change aiReady.contentSignal or the Content-Signal directive in robots.txt.',
    ].join('\n  ')
  }
  const fix = options?.blockAiBots === true
    ? 'robots.blockAiBots: true blocks AI search and retrieval crawlers. Set robots: { blockAiBots: \'training\' } to block only training crawlers.'
    : manualFix
  return [
    `robots.txt blocks AI crawlers that Content-Signal allows: ${list}.`,
    fix,
    'To disable Content-Signal, set aiReady: { contentSignal: false }.',
  ].join('\n  ')
}

/**
 * Named groups that get the module's policy. RFC 9309 section 2.2.1 says a
 * crawler with its own group ignores the `*` group, so a policy only in the
 * `*` group never reaches it.
 */
function namedGroups(groups: RobotsGroup[]): RobotsGroup[] {
  return groups.filter(group => !isWildcardGroup(group) && !blocksWholeSite(group))
}

/**
 * Write the policy into the resolved `@nuxtjs/robots` config, which robots
 * passes to its `robots:config` hook. Robots copies its options when it
 * installs, so a group written to `nuxt.options.robots` after that never
 * reaches robots.txt.
 *
 * The policy goes to the wildcard group and to every named group that can
 * crawl the site. A named group keeps a Content-Signal or Content-Usage line
 * that it already sets.
 *
 * The default yields to a Content-Signal that any group already sets, from
 * the robots config or a merged robots.txt file. A configured policy is the
 * site's explicit choice, so it replaces the wildcard group's value.
 */
export function applyContentSignalPolicy(groups: RobotsGroup[], policy: ContentSignalPolicy): void {
  switch (policy._tag) {
    case 'Disabled':
      return
    case 'Default': {
      if (hasDefaultYieldSignal(groups))
        return
      wildcardGroup(groups).contentSignal = [DEFAULT_CONTENT_SIGNAL]
      for (const named of namedGroups(groups))
        named.contentSignal = [DEFAULT_CONTENT_SIGNAL]
      return
    }
    case 'Configured': {
      const group = wildcardGroup(groups)
      group.contentSignal = [policy.contentSignal]
      if (policy.contentUsage)
        group.contentUsage = [policy.contentUsage]
      for (const named of namedGroups(groups)) {
        if (!hasContentSignal(named.contentSignal))
          named.contentSignal = [policy.contentSignal]
        if (policy.contentUsage && !hasContentSignal(named.contentUsage))
          named.contentUsage = [policy.contentUsage]
      }
    }
  }
}
