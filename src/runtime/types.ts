import type { H3Event } from 'h3'
import type { MdreamOptions } from 'mdream'
import type { AiTermsConfig } from './ai-terms'
import type { SiteToolsConfig } from './site-tool-config'

export type ContentNegotiationPolicy = 'auto' | 'enabled' | 'disabled'

export interface ApiCatalogLinkTarget {
  /** Target URI. Relative values resolve against the deployed site URL. */
  href: string
  /** Media type of the target resource. */
  type?: string
  /** Human-readable target label. */
  title?: string
  /** Language tag or tags for the target resource. */
  hreflang?: string | string[]
  /** Media query describing where the target applies. */
  media?: string
}

export type ApiCatalogLinks = ApiCatalogLinkTarget | ApiCatalogLinkTarget[]

export interface ApiCatalogEntry {
  /** API endpoint or link context URI. */
  anchor: string
  /** API endpoints that belong to this catalog. */
  item?: ApiCatalogLinks
  /** Machine-readable API descriptions, such as OpenAPI documents. */
  serviceDesc?: ApiCatalogLinks
  /** Human-readable API documentation. */
  serviceDoc?: ApiCatalogLinks
  /** API metadata, such as policies or licensing information. */
  serviceMeta?: ApiCatalogLinks
  /** API status or health resources. */
  status?: ApiCatalogLinks
  /** Nested API catalogs. */
  apiCatalog?: ApiCatalogLinks
  /** Additional RFC 8288 link relations. */
  relations?: Record<string, ApiCatalogLinks>
}

export interface ApiCatalogConfig {
  /** Entries published in the RFC 9727 Linkset document. */
  entries?: ApiCatalogEntry[]
}

export interface LocalAgentSkillConfig {
  /** Read and embed a SKILL.md file during Nuxt setup. */
  source: 'local'
  /** Agent Skills identifier. */
  name: string
  /** Short activation guidance, up to 1024 characters. */
  description: string
  /** SKILL.md path, resolved relative to the Nuxt root directory. */
  file: string
  /**
   * Also serve the same bytes at these path-absolute `.md` routes, such as
   * `/SKILL.md`. Content negotiation leaves the routes alone, so the response
   * is the file itself with no generated frontmatter. The discovery index
   * keeps advertising the `.well-known` artifact URL.
   */
  alias?: string | string[]
}

export interface ExternalAgentSkillConfig {
  /** Advertise an artifact already hosted at a URL. */
  source: 'external'
  /** Agent Skills identifier. */
  name: string
  /** Artifact distribution type. */
  type: 'skill-md' | 'archive'
  /** Short activation guidance, up to 1024 characters. */
  description: string
  /** Absolute, path-absolute, or index-relative artifact URL. */
  url: string
  /** SHA-256 digest of the artifact's raw bytes. */
  digest: `sha256:${string}`
}

export type AgentSkillConfig = LocalAgentSkillConfig | ExternalAgentSkillConfig

export interface AgentSkillsConfig {
  /**
   * Explicit entries. Discovered skills are merged in first; an explicit entry
   * with the same name replaces the discovered one.
   */
  skills?: AgentSkillConfig[]
  /**
   * Explicit directory scanned for `<name>/SKILL.md` in the project root and its layers.
   * By default, only `skills/<name>/SKILL.md` inside their resolved public directories is discovered.
   * Public skills are also served at `/skills/<name>/SKILL.md`.
   * An explicit directory uses `/<dir>/<name>/SKILL.md`. `false` disables discovery.
   */
  dir?: string | false
  /**
   * Name of the local skill also served at `/SKILL.md`. Defaults to the only
   * local skill when exactly one exists. `false` publishes no root alias.
   */
  root?: string | false
  /**
   * Add an "Agent Skills" section to llms.txt listing every published skill.
   * @default true
   */
  llmsTxt?: boolean
}

export interface AgentSkillsIndexEntry {
  name: string
  type: 'skill-md' | 'archive'
  description: string
  url: string
  digest: `sha256:${string}`
}

export interface AgentSkillsIndex {
  $schema: 'https://schemas.agentskills.io/discovery/0.2.0/schema.json'
  skills: AgentSkillsIndexEntry[]
}

export interface McpServerCardConfig {
  /** Reverse-DNS server identifier, such as `com.example/docs-mcp`. */
  name?: string
  /** Human-readable server title. */
  title?: string
  /** Override the description derived from MCP Toolkit or site config. */
  description?: string
  /** Public HTTP(S) project or documentation URL. */
  websiteUrl?: string
  /** Discovery response cache lifetime in seconds. @default 3600 */
  cacheMaxAge?: number
}

export interface ModuleOptions {
  /**
   * Enable/disable module
   * @default true
   */
  enabled?: boolean

  /**
   * Debug mode
   * @default false
   */
  debug?: boolean

  /**
   * Negotiate Markdown on HTML routes through Accept headers.
   * Disable when a deployment cache cannot vary responses by request headers.
   * Explicit .md routes remain available.
   * On Cloudflare Workers, true also routes prerendered HTML through the Worker.
   * Automatic negotiation preserves the existing Cloudflare asset routing.
   * @default Automatic per route
   */
  contentNegotiation?: boolean

  /**
   * Generate page Markdown at build time and disable request-time conversion.
   * @default false
   */
  zeroRuntimeMarkdown?: boolean

  /**
   * Offer Markdown to AI bots even when their Accept header prefers HTML.
   * Requires cache variation on Accept, Sec-Fetch-Dest, and User-Agent.
   * Disable to avoid fragmenting caches by raw User-Agent strings.
   * @default false
   */
  botNegotiation?: boolean

  /**
   * Publish an RFC 9727 API Catalog at `/.well-known/api-catalog`.
   * Relative entry URLs resolve against the configured site URL and app base URL.
   * Set to false to suppress both configured and automatically generated entries.
   * @default undefined
   */
  apiCatalog?: false | ApiCatalogConfig

  /**
   * Publish an explicit AI Terms 0.1 policy at `/.well-known/ai-terms`.
   * Requires site.url. Publishing does not enforce access or collect payments.
   * @default false
   */
  aiTerms?: false | AiTermsConfig

  /**
   * Read a page's Markdown from the installed content module instead of
   * rendering the page and converting its HTML.
   *
   * Supports @nuxt/content v3 and @harlan-zw/comark-content. When a content
   * module is present this skips one SSR render per route and keeps the source
   * Markdown intact, so MDC blocks, tables and code fences survive.
   *
   * Set to false to convert the rendered HTML instead. Do that when a page's
   * meaning depends on what its components render rather than on its source.
   * @default true
   */
  contentSource?: boolean

  /**
   * Options to pass to mdream htmlToMarkdown function
   */
  mdreamOptions?: MdreamOptions

  /**
   * Cache configuration
   */
  markdownCacheHeaders?: {
    /**
     * Cache duration in seconds
     * @default 3600 (1 hour)
     */
    maxAge?: number
    /**
     * Enable stale-while-revalidate
     * @default true
     */
    swr?: boolean
  }

  /**
   * Structured llms.txt configuration
   */
  llmsTxt?: LlmsTxtConfig | false
  /** Generate and serve llms-full.txt. Set false to omit the export and its discovery link. */
  llmsFullTxt?: boolean

  /**
   * Generate a Markdown sitemap at `/sitemap.md` from indexed pages and end
   * every Markdown page with a `## Sitemap` section linking to it.
   * @default true
   */
  sitemapMd?: boolean

  /**
   * Advertise llms.txt as `rel="describedby"` from HTML and Markdown
   * responses, as llms.txt v2.1 recommends. Emits an HTML `<link>` tag
   * and a Link header entry pointing at the llms.txt route.
   * @default true
   */
  describedby?: boolean

  /**
   * Content Signal directives for robots.txt.
   *
   * Unset, robots.txt gets `Content-Signal: search=yes, ai-input=yes` and no
   * `ai-train` preference, unless a robots group already sets one. An object
   * states the whole policy: each permission left out is sent as `no`.
   * `false` sends no Content-Signal line.
   */
  contentSignal?: false | {
    /**
     * Allow Training or fine-tuning AI models.
     */
    aiTrain?: boolean
    /**
     * Emit the draft IETF AI Preferences Content-Usage robots.txt directive.
     * The Lighthouse robots-txt audit fails it as an unknown directive, so it is opt-in.
     * Content-Signal already states the ai-train preference.
     * @default false
     */
    contentUsage?: boolean
    /**
     * Allow building a search index and providing search results (e.g., returning hyperlinks and short excerpts from your website's contents).
     * Search does not include providing AI-generated search summaries.
     */
    search?: boolean
    /**
     * Inputting content into one or more AI models (e.g., retrieval augmented generation, grounding, or other real-time taking of content for generative AI search answers).
     */
    aiInput?: boolean
  }

  /**
   * MCP (Model Context Protocol) configuration
   * Control which tools and resources are exposed via MCP
   * @default All enabled when @nuxtjs/mcp-toolkit is installed
   */
  mcp?: {
    /** Attach enabled site tools to MCP Toolkit. @default true */
    tools?: boolean
    /** Enable MCP resources (pages) @default true */
    resources?: boolean
  }

  /**
   * Publish MCP Server Card discovery metadata for the runtime MCP server.
   * Enabled automatically when @nuxtjs/mcp-toolkit registers a runtime server.
   * Set to false to disable.
   */
  mcpServerCard?: false | McpServerCardConfig

  /**
   * Configure the built-in site tools once, then attach them to MCP, WebMCP,
   * or both through each tool's transport options.
   */
  tools?: SiteToolsConfig

  /**
   * WebMCP: register tools with in-browser AI agents via `document.modelContext`,
   * so an agent on the page can search and read content without crawling it.
   *
   * Enabling this also auto-imports the `useWebMcpTool()` composable for your
   * own tools. Set `tools: false` to register nothing but your own.
   * @see https://developer.chrome.com/docs/ai/webmcp
   * @default false
   */
  webmcp?: boolean | {
    /**
     * Attach enabled built-in tools to WebMCP.
     * @default true
     */
    tools?: boolean
    /**
     * Default trusted origins for built-in and custom tools.
     * Per-tool composable options take precedence.
     * @default undefined (same-origin only)
     */
    exposedTo?: string[]
  }

  /**
   * Publish an Agent Skills Discovery v0.2.0 index and host local SKILL.md
   * artifacts under `/.well-known/agent-skills/`. Skills in `skills/<name>/SKILL.md`
   * are discovered and published without configuration; nothing is published
   * when none exist. Set `false` to turn the feature off.
   * @default {}
   */
  agentSkills?: false | AgentSkillsConfig

  /**
   * Cache duration for llms.txt in seconds (runtime generation)
   * Set to 0 to disable caching
   * @default 600 (10 minutes)
   */
  llmsTxtCacheSeconds?: number

  /**
   * Database configuration for page storage
   * Supports SQLite, LibSQL/Turso, Cloudflare D1, Neon, and PostgreSQL
   *
   * Storage stays off until a runtime feature or page tool needs it.
   * Set to `false` (or `{ type: 'none' }`) to force it off.
   * Build time llms.txt, llms-full.txt and `.md` generation still work.
   * A disabled database cannot run `runtimeSync` or `cron`.
   */
  database?: false | {
    /**
     * Database type - auto-detected if not specified
     * - 'none': No database. Build time generation only.
     * - 'sqlite': Local SQLite via node:sqlite (default for Node.js)
     * - 'd1': Cloudflare D1 (auto-detected on Cloudflare)
     * - 'bun': Bun SQLite via bun:sqlite (auto-detected on Bun) [experimental]
     * - 'libsql': Turso/LibSQL [experimental]
     * - 'neon': Vercel Postgres via Neon serverless (auto-detected on Vercel with POSTGRES_URL) [experimental]
     * - 'postgres': PostgreSQL via Postgres.js [experimental]
     * @default 'sqlite' when a requested feature needs storage
     */
    type?: 'none' | 'sqlite' | 'bun' | 'd1' | 'libsql' | 'neon' | 'postgres'
    /**
     * SQLite filename (relative to rootDir or absolute)
     * @default '.data/ai-ready/pages.db'
     */
    filename?: string
    /**
     * D1 binding name for Cloudflare Workers/Pages
     * @default 'DB'
     */
    bindingName?: string
    /**
     * Database URL for LibSQL/Turso, Neon, or PostgreSQL
     * PostgreSQL drivers also read POSTGRES_URL or DATABASE_URL.
     */
    url?: string
    /**
     * LibSQL/Turso auth token
     */
    authToken?: string
  }

  /**
   * Enable scheduled cron task (runs every 5 minutes)
   * When true, automatically enables runtimeSync for background indexing
   */
  cron?: boolean

  /**
   * Legacy bearer token for runtime sync endpoints.
   * @deprecated Set NUXT_APP_SECRET instead. A configured application secret takes precedence.
   */
  runtimeSyncSecret?: string

  /**
   * Prerender configuration
   */
  prerender?: {
    /**
     * Number of pages to crawl concurrently during build
     * Set to 1 to disable batching
     * @default 10
     */
    concurrency?: number
  }

  /**
   * Enable cron run logging to database for debugging
   */
  debugCron?: boolean

  /**
   * Auto-detect @nuxtjs/i18n (or nuxt-i18n-micro) and integrate locale data into:
   * - llms.txt "Available Languages" header
   * - Markdown response Link headers (hreflang alternates) + frontmatter
   * - Per-page locale persisted in DB for filtered queries
   * - FTS5 tokenizer (auto-switches to trigram when CJK locales are present)
   *
   * Set to `false` to disable auto-detection even when an i18n module is installed.
   * @default true
   */
  autoI18n?: boolean

  /**
   * Runtime sync configuration (opt-in for dynamic content sites)
   * When enabled, pages are re-indexed at runtime from sitemap
   * Set to `true` for defaults or object to customize
   * @default false - prerendered data is used
   */
  runtimeSync?: boolean | {
    /**
     * TTL for refresh in seconds (sitemap + page re-indexing)
     * Controls how often to refresh sitemap routes and re-index stale pages
     * @default 3600 (1 hour)
     */
    ttl?: number
    /**
     * Pages to index per batch
     * @default 50
     */
    batchSize?: number
    /**
     * TTL for pruning stale routes in seconds
     * Routes not seen in sitemap for longer than this are deleted
     * 0 = never prune (default)
     * @default 0
     */
    pruneTtl?: number
  }

  // --- Deprecated v0 options (removed in next major) ---

  /**
   * @deprecated Use `llmsTxtCacheSeconds` instead. Will be removed in v2.
   */
  cacheMaxAgeSeconds?: number
}

/**
 * Page-level entry for discovery and metadata queries
 */
export interface PageDocument {
  /** Page route/path */
  route: string
  /** Page title */
  title: string
  /** Page description */
  description: string
  /** Full markdown content */
  markdown: string
  /** Page headings structure (e.g., [{ "h1": "Title" }, { "h2": "Subtitle" }]) */
  headings: Array<Record<string, string>>
  /** Top keywords for search (from meta keywords or extracted from content) */
  keywords?: string[]
  /** ISO 8601 timestamp of last content update */
  updatedAt?: string
  /** Locale code (e.g. "en", "fr") when i18n is configured. Empty string when no i18n. */
  locale?: string
}

/**
 * Hook context for markdown processing (Nitro runtime hook)
 *
 * This hook is called for every HTML→Markdown conversion: runtime `.md`
 * requests, prerendering, and page indexing. Modify the markdown content
 * before the module serves, writes, or stores it.
 *
 * @example Modify markdown content
 * nitroApp.hooks.hook('ai-ready:page:markdown', async (context) => {
 *   // Add a footer to all markdown
 *   context.markdown += '\n\n---\n*Generated with mdream*'
 * })
 *
 * @example Track conversions and add headers
 * nitroApp.hooks.hook('ai-ready:page:markdown', async (context) => {
 *   console.log(`Converted ${context.route} (${context.title})`)
 *
 *   // Add custom headers
 *   if (context.event) {
 *     setHeader(context.event, 'X-Markdown-Title', context.title)
 *   }
 * })
 */
export interface MarkdownContext {
  /** The original HTML content */
  html: string
  /** The generated markdown content - modify this to change output */
  markdown: string
  /** The route being processed (e.g., '/about') */
  route: string
  /** The page title extracted from HTML */
  title: string
  /** Page description extracted from meta tags or content */
  description: string
  /** Whether this is during prerendering (true) or runtime (false) */
  isPrerender: boolean
  /**
   * The H3 event object for accessing request/response. Undefined when
   * indexing runs outside a request, such as a scheduled task.
   */
  event?: H3Event
}

/**
 * Markdown a site already holds for a route, supplied instead of converting the
 * page's HTML.
 */
export interface MarkdownSource {
  /** The markdown body. Module frontmatter is layered on top of it. */
  markdown: string
  /** Page title. Falls back to the route when omitted. */
  title?: string
  /** Page description. */
  description?: string
  /** ISO timestamp for `last_updated`. Omitted when not set. */
  updatedAt?: string
}

/**
 * Context for `ai-ready:markdown:source`.
 *
 * Set `source` to serve markdown the site already holds, such as the original
 * file a page was rendered from. That skips both the HTML round trip and the
 * internal subrequest that fetches it, so the answer is the source text rather
 * than a conversion of its rendering. Leave `source` null to convert as usual.
 *
 * @example
 * export default defineNitroPlugin((nitroApp) => {
 *   nitroApp.hooks.hook('ai-ready:markdown:source', async (context) => {
 *     const doc = await findDocForRoute(context.route)
 *     if (doc)
 *       context.source = { markdown: doc.raw, title: doc.title }
 *   })
 * })
 */
export interface MarkdownSourceContext {
  /** The route being served, without the `.md` suffix (e.g. '/about') */
  route: string
  /** The H3 event object for accessing request/response */
  event: H3Event
  /** Set this to short-circuit HTML conversion. Null means convert as usual. */
  source: MarkdownSource | null
}

/**
 * Link in llms.txt section
 */
export interface LlmsTxtLink {
  /** The title of the link */
  title: string
  /** The description of the link */
  description?: string
  /** The href of the link */
  href: string
}

/**
 * Section in llms.txt
 */
export interface LlmsTxtSection {
  /** Generate a separate file from these sitemap names. Chunked sitemaps retain their configured name. */
  sitemap?: string | string[]
  /** Generated file path. Defaults to /llms/<sitemap>.txt. */
  path?: string
  /** The title of the section */
  title: string
  /** Description rendered in the heading-free preamble, or in each optional link note (can be array for multiple paragraphs) */
  description?: string | string[]
  /** The links of the section */
  links?: LlmsTxtLink[]
  /** Group links under `## Optional`, a convention that llms.txt v2.1 does not define. Links from all optional sections are flattened into that one list. */
  optional?: boolean
}

/**
 * Structured llms.txt configuration
 */
export interface LlmsTxtConfig {
  /** Page admission. Sitemap URLs are authoritative by default. Use all to include stored pages outside the sitemap. */
  pages?: 'sitemap' | 'all' | false
  /** Only read these sitemap names. An empty array disables sitemap page discovery. */
  sitemaps?: string[]
  /** Maximum characters per generated file. Large lists become linked files. Minimum 1024. Default 80000. */
  maxLength?: number
  /**
   * Rewrite automatically generated page links to their Markdown representation
   * when the final static output contains the file or the deployment retains
   * the runtime Markdown handler.
   * @default true
   */
  markdownLinks?: boolean
  /**
   * Point each page at llms.txt, so an agent that lands on one page finds the
   * whole site's index.
   */
  directive?: {
    /**
     * Add a blockquote line after the frontmatter of every page's `.md` response.
     * @default true
     */
    markdown?: boolean
    /**
     * Add a visually hidden link to `/llms.txt` at the top of every HTML page's body.
     * @default false
     */
    html?: boolean
  }
  /** The sections of the documentation */
  sections?: LlmsTxtSection[]
  /** Additional heading-free preamble notes rendered before file-list sections */
  notes?: string | string[]
}

/**
 * Context for runtime page indexing hook
 */
export interface PageIndexedContext {
  /** The route that was indexed */
  route: string
  /** Page title */
  title: string
  /** Page description */
  description: string
  /** Page headings structure (e.g., [{ "h1": "Title" }, { "h2": "Subtitle" }]) */
  headings: Array<Record<string, string>>
  /** Top keywords for search */
  keywords: string[]
  /** Full markdown content */
  markdown: string
  /** ISO timestamp of the last content change from page meta. Empty string when the page gives none. */
  updatedAt: string
  /** Whether this is a new page or an update */
  isUpdate: boolean
  /** Whether the content hash changed */
  contentChanged: boolean
}
