import type { ParsedMarkdownResult } from './prerender'
import type { ResolvedAiTermsConfig } from './runtime/ai-terms'
import type { AgentSkillConfig, AgentSkillsConfig, ContentNegotiationPolicy, LlmsTxtConfig, ModuleOptions } from './runtime/types'
import type { AgentSkillsConfigIssue, ResolvedAgentSkillsConfig } from './utils/agent-skills-config'
import type { ResolvedApiCatalogConfig } from './utils/api-catalog'
import type { ResolvedDatabase } from './utils/database'
import type { RuntimeI18nConfig } from './utils/i18n'
import type { ResolvedWebMcpConfig } from './utils/webmcp'
import { access, mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { dirname, join, relative, resolve as resolvePath } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { addImports, addNitroPlugin, addPlugin, addServerHandler, addServerImports, createResolver, defineNuxtModule, directoryToURL, extendRouteRules, getLayerDirectories, getNitroVersion, getNuxtVersion, hasNuxtModule, tryResolveModule } from '@nuxt/kit'
import defu from 'defu'
import { useSiteConfig, withSiteUrl } from 'nuxt-site-config/kit'
import { isAgent, isCI, setupNitroRuntimeCompatibility, setupRuntimeAliases } from 'nuxtseo-shared/kit'
import { createNitroRouteRuleMatcher } from 'nuxtseo-shared/server'
import { decodePath } from 'ufo'
import { createBuildPageDataVirtual } from './build-page-data-virtual.ts'
import { contentLookupModule, resolveContentSource } from './content-source.ts'
import { logger } from './logger.ts'
import { resolveModuleEntryUrl } from './module-resolver.ts'
import { readPackageMetadata } from './package-metadata.ts'
import { MARKDOWN_LINK_AVAILABILITY_FILE } from './prerender-constants.ts'
import { AI_TERMS_PATH } from './runtime/ai-terms.ts'
import { parseLlmsTxtConfig } from './runtime/llms-txt-files.ts'
import { toDeployedRoute } from './runtime/route-path.ts'
import { SITEMAP_MD_ROUTE } from './runtime/server/utils/sitemap-md.ts'
import { deriveRuntimeSyncSecret, LEGACY_RUNTIME_SYNC_SECRET_WARNING } from './runtime/sync-secret.ts'
import { registerTypeTemplates } from './templates.ts'
import { AGENT_SKILLS_CACHE_CONTROL, AGENT_SKILLS_INDEX_ROUTE, resolveExternalSkillUrl } from './utils/agent-skills-config.ts'
import { AI_CATALOG_MEDIA_TYPE, AI_CATALOG_PATH, ARD_PATH, createAiCatalogEtag, resolveAiCatalog } from './utils/ai-catalog.ts'
import { resolveAiTermsConfig } from './utils/ai-terms.ts'
import { API_CATALOG_PATH, formatApiCatalogConfigError, resolveApiCatalogConfig } from './utils/api-catalog.ts'
import { readCloudflareAssetRouting } from './utils/cloudflare-config.ts'
import { cloudflarePrerenderedPages, cloudflareStaticFallbackPaths, cloudflareWorkerFirstAdditions } from './utils/cloudflare-negotiation.ts'
import { resolveConfigurationWarnings } from './utils/config-warnings.ts'
import { applyContentSignalPolicy, findBlockedAiCrawlers, formatBlockedAiCrawlersWarning, resolveContentSignalPolicy } from './utils/content-signal.ts'
import { AI_READY_CRON_SCHEDULE } from './utils/cron.ts'
import { checkDrizzleInstall, formatDrizzleMessage, resolveDatabaseConfig } from './utils/database.ts'
import { detectI18n, hasCjkLocale, materializeI18nPages } from './utils/i18n.ts'
import {
  createMcpServerCardEtag,
  MCP_SERVER_CARD_MEDIA_TYPE,
  MCP_SERVER_CARD_WELL_KNOWN_PATHS,
  parseMcpServerCardConfig,
  resolveInstalledMcpProtocolVersions,
  resolveMcpServerCard,
  resolveMcpServerCardName,
  resolveMcpServerCardRoute,
} from './utils/mcp-server-card.ts'
import { hasConfiguredNuxtModule, resolveMcpToolkitState } from './utils/mcp.ts'
import { opaqueJsonModule } from './utils/opaque-json-module.ts'
import { CLOUDFLARE_STATIC_HEADER_RULE_LIMIT, dedupeStaticHeaders, enforceStaticHeaderBudget, ensureStaticHeader, mergeStaticDiscoveryHeaders, normalizeStaticContentSignalHeaders } from './utils/static-headers.ts'
import { applyStaticMarkdownHeaderPlan, planStaticMarkdownHeaderRules, prerenderedMarkdownHeaderRules, staticDescribedbyEntry } from './utils/static-markdown-headers.ts'
import { resolveSiteToolsConfig, resolveWebMcpConfig } from './utils/webmcp.ts'

const MODULE_PACKAGE_NAME = 'nuxt-ai-ready'
// The sitemap parser's own files, not any path that contains its name.
const RE_SITEMAPD_PACKAGE = /[/\\]node_modules[/\\]sitemapd[/\\]/

export interface ModuleHooks {
  /**
   * Hook called when page markdown is generated during prerendering.
   * Called with route and markdown content when content has changed.
   */
  'ai-ready:page:markdown': (context: ParsedMarkdownResult & { route: string }) => void | Promise<void>
  /**
   * Hook to modify llms.txt configuration before it is finalized
   */
  'ai-ready:llms-txt': (payload: {
    sections: LlmsTxtConfig['sections']
    notes: string[]
  }) => void | Promise<void>
  /**
   * Hook called with every agent skill about to be published: the ones
   * discovered under `agentSkills.dir` merged with `agentSkills.skills`.
   * Mutate the array to add external entries, drop a skill, or change its
   * aliases. The root alias is applied after this hook.
   */
  'ai-ready:agent-skills': (payload: {
    skills: AgentSkillConfig[]
  }) => void | Promise<void>
}

declare module '@nuxt/schema' {
  interface NuxtHooks {
    'ai-ready:page:markdown': ModuleHooks['ai-ready:page:markdown']
    'ai-ready:llms-txt': ModuleHooks['ai-ready:llms-txt']
    'ai-ready:agent-skills': ModuleHooks['ai-ready:agent-skills']
  }
}

export interface ModulePublicRuntimeConfig {
  /** @deprecated The generated fallback paths are bundled with the Worker. */
  cloudflarePrerenderedPages?: string[]
  debug: boolean
  debugCron: boolean
  contentNegotiation: ContentNegotiationPolicy
  botNegotiation: boolean
  version: string
  sitemapMd: boolean
  describedby: boolean
  llmsFullTxt?: boolean
  mdreamOptions: ModuleOptions['mdreamOptions']
  markdownCacheHeaders: Required<NonNullable<ModuleOptions['markdownCacheHeaders']>>
  database: ResolvedDatabase
  runtimeSync: {
    enabled: boolean
    ttl: number
    batchSize: number
    pruneTtl: number
  }
  runtimeSyncSecret?: string
  sitemapPrerendered: boolean
  i18n?: RuntimeI18nConfig | null
  ftsTokenizer?: string
  aiCatalog?: {
    cacheMaxAge: number
    document: ReturnType<typeof resolveAiCatalog>
    etag: string
  }
  apiCatalog?: ResolvedApiCatalogConfig
  aiTerms?: ResolvedAiTermsConfig
}

/** Runtime config exposed to the browser, only set when WebMCP is enabled. */
export interface ModuleAppRuntimeConfig {
  webmcp: ResolvedWebMcpConfig
}

export default defineNuxtModule<ModuleOptions>({
  meta: {
    name: 'nuxt-ai-ready',
    compatibility: {
      nuxt: '^4.6.0 || ^5.0.0-0',
    },
    configKey: 'aiReady',
  },
  moduleDependencies: {
    [fileURLToPath(import.meta.resolve('@nuxtjs/robots'))]: {
      version: '>=7.0.0',
    },
    [fileURLToPath(import.meta.resolve('@nuxtjs/sitemap'))]: {
      version: '>=9.0.0',
    },
    // Keep package-relative resolution until the minimum Nuxt version includes this fix:
    // https://github.com/nuxt/nuxt/pull/36542
    [fileURLToPath(import.meta.resolve('nuxt-site-config'))]: {
      version: '>=5.0.0',
    },
    [fileURLToPath(import.meta.resolve('nuxtseo-shared'))]: {
      version: '>=6.0.0',
    },
    '@nuxtjs/mcp-toolkit': {
      version: '>=0.18.0',
      optional: true,
    },
  },
  defaults() {
    return {
      enabled: true,
      debug: false,
      mdreamOptions: {
        minimal: true,
        clean: true,
      } satisfies ModuleOptions['mdreamOptions'],
      markdownCacheHeaders: {
        maxAge: 3600, // 1 hour
        swr: true,
      },
      llmsTxtCacheSeconds: 600, // 10 minutes
    }
  },
  async setup(config, nuxt) {
    const moduleEntryUrl = resolveModuleEntryUrl(import.meta.url)
    const resolveFromModule = createRequire(moduleEntryUrl)
    const nuxtSeoSharedI18nRuntimePath = resolveFromModule.resolve('nuxtseo-shared/i18n-runtime')
    const nuxtSeoSharedUtilsPath = resolveFromModule.resolve('nuxtseo-shared/utils')
    const { resolve } = createResolver(moduleEntryUrl)
    const { version, peerDependencies } = await readPackageMetadata(resolve('../package.json'))

    logger.level = (config.debug || nuxt.options.debug)
      ? 4
      : 3

    if (config.enabled === false) {
      logger.debug('Module is disabled, skipping setup.')
      return
    }
    setupRuntimeAliases({
      namespace: '#ai-ready',
      app: resolve('./runtime/app'),
      server: resolve('./runtime/server'),
    }, nuxt)

    // Agent skills: `public/skills/<name>/SKILL.md` in the project and its layers is
    // discovered, merged with explicit config, offered to the
    // `ai-ready:agent-skills` hook, then given its root alias and resolved.
    const agentSkillsConfig: false | AgentSkillsConfig = config.agentSkills === false
      ? false
      : (config.agentSkills ?? {})
    const agentSkillsError = (issues: AgentSkillsConfigIssue[]): Error => {
      const details = issues
        .map(issue => `${issue.index === undefined
          ? 'agentSkills'
          : `agentSkills.skills[${issue.index}]`}.${issue.field}: ${issue.message}`)
        .join('\n')
      return new Error(`[nuxt-ai-ready] Invalid Agent Skills configuration:\n${details}`)
    }
    let agentSkillsResult: ResolvedAgentSkillsConfig = { _tag: 'Disabled' }
    if (agentSkillsConfig !== false) {
      const { applyRootAlias, prepareAgentSkills, resolveAgentSkillsConfig } = await import('./utils/agent-skills.ts')
      const prepared = await prepareAgentSkills(agentSkillsConfig, {
        rootDir: nuxt.options.rootDir,
        scanDirs: getLayerDirectories(nuxt).map(layer => layer.root),
        publicDirs: getLayerDirectories(nuxt).map(layer => layer.public),
      })
      if (prepared._tag === 'Invalid')
        throw agentSkillsError(prepared.issues)
      const payload: { skills: AgentSkillConfig[] } = { skills: prepared.skills }
      await nuxt.callHook('ai-ready:agent-skills' as any, payload)
      const rooted = applyRootAlias(payload.skills, agentSkillsConfig.root)
      if (rooted._tag === 'Invalid')
        throw agentSkillsError(rooted.issues)
      agentSkillsResult = await resolveAgentSkillsConfig(
        { ...agentSkillsConfig, skills: rooted.skills },
        nuxt.options.rootDir,
        {
          sitemapMd: config.sitemapMd !== false,
          publicDirs: getLayerDirectories(nuxt).map(layer => layer.public),
        },
      )
      if (agentSkillsResult._tag === 'Invalid')
        throw agentSkillsError(agentSkillsResult.issues)
      if (agentSkillsResult._tag === 'Enabled')
        logger.debug(`Publishing ${agentSkillsResult.index.skills.length} agent skill(s): ${agentSkillsResult.index.skills.map(skill => skill.name).join(', ')}`)
    }

    const mcpServerCardResult = parseMcpServerCardConfig(config.mcpServerCard)
    if (mcpServerCardResult._tag === 'Invalid')
      throw new Error(`[nuxt-ai-ready] ${mcpServerCardResult.message}`)

    // --- v0 → v1 deprecation handling ---
    const rawConfig = (nuxt.options as any).aiReady || {}
    if ('cacheMaxAgeSeconds' in rawConfig) {
      logger.warn('`cacheMaxAgeSeconds` is deprecated, use `llmsTxtCacheSeconds` instead.')
      config.llmsTxtCacheSeconds ??= rawConfig.cacheMaxAgeSeconds
    }
    if (rawConfig.mdreamOptions?.preset) {
      logger.warn('`mdreamOptions.preset` is deprecated. Use `mdreamOptions: { minimal: true }` instead. See https://github.com/harlan-zw/nuxt-ai-ready/releases/tag/v1.0.0')
    }

    const requestedSiteTools = resolveSiteToolsConfig(config.tools)
    const mcpToolkitState = resolveMcpToolkitState({
      installed: hasNuxtModule('@nuxtjs/mcp-toolkit')
        || hasConfiguredNuxtModule(nuxt.options.modules, '@nuxtjs/mcp-toolkit'),
      options: nuxt.options.mcp,
      static: nuxt.options.nitro.static === true,
      generating: (nuxt.options as typeof nuxt.options & { _generate?: boolean })._generate === true,
    })
    const mcpNeedsDatabase = mcpToolkitState._tag === 'Enabled'
      && (config.mcp?.resources !== false
        || (config.mcp?.tools !== false
          && Object.values(requestedSiteTools.config).some(tool => tool.mcp.enabled)))
    const webmcpNeedsDatabase = !!config.webmcp
      && (config.webmcp === true || config.webmcp.tools !== false)
      && Object.values(requestedSiteTools.config).some(tool => tool.webmcp.enabled)

    // Parse the database option once. Features opt into storage as needed.
    const databaseRequested = {
      runtimeSync: !!config.runtimeSync,
      cron: !!config.cron,
      mcp: mcpNeedsDatabase,
      webmcp: webmcpNeedsDatabase,
    }
    const databaseResolution = resolveDatabaseConfig({
      database: config.database,
      rootDir: nuxt.options.rootDir,
      preset: String(nuxt.options.nitro.preset || ''),
      // Vercel Postgres sets POSTGRES_URL.
      hasPostgresUrl: !!(process.env.POSTGRES_URL || process.env.DATABASE_URL || (config.database || undefined)?.url),
      requested: databaseRequested,
    })
    if (databaseResolution._tag === 'Invalid')
      throw new Error(`[nuxt-ai-ready] ${databaseResolution.message}`)
    for (const log of databaseResolution.logs)
      logger[log.level](log.message)
    const database = databaseResolution.database
    const databaseEnabled = database._tag === 'Enabled'
    // drizzle-orm is an optional peer, so only an enabled database resolves it.
    // Nuxt's own modulesDir can reach a package manager's hoisted copy that
    // the app never installed, so resolve from the app root only. A copy
    // outside the peer range resolves too, then fails inside the database layer.
    if (databaseEnabled) {
      const drizzle = await tryResolveModule('drizzle-orm', directoryToURL(nuxt.options.rootDir))
      const peerRange = peerDependencies['drizzle-orm']
      const problem = checkDrizzleInstall(drizzle
        ? { _tag: 'Installed', version: (await readPackageMetadata(drizzle)).version }
        : { _tag: 'Missing' }, peerRange)
      if (problem)
        throw new Error(`[nuxt-ai-ready] ${formatDrizzleMessage({ problem, requested: databaseRequested, peerRange })}`)
    }
    if (!databaseEnabled)
      logger.debug('Database disabled. Page storage, runtime indexing and site tools are off.')

    const siteToolsResult = databaseEnabled
      ? requestedSiteTools
      : resolveSiteToolsConfig(config.tools, { database })
    for (const warning of siteToolsResult.warnings)
      logger.warn(warning)
    const siteToolsConfig = siteToolsResult.config
    const hasMcpSiteTools = Object.values(siteToolsConfig).some(tool => tool.mcp.enabled)

    const nitroCompatibility = setupNitroRuntimeCompatibility(nuxt)

    const siteConfig = useSiteConfig()
    const aiTermsResult = resolveAiTermsConfig(config.aiTerms, siteConfig.url
      ? withSiteUrl('/', { withBase: true })
      : undefined)
    if (aiTermsResult._tag === 'Invalid') {
      throw new Error([
        '[nuxt-ai-ready] Invalid AI Terms configuration:',
        ...aiTermsResult.errors.map(error => `- ${error}`),
      ].join('\n'))
    }
    const aiTermsConfig = aiTermsResult._tag === 'Enabled'
      ? aiTermsResult.config
      : undefined
    const aiTermsLink = aiTermsConfig
      ? `<${aiTermsConfig.href}>; rel="ai-terms"`
      : undefined
    const apiCatalogResult = resolveApiCatalogConfig(config.apiCatalog, {
      siteBaseURL: siteConfig.url
        ? withSiteUrl('/', { withBase: true })
        : undefined,
      generatedEntries: [],
    })
    const deferredGeneratedApiCatalog = apiCatalogResult._tag === 'Invalid'
      && apiCatalogResult.errors.every(error => error._tag === 'MissingEntries')
    if (apiCatalogResult._tag === 'Invalid' && !deferredGeneratedApiCatalog) {
      throw new Error([
        '[nuxt-ai-ready] Invalid API Catalog configuration:',
        ...apiCatalogResult.errors.map(error => `- ${formatApiCatalogConfigError(error)}`),
      ].join('\n'))
    }
    let apiCatalogConfig = apiCatalogResult._tag === 'Enabled'
      ? apiCatalogResult.config
      : undefined

    const configuredMcpOptions = typeof nuxt.options.mcp === 'object' && nuxt.options.mcp !== null
      ? nuxt.options.mcp
      : {}
    const configuredMcpTitle = configuredMcpOptions.name
    const mcpServerCardNameResult = mcpServerCardResult._tag === 'Enabled'
      ? resolveMcpServerCardName({
          overrideName: mcpServerCardResult.config.name,
          route: configuredMcpOptions.route || '/mcp',
          siteUrl: siteConfig.url || undefined,
        })
      : undefined
    if (mcpServerCardNameResult?._tag === 'Invalid')
      throw new Error(`[nuxt-ai-ready] ${mcpServerCardNameResult.message}`)
    const mcpServerCardName = mcpServerCardNameResult?._tag === 'Resolved'
      ? mcpServerCardNameResult.name
      : undefined
    if (mcpServerCardName && nuxt.options.mcp !== false) {
      nuxt.options.mcp = configuredMcpOptions
      ;(nuxt.options.mcp as Record<string, unknown>).name = mcpServerCardName
    }
    if (nuxt.options.mcp !== false && config.mcp?.tools !== false && hasMcpSiteTools) {
      nuxt.options.mcp = configuredMcpOptions
      nuxt.options.mcp.instructions ??= 'Use this server when you need information from this site\'s indexed pages. Read the available tool descriptions before choosing a tool.'
    }

    // Detect @nuxtjs/i18n / nuxt-i18n-micro and resolve runtime locale config
    const i18nConfig = await detectI18n({ autoI18n: config.autoI18n })
    if (i18nConfig) {
      logger.info(`i18n detected: ${i18nConfig.locales.length} locales (default: ${i18nConfig.defaultLocale}, strategy: ${i18nConfig.strategy})`)
    }
    const configuredI18nPages = i18nConfig?.pages
    if (i18nConfig && configuredI18nPages) {
      const syncI18nConfig = (target: unknown) => {
        if (target && typeof target === 'object')
          Object.assign(target, { i18n: i18nConfig })
      }
      let syncNitroI18nConfig: (() => void) | undefined
      nuxt.hook('nitro:init', (nitro) => {
        syncNitroI18nConfig = () => syncI18nConfig(nitro.options.runtimeConfig['nuxt-ai-ready'])
        syncNitroI18nConfig()
      })
      const removePageCapture = nuxt.hooks.beforeEach((event) => {
        if (event.name !== 'pages:extend')
          return
        const pages = event.args[event.args.length - 1]
        if (!Array.isArray(pages))
          return
        i18nConfig.pages = materializeI18nPages({ ...i18nConfig, pages: configuredI18nPages }, pages)
        syncI18nConfig(nuxt.options.runtimeConfig['nuxt-ai-ready'])
        syncI18nConfig(nuxt.options.nitro.runtimeConfig?.['nuxt-ai-ready'])
        syncNitroI18nConfig?.()
        removePageCapture()
      })
    }
    const ftsTokenizer = i18nConfig && hasCjkLocale(i18nConfig)
      ? 'trigram'
      : 'unicode61 remove_diacritics 2'

    // Set up alias
    nuxt.options.alias['#ai-ready'] = resolve('./runtime')
    addServerImports([
      'countPages',
      'indexPage',
      'indexPageByRoute',
      'queryPages',
      'searchPages',
      'streamPages',
    ].map(name => ({
      name,
      from: resolve('./runtime'),
    })))

    let mcpAvailable = mcpToolkitState._tag === 'Enabled'

    // Register definition paths before later wrapper modules install Toolkit.
    // Toolkit resolves this hook from its own modules:done handler.
    nuxt.hook('mcp:definitions:paths' as any, (paths: Record<string, string[]>) => {
      const mcpRuntimeDir = resolve('./runtime/server/mcp')
      const mcpConfig = config.mcp || {}
      if (mcpConfig.tools !== false && hasMcpSiteTools)
        (paths.tools ||= []).push(`${mcpRuntimeDir}/tools`)
      if (mcpConfig.resources !== false && databaseEnabled)
        (paths.resources ||= []).push(`${mcpRuntimeDir}/resources`)
    })

    // Detect a content module — if present, the markdown middleware will
    // prefer raw markdown source from content collections over HTML→mdream
    // conversion, eliminating round-trip lossiness for content-backed routes
    // and the SSR render each conversion needs.
    const contentSource = await resolveContentSource(config.contentSource !== false)

    const preparing = (nuxt.options as typeof nuxt.options & { _prepare?: boolean })._prepare === true

    // Robots copies its options when it installs, and `@nuxtjs/seo` installs
    // it before this module, so writing `nuxt.options.robots` here is lost.
    // Its `robots:config` hook passes the resolved groups, including any
    // merged robots.txt file, whatever the install order.
    const contentSignalPolicy = resolveContentSignalPolicy(config.contentSignal)
    if (contentSignalPolicy._tag !== 'Disabled') {
      const emittedRobotsWarnings = new Set<string>()
      nuxt.hook('robots:config' as any, (robotsConfig: {
        groups: Parameters<typeof applyContentSignalPolicy>[0]
        blockAiBots?: boolean | 'training'
        robotsTxt?: boolean
      }) => {
        applyContentSignalPolicy(robotsConfig.groups, contentSignalPolicy)
        if (preparing || robotsConfig.robotsTxt === false)
          return
        const resolvedSiteConfig = useSiteConfig()
        const siteIndexable = resolvedSiteConfig.indexable !== undefined
          ? String(resolvedSiteConfig.indexable) === 'true'
          : nuxt.options.dev || resolvedSiteConfig.env === 'production'
        if (!siteIndexable)
          return
        const blocked = findBlockedAiCrawlers(robotsConfig.groups, contentSignalPolicy)
        if (!blocked.length)
          return
        const warning = formatBlockedAiCrawlersWarning(blocked, contentSignalPolicy, {
          blockAiBots: robotsConfig.blockAiBots,
          groups: robotsConfig.groups,
        })
        if (!emittedRobotsWarnings.has(warning)) {
          emittedRobotsWarnings.add(warning)
          logger.warn(warning)
        }
      })
    }

    // Register type templates for Nitro hooks and virtual modules
    registerTypeTemplates({ nuxt, config, nitroCompatibility })

    // Build default llms.txt config with API endpoints
    const defaultLlmsTxtSections: LlmsTxtConfig['sections'] = []
    const llmsFullRoute = withSiteUrl('llms-full.txt', { withBase: true })
    defaultLlmsTxtSections.push({
      title: 'LLM Resources',
      links: config.llmsFullTxt === false
        ? []
        : [
            {
              title: 'Full Content',
              href: llmsFullRoute,
              description: 'Complete page content in markdown format.',
            },
          ],
    })

    if (agentSkillsResult._tag === 'Enabled' && agentSkillsConfig !== false && agentSkillsConfig.llmsTxt !== false) {
      const indexUrl = withSiteUrl(AGENT_SKILLS_INDEX_ROUTE.slice(1), { withBase: true })
      defaultLlmsTxtSections.push({
        title: 'Agent Skills',
        description: `Skills an agent can install from this site. The index at ${indexUrl} carries a sha256 digest for each one.`,
        links: [
          { title: 'Agent Skills index', href: indexUrl, description: 'Every published skill and its sha256 digest.' },
          ...agentSkillsResult.links.map(link => ({
            title: link.name,
            href: link.source === 'local'
              ? withSiteUrl(link.href.slice(1), { withBase: true })
              : resolveExternalSkillUrl(link.href, indexUrl),
            description: link.description,
          })),
        ],
      })
    }

    const directiveConfig = config.llmsTxt === false
      ? undefined
      : config.llmsTxt?.directive
    const llmsTxtDirective = {
      markdown: directiveConfig?.markdown !== false,
      html: directiveConfig?.html === true,
    }
    // Merge default sections with user config
    const parsedLlmsTxt = parseLlmsTxtConfig(config.llmsTxt || {})
    if (parsedLlmsTxt._tag === 'Invalid')
      throw new Error(`[nuxt-ai-ready] ${parsedLlmsTxt.message}`)
    const publicLlmsTxt = await Promise.all(getLayerDirectories(nuxt).map(layer =>
      access(join(layer.public, 'llms.txt')).then(() => true).catch((error: NodeJS.ErrnoException) => {
        if (error.code === 'ENOENT')
          return false
        throw error
      }),
    ))
    const generateLlmsTxt = config.llmsTxt !== false && !publicLlmsTxt.some(Boolean)
    const mergedLlmsTxt: LlmsTxtConfig = config.llmsTxt
      ? {
          ...parsedLlmsTxt.config,
          markdownLinks: config.llmsTxt.markdownLinks ?? true,
          directive: llmsTxtDirective,
          sections: [
            ...defaultLlmsTxtSections,
            ...(config.llmsTxt.sections || []),
          ],
          notes: config.llmsTxt.notes,
        }
      : { markdownLinks: true, directive: llmsTxtDirective, sections: defaultLlmsTxtSections }

    // Allow other modules to extend llms.txt content via hook
    const llmsTxtPayload = {
      sections: mergedLlmsTxt.sections || [],
      notes: typeof mergedLlmsTxt.notes === 'string'
        ? [mergedLlmsTxt.notes]
        : (mergedLlmsTxt.notes || []),
    }
    await nuxt.callHook('ai-ready:llms-txt' as any, llmsTxtPayload)
    mergedLlmsTxt.sections = llmsTxtPayload.sections
    mergedLlmsTxt.notes = llmsTxtPayload.notes.length > 0
      ? llmsTxtPayload.notes
      : undefined
    const parsedHookLlmsTxt = parseLlmsTxtConfig(mergedLlmsTxt)
    if (parsedHookLlmsTxt._tag === 'Invalid')
      throw new Error(`[nuxt-ai-ready] ${parsedHookLlmsTxt.message}`)

    const prerenderCacheDir = join(nuxt.options.rootDir, 'node_modules/.cache/nuxt-seo/ai-ready/routes')
    // Build-time database path (separate from runtime DB which may be D1/LibSQL)
    const buildDbPath = join(nuxt.options.buildDir, '.data/ai-ready/build.db')

    // Resolve runtimeSync before registering runtime endpoints and its CLI token.
    const runtimeSyncConfig = typeof config.runtimeSync === 'object'
      ? config.runtimeSync
      : {}
    const runtimeSyncEnabled = !!config.runtimeSync || !!config.cron

    // WebMCP exposes tools to in-browser agents via document.modelContext
    const webmcpResult = resolveWebMcpConfig(config.webmcp, siteToolsConfig)
    const webmcpConfig = webmcpResult._tag === 'Enabled'
      ? webmcpResult.config
      : null

    // @ts-expect-error untyped
    const isStatic = nuxt.options.nitro.static || nuxt.options._generate || false
    const zeroRuntimeMarkdown = config.zeroRuntimeMarkdown === true && !nuxt.options.dev
    const hasPrerenderedRoutes = !!(nuxt.options.nitro.prerender?.routes?.length || nuxt.options.nitro.prerender?.crawlLinks)
    const prerenderEnabled = !preparing && !!(isStatic || hasPrerenderedRoutes)
    // Inline route rules and other modules can add prerender routes after setup.
    const prerenderMarkdown = prerenderEnabled || (zeroRuntimeMarkdown && !preparing)

    const isSPA = nuxt.options.ssr === false

    let apiCatalogRegistered = false
    const registerApiCatalog = (catalog: ResolvedApiCatalogConfig) => {
      if (apiCatalogRegistered)
        return
      apiCatalogRegistered = true
      const resources = mergedLlmsTxt.sections?.find(section => section.title === 'LLM Resources')
      resources?.links?.push({ title: 'API catalog', href: catalog.href, description: 'The public API and service descriptions.' })

      addServerHandler({
        route: API_CATALOG_PATH,
        handler: resolve('./runtime/server/routes/api-catalog'),
        lazy: true,
      })
      const apiCatalogLink = `<${catalog.href}>; rel="api-catalog"`
      extendRouteRules('/**', {
        headers: {
          Link: [apiCatalogLink, aiTermsLink].filter(Boolean).join(', '),
        },
      })
      extendRouteRules(API_CATALOG_PATH, {
        headers: {
          'Content-Type': catalog.mediaType,
          'Link': [apiCatalogLink, aiTermsLink].filter(Boolean).join(', '),
        },
      })
      if (prerenderEnabled) {
        nuxt.options.nitro.prerender ||= {}
        nuxt.options.nitro.prerender.routes ||= []
        if (!nuxt.options.nitro.prerender.routes.includes(API_CATALOG_PATH))
          nuxt.options.nitro.prerender.routes.push(API_CATALOG_PATH)
      }
    }

    let seoProModules: any[] | undefined
    const updateSeoProFeatures = (modules: any[]) => {
      const mod = modules.find((m: any) => m.name === 'nuxt-ai-ready')
      if (mod) {
        mod.features = {
          mcp: mcpAvailable,
          webmcp: !!webmcpConfig,
          agentSkills: agentSkillsResult._tag === 'Enabled',
          runtimeSync: runtimeSyncEnabled,
          cron: !!config.cron,
          apiCatalog: !!apiCatalogConfig,
          aiTerms: !!aiTermsConfig,
          database: databaseEnabled ? database.type : false,
        }
      }
    }
    nuxt.hooks.hook('nuxt-seo-pro:modules' as any, (modules: any[]) => {
      seoProModules = modules
      updateSeoProFeatures(modules)
    })

    // Resolve Toolkit after every module dependency has installed. The
    // mutable state feeds llms.txt, devtools, Nuxt SEO Pro, and Server Cards.
    nuxt.hook('modules:done', async () => {
      const finalMcpToolkitState = resolveMcpToolkitState({
        installed: hasNuxtModule('@nuxtjs/mcp-toolkit')
          || hasConfiguredNuxtModule(nuxt.options.modules, '@nuxtjs/mcp-toolkit'),
        options: nuxt.options.mcp,
        static: nuxt.options.nitro.static === true,
        generating: (nuxt.options as typeof nuxt.options & { _generate?: boolean })._generate === true,
      })
      mcpAvailable = finalMcpToolkitState._tag === 'Enabled'
      if (finalMcpToolkitState._tag !== 'Enabled') {
        if (deferredGeneratedApiCatalog) {
          throw new Error([
            '[nuxt-ai-ready] Invalid API Catalog configuration:',
            ...apiCatalogResult._tag === 'Invalid'
              ? apiCatalogResult.errors.map(error => `- ${formatApiCatalogConfigError(error)}`)
              : [],
          ].join('\n'))
        }
        if (seoProModules)
          updateSeoProFeatures(seoProModules)
        return
      }

      // The endpoint answers GET with 405 or 406, so llms.txt link checkers
      // count it as broken. The card is a readable document that names it.
      if (mcpServerCardResult._tag === 'Enabled') {
        const endpoint = withSiteUrl(finalMcpToolkitState.route, { withBase: true })
        const mcpLink = {
          title: 'MCP server card',
          href: withSiteUrl(MCP_SERVER_CARD_WELL_KNOWN_PATHS[0].slice(1), { withBase: true }),
          description: config.mcp?.tools !== false && hasMcpSiteTools
            ? `Connect an MCP client to ${endpoint} when you need information from this site's indexed pages.`
            : `Connect an MCP client to ${endpoint} to use this site's Model Context Protocol server.`,
        }
        const firstSection = mergedLlmsTxt.sections?.[0]
        if (firstSection) {
          firstSection.links ||= []
          if (!firstSection.links.some(link => link.title === mcpLink.title))
            firstSection.links.push(mcpLink)
        }
        else {
          mergedLlmsTxt.sections = [
            {
              title: 'LLM Tools',
              links: [mcpLink],
            },
          ]
        }
      }

      const mcpServerCardRoute = resolveMcpServerCardRoute(finalMcpToolkitState.route)

      if (siteConfig.url && config.apiCatalog !== false) {
        const generatedApiCatalog = resolveApiCatalogConfig(config.apiCatalog, {
          siteBaseURL: withSiteUrl('/', { withBase: true }),
          generatedEntries: [
            {
              anchor: finalMcpToolkitState.route,
              item: {
                href: finalMcpToolkitState.route,
                type: 'application/json',
              },
              ...(mcpServerCardResult._tag === 'Enabled' && {
                serviceDesc: {
                  href: mcpServerCardRoute,
                  type: MCP_SERVER_CARD_MEDIA_TYPE,
                },
              }),
            },
          ],
        })
        if (generatedApiCatalog._tag === 'Invalid') {
          throw new Error([
            '[nuxt-ai-ready] Invalid generated API Catalog configuration:',
            ...generatedApiCatalog.errors.map(error => `- ${formatApiCatalogConfigError(error)}`),
          ].join('\n'))
        }
        if (generatedApiCatalog._tag === 'Enabled') {
          apiCatalogConfig = generatedApiCatalog.config
          const runtimeConfig = nuxt.options.runtimeConfig['nuxt-ai-ready'] as unknown as ModulePublicRuntimeConfig
          runtimeConfig.apiCatalog = apiCatalogConfig
          registerApiCatalog(apiCatalogConfig)
        }
      }

      if (deferredGeneratedApiCatalog && !apiCatalogConfig) {
        throw new Error([
          '[nuxt-ai-ready] Invalid API Catalog configuration:',
          '- Configure a site URL for automatic MCP discovery, or provide at least one API Catalog entry.',
        ].join('\n'))
      }

      if (seoProModules)
        updateSeoProFeatures(seoProModules)

      if (mcpServerCardResult._tag === 'Disabled')
        return

      const toolkitConfig = typeof nuxt.options.mcp === 'object' && nuxt.options.mcp !== null
        ? nuxt.options.mcp
        : {}
      const finalMcpServerCardNameResult = mcpServerCardName
        ? { _tag: 'Resolved' as const, name: mcpServerCardName }
        : resolveMcpServerCardName({
            overrideName: mcpServerCardResult.config.name,
            route: finalMcpToolkitState.route,
            siteUrl: siteConfig.url || undefined,
          })
      if (finalMcpServerCardNameResult._tag === 'Invalid')
        throw new Error(`[nuxt-ai-ready] ${finalMcpServerCardNameResult.message}`)

      const protocolVersionsResult = await resolveInstalledMcpProtocolVersions({
        rootDir: nuxt.options.rootDir,
        modulesDir: nuxt.options.modulesDir,
      })
      if (protocolVersionsResult._tag === 'Invalid')
        throw new Error(`[nuxt-ai-ready] ${protocolVersionsResult.message}`)

      const card = resolveMcpServerCard({
        protocolVersions: protocolVersionsResult.protocolVersions,
        endpoint: siteConfig.url
          ? withSiteUrl(finalMcpToolkitState.route, { withBase: true })
          : finalMcpToolkitState.route,
        name: finalMcpServerCardNameResult.name,
        toolkitTitle: configuredMcpTitle,
        siteName: siteConfig.name || undefined,
        siteDescription: siteConfig.description || undefined,
        toolkit: {
          ...toolkitConfig,
        },
        overrides: mcpServerCardResult.config,
      })

      const runtimeConfig = nuxt.options.runtimeConfig['nuxt-ai-ready'] as unknown as {
        aiCatalog?: NonNullable<ModulePublicRuntimeConfig['aiCatalog']>
        mcpServerCard?: {
          card: ReturnType<typeof resolveMcpServerCard>
          cacheMaxAge: number
          etag: string
        }
      }
      const etag = createMcpServerCardEtag(card)
      runtimeConfig.mcpServerCard = {
        card,
        cacheMaxAge: mcpServerCardResult.config.cacheMaxAge,
        etag,
      }

      const handler = resolve('./runtime/server/routes/mcp-server-card')
      for (const route of [mcpServerCardRoute, ...MCP_SERVER_CARD_WELL_KNOWN_PATHS]) {
        addServerHandler({
          route,
          method: 'get',
          handler,
          lazy: true,
        })
        addServerHandler({
          route,
          method: 'head',
          handler,
          lazy: true,
        })
        addServerHandler({
          route,
          method: 'options',
          handler,
          lazy: true,
        })
        extendRouteRules(route, {
          sitemap: false,
          headers: {
            'Access-Control-Allow-Headers': 'Content-Type, If-None-Match',
            'Access-Control-Allow-Methods': 'GET, HEAD',
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Expose-Headers': 'ETag',
            'Cache-Control': `public, max-age=${mcpServerCardResult.config.cacheMaxAge}`,
            'Content-Type': MCP_SERVER_CARD_MEDIA_TYPE,
            'ETag': etag,
          },
        })
      }

      if (siteConfig.url) {
        const document = resolveAiCatalog({
          siteUrl: siteConfig.url,
          serverCardName: card.name,
          serverCardTitle: card.title,
          serverCardDescription: card.description,
          serverCardUrl: withSiteUrl(mcpServerCardRoute, { withBase: true }),
        })
        const aiCatalogEtag = createAiCatalogEtag(document)
        const aiCatalogCacheMaxAge = mcpServerCardResult.config.cacheMaxAge
        runtimeConfig.aiCatalog = {
          cacheMaxAge: aiCatalogCacheMaxAge,
          document,
          etag: aiCatalogEtag,
        }

        const aiCatalogHandler = resolve('./runtime/server/routes/ai-catalog')
        for (const route of [ARD_PATH, AI_CATALOG_PATH]) {
          addServerHandler({
            route,
            method: 'get',
            handler: aiCatalogHandler,
            lazy: true,
          })
          addServerHandler({
            route,
            method: 'head',
            handler: aiCatalogHandler,
            lazy: true,
          })
          addServerHandler({
            route,
            method: 'options',
            handler: aiCatalogHandler,
            lazy: true,
          })
          extendRouteRules(route, {
            sitemap: false,
            headers: {
              'Access-Control-Allow-Headers': 'Content-Type, If-None-Match',
              'Access-Control-Allow-Methods': 'GET, HEAD',
              'Access-Control-Allow-Origin': '*',
              'Access-Control-Expose-Headers': 'ETag',
              'Cache-Control': `public, max-age=${aiCatalogCacheMaxAge}`,
              'Content-Type': AI_CATALOG_MEDIA_TYPE,
              'ETag': aiCatalogEtag,
            },
          })
        }
      }
    })

    // Detect if sitemap is prerendered (zeroRuntime mode, route rules, or nuxi generate)
    const sitemapConfig = nuxt.options.sitemap as { zeroRuntime?: boolean } | undefined
    const sitemapRouteRule = nuxt.options.nitro?.routeRules?.['/sitemap.xml'] as { prerender?: boolean } | undefined
    const sitemapPrerendered = !!(
      sitemapConfig?.zeroRuntime
      || sitemapRouteRule?.prerender
      || process.argv.includes('generate')
      || process.env.NUXT_GENERATE === 'true'
    )

    // Production may supply either secret at runtime. Never cache the root.
    const secretPath = join(nuxt.options.rootDir, 'node_modules/.cache/nuxt/ai-ready/secret')
    const appSecret = process.env.NITRO_APP_SECRET ?? process.env.NUXT_APP_SECRET ?? nuxt.options.runtimeConfig.appSecret
    const legacySecret = process.env.NUXT_NUXT_AI_READY_RUNTIME_SYNC_SECRET
      ?? process.env.NUXT_AI_READY_RUNTIME_SYNC_SECRET
      ?? config.runtimeSyncSecret
    if (legacySecret)
      logger.warn(LEGACY_RUNTIME_SYNC_SECRET_WARNING)
    const syncSecret = typeof appSecret === 'string' && appSecret.length >= 32
      ? await deriveRuntimeSyncSecret(appSecret)
      : appSecret === undefined || appSecret === ''
        ? legacySecret
        : undefined
    if (runtimeSyncEnabled && syncSecret) {
      await mkdir(dirname(secretPath), { recursive: true })
      // Existing open file handles must not see the new token.
      const temporaryDir = await mkdtemp(join(dirname(secretPath), 'secret-'))
      try {
        const temporaryPath = join(temporaryDir, 'token')
        await writeFile(temporaryPath, syncSecret, { mode: 0o600 })
        await rename(temporaryPath, secretPath)
      }
      finally {
        await rm(temporaryDir, { recursive: true, force: true })
      }
    }
    else {
      await rm(secretPath, { force: true })
    }

    let cloudflareFallbackPaths: string[] = []
    let prerenderedMarkdownHeaders: [path: string, headers: Record<string, string>][] = []
    let prerenderedMarkdownPaths: string[] = []

    // Virtual modules for page data
    nuxt.hooks.hook('nitro:config', async (nitroConfig) => {
      if (getNitroVersion(nuxt) === 3) {
        // Nitro 3 matches a string entry anywhere in a module path. Nuxt adds
        // the bare name of a module installed by name, which also matched
        // every dependency of a project or monorepo directory called
        // `nuxt-ai-ready`. mdream's native loader was then bundled away from
        // its binding, and prerendering failed. The runtime directory matches
        // only this module's runtime files.
        const nativeConfig = nitroConfig as unknown as { noExternals?: boolean | (string | RegExp)[] }
        if (nativeConfig.noExternals !== true) {
          nativeConfig.noExternals = [
            ...(nativeConfig.noExternals || []).filter(entry => entry !== MODULE_PACKAGE_NAME),
            resolve('./runtime'),
          ]
        }
      }
      else {
        const externals = nitroConfig.externals ||= {}
        externals.inline ||= []
        externals.inline.push(resolve('./runtime'))
      }
      // Enable async context to access the active request in nested functions (MCP handlers, etc.)
      // This enables access to H3Event and Cloudflare bindings from any async context
      nitroConfig.experimental = nitroConfig.experimental || {}
      nitroConfig.experimental.asyncContext = true

      // mdream uses NAPI-RS native binaries on Node.js, WASM on edge runtimes.
      // For Node.js presets, externalize mdream so createRequire can find the native .node binary.
      // For edge presets (Cloudflare, Vercel Edge, Deno), export conditions auto-resolve to WASM.
      const preset = String(nitroConfig.preset || '')
      const isEdgePreset = [
        'cloudflare',
        'vercel-edge',
        'netlify-edge',
        'deno',
      ].some(p => preset.startsWith(p))
      if (isEdgePreset)
        nitroConfig.experimental.wasm = true
      if (nitroCompatibility._tag === 'nitro-v3') {
        const nitro3Config = nitroConfig as unknown as {
          noExternals?: boolean | Array<string | RegExp>
          traceDeps?: Array<string | RegExp>
        }
        if (nitro3Config.noExternals !== true) {
          nitro3Config.noExternals = [
            ...nitro3Config.noExternals || [],
            RE_SITEMAPD_PACKAGE,
          ]
        }
        if (!isEdgePreset) {
          nitro3Config.traceDeps ||= []
          nitro3Config.traceDeps.push('mdream*')
          // Nitro resolves native packages to absolute paths for prerendering.
          // A bundler external would bypass that resolution and break pnpm consumers.
        }
      }
      else {
        // Keep the sitemap parser in the server bundle. Nitro can otherwise
        // externalize it without copying the package into fixture/deploy output.
        const externals = nitroConfig.externals ||= {}
        externals.inline ||= []
        externals.inline.push('sitemapd')
      }
      if (!isEdgePreset && nitroCompatibility._tag === 'nitro-v2') {
        const externals = nitroConfig.externals ||= {}
        externals.external ||= []
        ;(externals.external as string[]).push('mdream')
        // The sqlite provider imports the node:sqlite builtin. The bundler's
        // builtin list predates it, so rollup must be told directly that the
        // import is external. `externals.external` cannot do this: it only
        // re-routes resolvable packages.
        const rollupExternal = (nitroConfig.rollupConfig ||= {}).external ||= []
        if (Array.isArray(rollupExternal))
          rollupExternal.push('node:sqlite')
      }

      // Register scheduled task if cron is enabled (runs every 5 minutes)
      // Disabled in dev mode - context isn't fully available
      if (config.cron && !nuxt.options.dev) {
        const preset = String(nitroConfig.preset || '')
        const isVercel = preset === 'vercel' || preset === 'vercel-edge'
        const isCloudflarePages = preset === 'cloudflare-pages' || preset === 'cloudflare_pages'

        if (isCloudflarePages) {
          // Cloudflare Pages doesn't support scheduled tasks/triggers
          // Users should use external cron to call GET /__ai-ready/cron
          logger.warn('Cloudflare Pages does not support cron. Use external cron to call /__ai-ready/cron instead.')
        }
        else if (isVercel) {
          // Vercel uses HTTP-based crons - configure vercel.json to hit our endpoint
          // Auth uses Authorization: Bearer header (set CRON_SECRET env var on Vercel)
          nitroConfig.vercel = nitroConfig.vercel || {}
          nitroConfig.vercel.config = nitroConfig.vercel.config || {}
          nitroConfig.vercel.config.crons = nitroConfig.vercel.config.crons || []
          nitroConfig.vercel.config.crons.push({
            schedule: AI_READY_CRON_SCHEDULE,
            path: '/__ai-ready/cron',
          })
        }
        else {
          // Native Nitro scheduled tasks (Cloudflare Workers, etc.)
          nitroConfig.experimental.tasks = true

          nitroConfig.tasks = nitroConfig.tasks || {}
          nitroConfig.tasks['ai-ready:cron'] = {
            handler: resolve('./runtime/server/tasks/ai-ready-cron'),
          }

          nitroConfig.scheduledTasks = nitroConfig.scheduledTasks || {}
          nitroConfig.scheduledTasks[AI_READY_CRON_SCHEDULE] = nitroConfig.scheduledTasks[AI_READY_CRON_SCHEDULE] || []
          ; (nitroConfig.scheduledTasks[AI_READY_CRON_SCHEDULE] as string[]).push('ai-ready:cron')

          // Auto-configure Cloudflare wrangler cron triggers (Workers only)
          const isCloudflareWorkers = preset.startsWith('cloudflare')
          if (isCloudflareWorkers) {
            nitroConfig.cloudflare = nitroConfig.cloudflare || {}
            nitroConfig.cloudflare.deployConfig = true
            nitroConfig.cloudflare.wrangler = nitroConfig.cloudflare.wrangler || {}
            nitroConfig.cloudflare.wrangler.triggers = nitroConfig.cloudflare.wrangler.triggers || {}
            nitroConfig.cloudflare.wrangler.triggers.crons = nitroConfig.cloudflare.wrangler.triggers.crons || []
            if (!nitroConfig.cloudflare.wrangler.triggers.crons.includes(AI_READY_CRON_SCHEDULE)) {
              nitroConfig.cloudflare.wrangler.triggers.crons.push(AI_READY_CRON_SCHEDULE)
            }
          }
        }
      }

      nitroConfig.virtual = nitroConfig.virtual || {}
      if (nitroCompatibility._tag === 'nitro-v3') {
        const cacheRule = '#nitro/runtime/route-rule-handlers'
        const projectUrl = directoryToURL(nuxt.options.rootDir)
        const nuxtEntry = await tryResolveModule('nuxt', projectUrl)
        const configuredBuilder = nuxt.options.server.builder
        const defaultBuilder = getNuxtVersion(nuxt).startsWith('4.')
          ? '@nuxt/nitro-v3-server'
          : '@nuxt/nitro-server'
        const builder = typeof configuredBuilder === 'string' && configuredBuilder !== '@nuxt/nitro-server'
          ? configuredBuilder
          : defaultBuilder
        const builderEntry = await tryResolveModule(builder, nuxtEntry
          ? [
              pathToFileURL(nuxtEntry),
              projectUrl,
            ]
          : projectUrl)
        const nitroPackage = await tryResolveModule('nitro/package.json', builderEntry
          ? pathToFileURL(builderEntry)
          : projectUrl)
        const cacheModule = nitroPackage && await tryResolveModule(cacheRule, pathToFileURL(nitroPackage))
        const rulesModule = nitroPackage && await tryResolveModule('h3/rules', pathToFileURL(nitroPackage))
        if (cacheModule && rulesModule && !nitroConfig.alias?.[cacheRule]) {
          // Nitro's route compiler treats a global Markdown cache rule as an ambiguous overlap.
          nitroConfig.virtual['#ai-ready-virtual/nitro-cache-rule.mjs'] = [
            `export { cache } from ${JSON.stringify(cacheModule)}`,
            `export { createRouteRulesMatcher } from ${JSON.stringify(rulesModule)}`,
          ].join('\n')
          nitroConfig.alias ||= {}
          nitroConfig.alias[cacheRule] = resolve('./runtime/server/utils/nitro3-cache-rule')
        }
        else {
          const routeRules = nitroConfig.routeRules ||= {}
          routeRules['/**.md'] = defu(routeRules['/**.md'], { cache: false as const })
        }
      }
      nitroConfig.virtual['#ai-ready-virtual/i18n-runtime.mjs'] = () => {
        const runtimeConfig = nitroConfig.runtimeConfig?.['nuxt-ai-ready'] as ModulePublicRuntimeConfig | undefined
        return runtimeConfig?.i18n
          ? `export { computeLocaleAlternates, localePath, resolveI18nDomain, resolveLocaleAlternates, resolveLocaleFromRoute } from ${JSON.stringify(nuxtSeoSharedI18nRuntimePath)}`
          : `
const unavailable = () => {
  throw new Error('[nuxt-ai-ready] i18n runtime called without i18n configuration.')
}
export { unavailable as computeLocaleAlternates, unavailable as localePath, unavailable as resolveI18nDomain, unavailable as resolveLocaleAlternates, unavailable as resolveLocaleFromRoute }
`
      }
      nitroConfig.virtual['#ai-ready-virtual/site-tools.mjs'] = `export default ${JSON.stringify(siteToolsConfig)}`
      // Skill files are user text served byte for byte against their index
      // digest, so the bundler must not see them as code.
      nitroConfig.virtual['#ai-ready-virtual/agent-skills.mjs'] = agentSkillsResult._tag === 'Enabled'
        ? opaqueJsonModule({ agentSkillsIndex: agentSkillsResult.index, localAgentSkillArtifacts: agentSkillsResult.localArtifacts })
        : 'export const agentSkillsIndex = null\nexport const localAgentSkillArtifacts = {}'
      const markdownLinkAvailabilityPath = join(dirname(buildDbPath), MARKDOWN_LINK_AVAILABILITY_FILE)

      nitroConfig.virtual['#ai-ready-virtual/read-page-data.mjs'] = createBuildPageDataVirtual({
        buildDbPath,
        markdownLinkAvailabilityPath,
        dev: nuxt.options.dev,
      })
      // Runtime module exports empty arrays (pages read from database at runtime)
      nitroConfig.virtual['#ai-ready-virtual/page-data.mjs'] = `export const pages = []\nexport const errorRoutes = []`
      // Read the final paths after prerendering, when Nitro bundles the Worker.
      nitroConfig.virtual['#ai-ready-virtual/cloudflare-fallback-paths.mjs'] = () =>
        `export default new Set(${JSON.stringify(cloudflareFallbackPaths)})`
      nitroConfig.virtual['#ai-ready-virtual/prerendered-markdown-headers.mjs'] = () =>
        `export default new Map(${JSON.stringify(prerenderedMarkdownHeaders)})`
      nitroConfig.virtual['#ai-ready-virtual/prerendered-markdown-paths.mjs'] = () => zeroRuntimeMarkdown
        ? `export default new Set(${JSON.stringify(prerenderedMarkdownPaths.map(decodePath))})`
        : 'export default null'
      nitroConfig.virtual['#ai-ready-virtual/render-markdown.mjs'] = zeroRuntimeMarkdown
        ? 'export const renderMarkdown = undefined'
        : `export { renderMarkdown } from '#ai-ready/server/middleware/render-markdown'`

      // Logger with debug level configured from module options
      nitroConfig.virtual['#ai-ready-virtual/logger.mjs'] = `
import { createModuleLogger } from ${JSON.stringify(nuxtSeoSharedUtilsPath)}
export const logger = createModuleLogger('nuxt-ai-ready', ${!!config.debug})
`

      // Database provider - tree-shakeable by aliasing to configured provider at build time.
      // A disabled database gets a stub so the driver never enters the bundle.
      const providerMap: Record<string, string> = {
        sqlite: '#ai-ready/server/db/drizzle/providers/node-sqlite',
        bun: '#ai-ready/server/db/drizzle/providers/bun',
        d1: '#ai-ready/server/db/drizzle/providers/d1',
        libsql: '#ai-ready/server/db/drizzle/providers/libsql',
        neon: '#ai-ready/server/db/drizzle/providers/neon',
        postgres: '#ai-ready/server/db/drizzle/providers/postgres',
      }
      nitroConfig.virtual['#ai-ready-virtual/db-provider.mjs'] = database._tag === 'Enabled'
        ? `export { createClient } from '${providerMap[database.type] || providerMap.sqlite}'`
        : `export function createClient() {
  throw new Error('[nuxt-ai-ready] The database is disabled. Set \`aiReady.database\` to store pages at runtime.')
}`

      const databaseRuntime = '#ai-ready-virtual/database-runtime.mjs'
      if (database._tag === 'Disabled') {
        // The public database barrel also reaches the ORM queries and schema.
        // Prerender reads use the separate raw-query facade, so replacing these
        // entry points removes the runtime ORM without losing build-time pages.
        const databaseExports = [
          'useDrizzle',
          'useRawDb',
          'completeCronRun',
          'countPages',
          'deleteInfoValue',
          'getAllPages',
          'getContentHashes',
          'getInfoValue',
          'getNextSitemapToCrawl',
          'getPageByRoute',
          'getPageLastmods',
          'getPendingPages',
          'getRecentCronRuns',
          'getSitemapStatus',
          'initSchema',
          'markPageIndexed',
          'markRoutesPending',
          'markSitemapCrawled',
          'markSitemapCrawlPartial',
          'markSitemapError',
          'markSitemapSeeded',
          'resetSitemapErrors',
          'searchPages',
          'seedRoutes',
          'setInfoValue',
          'startCronRun',
          'syncSitemaps',
          'upsertPage',
        ]
        nitroConfig.virtual[databaseRuntime] = `
async function unavailable() {
  throw new Error('[nuxt-ai-ready] The database is disabled. Set \`aiReady.database\` to store pages at runtime.')
}
export { ${databaseExports.map(name => `unavailable as ${name}`).join(', ')} }
export async function closeDrizzle() {}
export async function finishDrizzleResponse() {}
export function trackDrizzleWork(event, work) { return work }
`
      }
      else {
        nitroConfig.virtual[databaseRuntime] = `export * from '#ai-ready/server/db/drizzle'`
      }

      // Database schema - tree-shakeable by aliasing to sqlite or postgres at build time
      const schemaPath = database._tag === 'Enabled' && (database.type === 'neon' || database.type === 'postgres')
        ? '#ai-ready/server/db/schema/postgres'
        : '#ai-ready/server/db/schema/sqlite'
      nitroConfig.virtual['#ai-ready-virtual/db-schema.mjs'] = database._tag === 'Enabled'
        ? `export * from '${schemaPath}'`
        : 'export {}'

      // Devtools metadata (build-time config not available in runtime config)
      nitroConfig.virtual['#ai-ready-virtual/devtools-meta.mjs'] = `export const devtoolsMeta = ${JSON.stringify({
        contentSignal: config.contentSignal ?? { search: true, aiInput: true },
        mcp: { enabled: mcpAvailable, tools: mcpAvailable && (config.mcp?.tools !== false) && hasMcpSiteTools, resources: mcpAvailable && (config.mcp?.resources !== false) },
        cron: !!config.cron,
      })}`

      // Content lookup: bridges to the installed content module's server API
      // so a page's Markdown comes from the collection rather than from a
      // second SSR render. See src/content-source.ts.
      nitroConfig.virtual['#ai-ready-virtual/content-lookup.mjs'] = contentLookupModule(contentSource)
      nitroConfig.virtual['#ai-ready-virtual/sitemap-config.mjs'] = () =>
        nitroConfig.virtual?.['#sitemap-virtual/static-config.mjs']
          ? `export { default } from '#sitemap-virtual/static-config.mjs'`
          : 'export default {}'
    })

    nuxt.options.runtimeConfig['nuxt-ai-ready'] = {
      version: version || '0.0.0',
      debug: config.debug || false,
      debugCron: config.debugCron || false,
      contentNegotiation: config.contentNegotiation === undefined
        ? 'auto'
        : config.contentNegotiation
          ? 'enabled'
          : 'disabled',
      botNegotiation: config.botNegotiation === true,
      caseSensitiveRouteRules: nuxt.options.router.options.sensitive === true,
      zeroRuntimeMarkdown,
      mdreamOptions: config.mdreamOptions || {},
      sitemapMd: config.sitemapMd !== false,
      describedby: config.describedby !== false,
      markdownCacheHeaders: defu(config.markdownCacheHeaders, {
        maxAge: 3600,
        swr: true,
      }) as Required<NonNullable<ModuleOptions['markdownCacheHeaders']>>,
      llmsTxt: mergedLlmsTxt,
      llmsFullTxt: config.llmsFullTxt !== false,
      llmsTxtCacheSeconds: config.llmsTxtCacheSeconds ?? 600,
      prerenderCacheDir,
      database,
      runtimeSync: {
        enabled: runtimeSyncEnabled,
        ttl: runtimeSyncConfig.ttl ?? 3600,
        batchSize: runtimeSyncConfig.batchSize ?? 50,
        pruneTtl: runtimeSyncConfig.pruneTtl ?? 0,
      },
      runtimeSyncSecret: legacySecret || '',
      sitemapPrerendered,
      i18n: i18nConfig,
      ftsTokenizer,
      apiCatalog: apiCatalogConfig,
      aiTerms: aiTermsConfig,
    } as any

    if (prerenderMarkdown) {
      // The prerenderer is a separate Nitro build. Registering the prerender
      // handler and plugin there only keeps them, and the mdream engine they
      // import, out of the deployed server bundle.
      addServerHandler({
        middleware: true,
        env: 'prerender',
        handler: resolve('./runtime/server/middleware/markdown.prerender'),
      })
      // Captures rendered HTML so markdown.prerender can avoid a second SSR render.
      // Nitro plugins have no `env` filter, so add it to the prerenderer config.
      const htmlCapturePlugin = resolve('./runtime/server/plugins/html-capture.prerender')
      const policyCapturePlugin = resolve(getNitroVersion(nuxt) === 3
        ? './runtime/server/plugins/content-signal-capture-nitro3.prerender'
        : './runtime/server/plugins/content-signal-capture.prerender')
      nuxt.hook('nitro:init', (nitro) => {
        nitro.hooks.hook('prerender:config', (prerenderConfig) => {
          prerenderConfig.plugins = [
            ...prerenderConfig.plugins || [],
            htmlCapturePlugin,
            policyCapturePlugin,
          ]
        })
      })
      addPlugin({
        mode: 'server',
        src: resolve('./runtime/app/plugins/md-hints.prerender'),
      })
    }

    addServerHandler({
      middleware: true,
      handler: resolve('./runtime/server/middleware/markdown'),
    })
    addNitroPlugin(resolve(getNitroVersion(nuxt) === 3
      ? './runtime/server/plugins/link-header-nitro3'
      : './runtime/server/plugins/link-header'))
    // Runs Accept negotiation ahead of Nitro's static asset handler, which is
    // unshifted in front of every middleware when serveStatic is on (#82).
    addNitroPlugin(resolve('./runtime/server/plugins/markdown-negotiation'))

    if (llmsTxtDirective.html)
      addNitroPlugin(resolve('./runtime/server/plugins/llms-txt-directive-html'))

    // Inject <link rel="alternate" type="text/markdown"> into HTML pages
    addPlugin({
      mode: 'server',
      src: resolve('./runtime/app/plugins/md-alternate.server'),
    })
    // gets replaced with a static file
    if (generateLlmsTxt) {
      // Nitro strips a route prefix from middleware paths. The handler needs
      // the full path to distinguish generated files from application routes.
      addServerHandler({
        middleware: true,
        method: undefined,
        handler: resolve('./runtime/server/routes/llms.txt.get'),
        lazy: true,
      })
    }
    if (config.llmsFullTxt !== false) {
      addServerHandler({
        route: '/llms-full.txt',
        method: undefined,
        handler: resolve('./runtime/server/routes/llms-full.txt.get'),
        lazy: true,
      })
    }
    if (config.sitemapMd !== false) {
      addServerHandler({
        route: SITEMAP_MD_ROUTE,
        method: undefined,
        handler: resolve('./runtime/server/routes/sitemap.md.get'),
        lazy: true,
      })
    }
    if (agentSkillsResult._tag === 'Enabled') {
      addServerHandler({
        route: AGENT_SKILLS_INDEX_ROUTE,
        handler: resolve('./runtime/server/routes/agent-skills-index'),
        lazy: true,
      })
      for (const route of Object.keys(agentSkillsResult.localArtifacts)) {
        addServerHandler({
          route,
          handler: resolve('./runtime/server/routes/agent-skills-artifact'),
          lazy: true,
        })
        extendRouteRules(route, {
          headers: {
            'Content-Type': 'text/markdown; charset=utf-8',
            'Cache-Control': AGENT_SKILLS_CACHE_CONTROL,
            'Access-Control-Allow-Origin': '*',
          },
        })
      }
      extendRouteRules(AGENT_SKILLS_INDEX_ROUTE, {
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': AGENT_SKILLS_CACHE_CONTROL,
          'Access-Control-Allow-Origin': '*',
        },
      })

      const generating = nuxt.options.nitro.static === true
        || (nuxt.options as typeof nuxt.options & { _generate?: boolean })._generate === true
      if (generating) {
        nuxt.options.nitro.prerender = nuxt.options.nitro.prerender || {}
        nuxt.options.nitro.prerender.routes = nuxt.options.nitro.prerender.routes || []
        const agentSkillRoutes = [
          AGENT_SKILLS_INDEX_ROUTE,
          ...Object.keys(agentSkillsResult.localArtifacts),
        ]
        for (const route of agentSkillRoutes) {
          if (!nuxt.options.nitro.prerender.routes.includes(route))
            nuxt.options.nitro.prerender.routes.push(route)
        }
      }
    }

    if (webmcpConfig) {
      addImports(['useWebMcpSupported', 'useWebMcpTool'].map(name => ({
        name,
        from: resolve('./runtime/app/composables/webmcp'),
      })))

      nuxt.options.runtimeConfig.public['nuxt-ai-ready'] = {
        webmcp: webmcpConfig,
      } satisfies ModuleAppRuntimeConfig as any

      addPlugin({
        mode: 'client',
        src: resolve('./runtime/app/plugins/webmcp.client'),
      })
      if (Object.keys(webmcpConfig.tools).length) {
        addServerHandler({
          route: '/__ai-ready/pages',
          handler: resolve('./runtime/server/routes/__ai-ready/pages.get'),
          lazy: true,
        })
      }
    }

    // Devtools API endpoint (only accessible in dev or debug mode)
    if (nuxt.options.dev || config.debug) {
      addServerHandler({
        route: '/__ai-ready__/debug.json',
        handler: resolve('./runtime/server/routes/__ai-ready/devtools.get'),
        lazy: true,
      })
    }

    // Debug endpoint (only accessible when debug: true)
    if (config.debug) {
      addServerHandler({
        route: '/__ai-ready-debug',
        handler: resolve('./runtime/server/routes/__ai-ready-debug.get'),
        lazy: true,
      })
    }

    // Indexing control endpoints (only if runtimeSync enabled)
    if (runtimeSyncEnabled) {
      addServerHandler({
        route: '/__ai-ready/status',
        handler: resolve('./runtime/server/routes/__ai-ready/status.get'),
        lazy: true,
      })
      addServerHandler({
        route: '/__ai-ready/poll',
        method: 'post',
        handler: resolve('./runtime/server/routes/__ai-ready/poll.post'),
        lazy: true,
      })
      addServerHandler({
        route: '/__ai-ready/prune',
        method: 'post',
        handler: resolve('./runtime/server/routes/__ai-ready/prune.post'),
        lazy: true,
      })
      addServerHandler({
        route: '/__ai-ready/restore',
        method: 'post',
        handler: resolve('./runtime/server/routes/__ai-ready/restore.post'),
        lazy: true,
      })
      addServerHandler({
        route: '/__ai-ready/reindex',
        method: 'post',
        handler: resolve('./runtime/server/routes/__ai-ready/reindex.post'),
        lazy: true,
      })

      // Sitemap seeder plugin - hooks into @nuxtjs/sitemap to seed routes on render
      addNitroPlugin(resolve('./runtime/server/plugins/sitemap-seeder'))
    }

    // Cron endpoint (for Vercel and other HTTP-based cron systems)
    if (config.cron && !nuxt.options.dev) {
      addServerHandler({
        route: '/__ai-ready/cron',
        handler: resolve('./runtime/server/routes/__ai-ready/cron.get'),
        lazy: true,
      })
    }

    // Setup prerendering hooks for static generation
    if (aiTermsConfig) {
      addServerHandler({
        route: AI_TERMS_PATH,
        handler: resolve('./runtime/server/routes/ai-terms'),
        lazy: true,
      })
      addNitroPlugin(resolve('./runtime/server/plugins/ai-terms'))
      extendRouteRules('/**', {
        headers: {
          Link: [apiCatalogConfig && `<${apiCatalogConfig.href}>; rel="api-catalog"`, aiTermsLink].filter(Boolean).join(', '),
        },
      })
      extendRouteRules(AI_TERMS_PATH, {
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Access-Control-Allow-Origin': '*',
          'Cache-Control': 'public, max-age=3600',
        },
      })
      nuxt.hook('prerender:routes', ({ routes }) => {
        if (prerenderEnabled || routes.size > 0)
          routes.add(AI_TERMS_PATH)
      })
    }
    if (apiCatalogConfig)
      registerApiCatalog(apiCatalogConfig)

    if (!nuxt.options.dev && !nuxt.options._prepare) {
      // Warn about unsupported/limited modes
      if (isSPA && !hasPrerenderedRoutes) {
        logger.warn('SPA mode detected without prerendering. llms-full.txt will not be generated.')
      }
      else if (!isStatic && !hasPrerenderedRoutes && !zeroRuntimeMarkdown) {
        logger.info('SSR-only mode: llms-full.txt requires prerendering. Runtime markdown conversion available.')
      }
    }

    if (prerenderMarkdown) {
      const { setupPrerenderHandler } = await import('./prerender.ts')
      setupPrerenderHandler({
        ...config,
        llmsTxt: generateLlmsTxt ? config.llmsTxt : false,
      }, buildDbPath, {
        name: siteConfig.name,
        url: siteConfig.url
          ? withSiteUrl('/', { withBase: true })
          : undefined,
        description: siteConfig.description,
      }, mergedLlmsTxt, {
        ftsTokenizer,
        i18n: i18nConfig,
        artifactRoutes: agentSkillsResult._tag === 'Enabled'
          ? Object.keys(agentSkillsResult.localArtifacts)
          : [],
        runtimeDatabase: database._tag,
        onMarkdownPaths: zeroRuntimeMarkdown
          ? (paths) => { prerenderedMarkdownPaths = paths }
          : undefined,
      })
    }

    // Add lifecycle plugin to handle database connection cleanup
    if (databaseEnabled) {
      addNitroPlugin({
        nitro2: resolve('./runtime/server/plugins/db-lifecycle'),
        nitro3: resolve('./runtime/server/plugins/db-lifecycle-nitro3'),
      })
    }

    if (nuxt.options.dev) {
      const { setupDevToolsUI } = await import('nuxtseo-shared/devtools')
      setupDevToolsUI({
        route: '/__nuxt-ai-ready',
        name: 'nuxt-ai-ready',
        title: 'AI Ready',
        icon: 'carbon:ai-label',
      }, resolve, nuxt)
    }

    // Add route rules for static files with proper charset
    for (const route of [generateLlmsTxt && '/llms.txt', generateLlmsTxt && '/llms/**', config.llmsFullTxt !== false && '/llms-full.txt'].filter((route): route is string => Boolean(route))) {
      extendRouteRules(route, {
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      })
    }
    if (config.sitemapMd !== false) {
      extendRouteRules(SITEMAP_MD_ROUTE, {
        headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
      })
    }

    const staticBaseURL = nuxt.options.app.baseURL || '/'
    const emittedWarnings = new Set<string>()
    const warnConfiguration = (nitro: { options: { static?: boolean, routeRules: Parameters<typeof resolveConfigurationWarnings>[0]['routeRules'] } }) => {
      if (preparing)
        return
      const nuxtSeoReportsSiteUrl = nuxt.options.dev && !isAgent && !isCI
        && nuxt.options._installedModules.some(({ meta }) => meta.name === 'nuxtseo' && !meta.disabled)
      const warnings = resolveConfigurationWarnings({
        policy: (nuxt.options.runtimeConfig['nuxt-ai-ready'] as unknown as ModulePublicRuntimeConfig).contentNegotiation,
        botNegotiation: config.botNegotiation === true,
        static: nitro.options.static === true || isStatic,
        siteUrl: siteConfig.url || undefined,
        reportSiteUrl: !nuxtSeoReportsSiteUrl,
        routeRules: nitro.options.routeRules,
      })
      for (const warning of warnings) {
        if (!emittedWarnings.has(warning)) {
          emittedWarnings.add(warning)
          logger.warn(warning)
        }
      }
    }
    nuxt.hook('nitro:init', (nitro) => {
      warnConfiguration(nitro)
      // @ts-expect-error Nitro 2 types do not include Nitro 3's build:reload hook.
      nitro.hooks.hook(getNitroVersion(nuxt) === 3
        ? 'build:reload'
        : 'rollup:reload', () => warnConfiguration(nitro))
    })
    // Inline page rules and later modules can update rules after Nitro initializes.
    nuxt.hook('nitro:build:before', warnConfiguration)

    // Falling back to the shared rule is expected on a large site, and the
    // site owner has nothing to change, so this is information, not a warning.
    // Both budget checks below can reach it, so it prints once.
    let sharedMarkdownRuleNoted = false
    const noteSharedMarkdownRule = (total: number, dropped: number) => {
      if (sharedMarkdownRuleNoted)
        return
      sharedMarkdownRuleNoted = true
      logger.info(`Cloudflare allows ${CLOUDFLARE_STATIC_HEADER_RULE_LIMIT} _headers rules. One rule per Markdown page would make ${total}. `
        + `The ${dropped} Markdown pages share the /*.md rule, which sends no per-page canonical Link header.`)
    }

    // Merge the charset header into _headers because Nitro route rules do not support suffix globs
    // The splat (*) greedily matches all characters including slashes, so /*.md matches all depths
    nuxt.hooks.hook('nitro:build:before', (nitro) => {
      // Use the Markdown files Nitro actually wrote. The pre-static handler
      // and the deployment preset both need the same per-file headers.
      const isCloudflarePreset = String(nitro.options.preset || '').startsWith('cloudflare')
      const applyMarkdownHeaders = () => {
        const plan = planStaticMarkdownHeaderRules(
          nitro.options.routeRules,
          prerenderedMarkdownHeaderRules(
            nitro._prerenderedRoutes || [],
            staticBaseURL,
            config.describedby !== false,
            agentSkillsResult._tag === 'Enabled'
              ? Object.keys(agentSkillsResult.localArtifacts)
              : [],
            isCloudflarePreset ? undefined : aiTermsLink,
          ),
          isCloudflarePreset ? CLOUDFLARE_STATIC_HEADER_RULE_LIMIT : null,
        )
        const headers = applyStaticMarkdownHeaderPlan(nitro.options.routeRules, plan)
        if (plan._tag === 'skip')
          noteSharedMarkdownRule(plan.total, plan.dropped)
        return headers
      }
      let prerenderFinished = false
      nitro.hooks.hook('prerender:done', async () => {
        // Adding Worker-first routes makes ordinary static HTML requests invoke
        // the Worker too. Keep asset routing user-owned unless explicitly enabled.
        if (['cloudflare', 'cloudflare-module', 'cloudflare-durable'].includes(String(nitro.options.preset)) && !nitro.options.static && config.contentNegotiation === true) {
          const pages = cloudflarePrerenderedPages(nitro._prerenderedRoutes || [], staticBaseURL)
          const cloudflare = nitro.options.cloudflare ||= {}
          const wrangler = cloudflare.wrangler ||= {}
          const assets = wrangler.assets ||= {}
          const fileRouting = await readCloudflareAssetRouting(nitro.options.rootDir)
          const routing = defu({ value: assets.run_worker_first }, { value: fileRouting.root }).value
          // Exact page paths while they fit the 100-entry limit, directory
          // globs past it. The fallback list below stays exact either way.
          const additions = cloudflareWorkerFirstAdditions(routing, pages)
          const environmentConfig = wrangler as typeof wrangler & { env?: Record<string, { assets?: { run_worker_first?: boolean | string[] } }> }
          const configuredEnvironments = Object.values(environmentConfig.env || {}).flatMap(env => env.assets?.run_worker_first === undefined
            ? []
            : [env.assets.run_worker_first])
          cloudflareFallbackPaths = cloudflareStaticFallbackPaths(routing, pages, [
            ...fileRouting.environments,
            ...configuredEnvironments,
          ])
          // Nitro merges the file again when writing wrangler.json. Add only
          // new patterns here, or every file-backed pattern would be duplicated.
          if (additions.length > 0) {
            assets.run_worker_first = [
              ...Array.isArray(assets.run_worker_first)
                ? assets.run_worker_first
                : [],
              ...additions,
            ]
          }
        }
        prerenderFinished = true
      })
      const bundlerHooks = new Set<string>(nitroCompatibility._tag === 'nitro-v2'
        ? ['rollup:before']
        : ['build:config', 'vite:compile:before'])
      nitro.hooks.afterEach(({ name }) => {
        if (nitro.options.static) {
          if (name === 'prerender:done')
            applyMarkdownHeaders()
          return
        }
        if (!prerenderFinished || !bundlerHooks.has(name))
          return
        prerenderFinished = false

        // Split after the bundler configuration hooks have finished editing
        // the tables. Presets still read the exact deployment rules.
        const runtimeRouteRules = { ...nitro.options.runtimeConfig.nitro.routeRules }
        const headers = applyMarkdownHeaders()
        const matchRouteRules = createNitroRouteRuleMatcher({
          nitro: { routeRules: runtimeRouteRules },
        })
        prerenderedMarkdownHeaders = []
        for (const [path, values] of headers) {
          const rule = matchRouteRules(path)
          // Nitro can answer these requests before the pre-static handler.
          if (rule.redirect || rule.proxy) {
            const deploymentRule = nitro.options.routeRules[path]!
            const runtimeRule = runtimeRouteRules[path]
            runtimeRouteRules[path] = {
              ...deploymentRule,
              ...runtimeRule,
              headers: defu(values, runtimeRule?.headers),
            }
          }
          else {
            prerenderedMarkdownHeaders.push([
              decodePath(path),
              values,
            ])
          }
        }
        nitro.options.runtimeConfig.nitro.routeRules = runtimeRouteRules
      })
      nitro.hooks.hook('compiled', async () => {
        const generatedHeadersPath = join(nitro.options.output.publicDir, '_headers')
        let headersPath = generatedHeadersPath
        let staticDiscoverySupported = isCloudflarePreset
        if (isCloudflarePreset) {
          const wranglerPath = join(nitro.options.output.serverDir, 'wrangler.json')
          const wrangler = await readFile(wranglerPath, 'utf8').then(contents => JSON.parse(contents) as { assets?: { directory?: string }, pages_build_output_dir?: string }).catch((error: NodeJS.ErrnoException) => {
            if (error.code === 'ENOENT')
              return undefined
            throw error
          })
          const assetsDirectory = wrangler?.assets?.directory || wrangler?.pages_build_output_dir
          const assetsRoot = assetsDirectory
            ? resolvePath(dirname(wranglerPath), assetsDirectory)
            : String(nitro.options.preset).startsWith('cloudflare-pages')
              ? nitro.options.output.dir
              : resolvePath(nitro.options.output.publicDir, ...staticBaseURL.split('/').filter(Boolean).map(() => '..'))
          const assetPath = relative(nitro.options.output.dir, assetsRoot)
          if (assetPath === '..' || assetPath.startsWith('../')) {
            staticDiscoverySupported = false
            logger.warn('Skipped shared discovery headers because Cloudflare assets are outside the Nitro output directory.')
          }
          else {
            headersPath = join(assetsRoot, '_headers')
          }
        }
        logger.debug(`Checking for _headers file: ${headersPath}`)
        const exists = await access(headersPath).then(() => true).catch(() => false)
        if (exists || isCloudflarePreset) {
          const readHeaders = (path: string) => readFile(path, 'utf8').catch((error: NodeJS.ErrnoException) => {
            if (error.code === 'ENOENT')
              return ''
            throw error
          })
          const rootHeaders = exists
            ? await readHeaders(headersPath)
            : ''
          const generatedHeaders = generatedHeadersPath === headersPath
            ? ''
            : await readHeaders(generatedHeadersPath)
          const headers = [rootHeaders, generatedHeaders].filter(Boolean).join('\n')
          const markdownPattern = isCloudflarePreset
            ? toDeployedRoute('/*.md', staticBaseURL)
            : '/*.md'
          // The /*.md glob cannot express a per-route canonical, so it carries
          // the describedby entry for every markdown file the exact rules above
          // do not cover (crawled pages).
          let mergedHeaders = ensureStaticHeader(
            headers,
            markdownPattern,
            'Content-Type',
            'text/markdown; charset=utf-8',
          )
          mergedHeaders = ensureStaticHeader(mergedHeaders, markdownPattern, 'Vary', 'Accept', 'append')
          if (config.describedby !== false) {
            mergedHeaders = ensureStaticHeader(
              mergedHeaders,
              markdownPattern,
              'Link',
              staticDescribedbyEntry(nitro.options.baseURL || '/'),
            )
          }
          // Cloudflare refuses the upload past its rule limit, which fails
          // the whole deploy, and every prerendered page added one exact rule
          // above. Under budget nothing changes.
          // Belt and braces for rules that arrive from a `public/_headers`
          // file or another module; the route rule plan above is the
          // primary control.
          if (isCloudflarePreset) {
            const hasArtifact = (route: string) => access(join(nitro.options.output.publicDir, route)).then(() => true).catch((error: NodeJS.ErrnoException) => {
              if (error.code === 'ENOENT')
                return false
              throw error
            })
            const discovery: string[] = []
            if (staticDiscoverySupported && config.describedby !== false && await hasArtifact('/llms.txt'))
              discovery.push(staticDescribedbyEntry(staticBaseURL))
            if (staticDiscoverySupported && apiCatalogConfig && await hasArtifact(API_CATALOG_PATH))
              discovery.push(`<${encodeURI(apiCatalogConfig.href)}>; rel="api-catalog"`)
            if (staticDiscoverySupported && aiTermsLink && await hasArtifact(AI_TERMS_PATH))
              discovery.push(aiTermsLink)
            mergedHeaders = mergeStaticDiscoveryHeaders(mergedHeaders, staticBaseURL, discovery)
            // Cloudflare joins a header every matching rule sets, so the exact
            // `.md` rules, the `/*.md` glob and `/*` must not repeat a value.
            mergedHeaders = dedupeStaticHeaders(mergedHeaders, ['Content-Type', 'Link', 'Vary'])
            mergedHeaders = normalizeStaticContentSignalHeaders(mergedHeaders, aiTermsLink
              ? [...discovery, aiTermsLink]
              : discovery)
            const budget = enforceStaticHeaderBudget(mergedHeaders, CLOUDFLARE_STATIC_HEADER_RULE_LIMIT)
            if (budget.dropped > 0) {
              mergedHeaders = budget.contents
              noteSharedMarkdownRule(budget.total + budget.dropped, budget.dropped)
            }
            if (budget.total > CLOUDFLARE_STATIC_HEADER_RULE_LIMIT && /^\s+(?:content-signal\s*:|!\s*content-signal\s*$)/im.test(budget.contents))
              throw new Error(`Content-Signal policy rules exceed Cloudflare's ${CLOUDFLARE_STATIC_HEADER_RULE_LIMIT}-rule limit. Reduce per-page policies or use a shared policy.`)
            if (budget.total > CLOUDFLARE_STATIC_HEADER_RULE_LIMIT)
              logger.warn(`_headers still has ${budget.total} rules after dropping the .md rules. Cloudflare will reject the deploy until the other rules fit under ${CLOUDFLARE_STATIC_HEADER_RULE_LIMIT}.`)
          }
          if (mergedHeaders !== rootHeaders || !exists) {
            await writeFile(headersPath, mergedHeaders)
            logger.debug('Merged .md charset header into _headers')
          }
        }
      })
    })
  },
})

export type {
  AiTermsAccess,
  AiTermsConfig,
  AiTermsDocument,
  AiTermsFreeAllowance,
  AiTermsPath,
  AiTermsPayment,
  AiTermsPrice,
  AiTermsPurpose,
  AiTermsUse,
} from './runtime/ai-terms'
export type {
  GetPageMarkdownToolOptions,
  ListPagesToolOptions,
  McpSiteToolAttachmentOptions,
  SearchPagesToolOptions,
  SiteToolOptions,
  SiteToolsConfig,
  WebMcpSiteToolAttachmentOptions,
} from './runtime/site-tool-config'
export type {
  AgentSkillConfig,
  AgentSkillsConfig,
  AgentSkillsIndex,
  AgentSkillsIndexEntry,
  ApiCatalogConfig,
  ApiCatalogEntry,
  ApiCatalogLinks,
  ApiCatalogLinkTarget,
  ExternalAgentSkillConfig,
  LocalAgentSkillConfig,
  McpServerCardConfig,
  ModuleOptions,
} from './runtime/types'
