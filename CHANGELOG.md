## v3.7.1

[Compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v3.7.0...v3.7.1)

### 🩹 Fixes

- On Nitro 3, Markdown URLs skip inherited response caching without the invalid `/**.md` rule. Explicit cache rules for individual Markdown endpoints still apply. [#299](https://github.com/harlan-zw/nuxt-ai-ready/pull/299)
- During prerendering, the build index waits up to five seconds for a SQLite write lock. [#300](https://github.com/harlan-zw/nuxt-ai-ready/pull/300)

## v3.7.0

[Compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v3.6.2...v3.7.0)

### 🚀 Enhancements

- **Discovery:** When AI Ready serves the ARD catalog, each page links it with `<link rel="ard">`. The `Link` header also carries `rel="ard"`. [#291](https://github.com/harlan-zw/nuxt-ai-ready/pull/291)

### 🩹 Fixes

- **Robots:** With `contentSignal.contentUsage: true`, the `Content-Usage` line lists all three aipref categories, for example `train-ai=y, search=y, ai-use=n`. `aiInput` maps to `ai-use`. [#289](https://github.com/harlan-zw/nuxt-ai-ready/pull/289)
- **Robots:** `Content-Signal` and `Content-Usage` go to every named robots group that can crawl the site, not only `User-agent: *`. A group that sets its own line keeps it. [#288](https://github.com/harlan-zw/nuxt-ai-ready/pull/288)
- **Robots:** Require `@nuxtjs/robots` 7.2.0 or newer, which accepts `ai-use`. [#295](https://github.com/harlan-zw/nuxt-ai-ready/pull/295)
- **Markdown:** Negotiated Markdown keeps the query string. `GET /search?q=x` with `Accept: text/markdown` serves Markdown for that query. [#282](https://github.com/harlan-zw/nuxt-ai-ready/pull/282)
- **llms.txt:** Links built with a loopback origin resolve at request time. [#271](https://github.com/harlan-zw/nuxt-ai-ready/pull/271)
- **Types:** Export `AiReadyDatabaseEvent` from `#ai-ready/server`. [#290](https://github.com/harlan-zw/nuxt-ai-ready/pull/290)

### 📖 Documentation

- Document Comark Content as a content source, and make hook examples type check. [#294](https://github.com/harlan-zw/nuxt-ai-ready/pull/294), [#293](https://github.com/harlan-zw/nuxt-ai-ready/pull/293), [#287](https://github.com/harlan-zw/nuxt-ai-ready/pull/287), [#283](https://github.com/harlan-zw/nuxt-ai-ready/pull/283)

### 📝 Migration

If you use `contentSignal.contentUsage`, use `@nuxtjs/robots` 7.2.0 or later. Older versions report `ai-use` as invalid.
The new `Content-Usage` format affects only sites that opt in to that line.
Named robots groups that can crawl the site, such as `Googlebot`, now get your `Content-Signal` line. A group that sets its own line keeps it.
If `aiReady.contentSignal` is unset, they get the default `search=yes, ai-input=yes` line. The default applies only when no robots group sets its own `Content-Signal`.
If you set `contentSignal.contentUsage: true`, they also get your `Content-Usage` line.

## v3.6.2

[Compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v3.6.1...v3.6.2)

### ⚡ Performance

- **Runtime:** Fast-exit `/__nuxt_error`, static asset probes, and `.md` probes before loading headers or route matchers, and cache matched route rules per request. [#263](https://github.com/harlan-zw/nuxt-ai-ready/pull/263)

### 🩹 Fixes

- **Nitro 3:** Preserve discovery link headers on Nitro 3 responses and register the native Nitro 3 database lifecycle. [#260](https://github.com/harlan-zw/nuxt-ai-ready/pull/260), [#261](https://github.com/harlan-zw/nuxt-ai-ready/pull/261)
- **Prerender:** Preserve native Markdown responses during prerendering. [#259](https://github.com/harlan-zw/nuxt-ai-ready/pull/259)
- **Sitemap:** Fall back to an empty sitemap config when `@nuxtjs/sitemap` is disabled. [#254](https://github.com/harlan-zw/nuxt-ai-ready/pull/254)

## v3.6.1

[Compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v3.6.0...v3.6.1)

### 🩹 Fixes

- **Markdown:** Require `mdream` and `@mdream/js` 2.2.0 or newer within major version 2.

## v3.6.0

[Compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v3.5.1...v3.6.0)

### 🚀 Enhancements

- **Markdown:** Set `aiReady.zeroRuntimeMarkdown: true` to serve prerendered Markdown without a request-time converter. Prerender every page you want to serve as Markdown. [Prerendered-only Markdown guide](https://github.com/harlan-zw/nuxt-ai-ready/blob/f14126a93cca5b368d359db8cf7dd7b16985cbaf/docs/content/2.guides/1.markdown.md#prerendered-only-markdown)
- **AI Terms:** Set `aiReady.aiTerms` to publish an access policy at `/.well-known/ai-terms`. [AI Terms guide](https://github.com/harlan-zw/nuxt-ai-ready/blob/6a6cf7148d518c6b3fd6a3b200d2fc130a7442ed/docs/content/2.guides/11.ai-terms.md)

### 🩹 Fixes

- **Development:** When Nuxt SEO runs its development checklist, AI Ready skips its duplicate production site URL warning. [#250](https://github.com/harlan-zw/nuxt-ai-ready/pull/250)
- **Nuxt:** Select the reload hook for Nitro 2 or Nitro 3. [#242](https://github.com/harlan-zw/nuxt-ai-ready/pull/242)
- **Runtime:** Support runtimes where `node:module` lacks `findPackageJSON`. [#238](https://github.com/harlan-zw/nuxt-ai-ready/pull/238)

### ⚡ Performance

- Load the Markdown renderer on demand and reduce repeated work for route matching and Runtime Sync token verification.

## 3.5.1

[Compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v3.5.0...v3.5.1)

- chore(deps): update all catalogs incl. happy-dom 21, devtools 6 Apply the full outdated set from the dependency-updates routine: patch and minor bumps across nuxt, vue, test and build tooling, plus the happy-dom 21 and nuxtseo-layer-devtool (#224) ([828da08](https://github.com/harlan-zw/nuxt-ai-ready/commit/828da08af9808a6ceb9556b06374e16f24db5f8c))
- fix(llms): preserve prerender metadata without a runtime database (#235) ([4be7ec1](https://github.com/harlan-zw/nuxt-ai-ready/commit/4be7ec1c66e1ea1dd0786262583bcdd5dc4a3d77))

## v3.5.0

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v3.4.0...v3.5.0)

`robots.txt` no longer sends the draft `Content-Usage` line by default, so the Lighthouse `robots-txt` audit passes again.

### 🩹 Fixes

- **robots:** Send `Content-Usage` only when `contentSignal.contentUsage: true` is set ([#232](https://github.com/harlan-zw/nuxt-ai-ready/pull/232)).
- **auth:** Derive runtime sync tokens from the Nuxt `appSecret` ([#219](https://github.com/harlan-zw/nuxt-ai-ready/pull/219)).
- **module:** Treat `node:sqlite` as external in Nitro builds ([#228](https://github.com/harlan-zw/nuxt-ai-ready/pull/228)).

### 📝 Migration

If you rely on the `Content-Usage` line, set `aiReady.contentSignal.contentUsage: true`.
The Lighthouse `robots-txt` audit then fails again. If you set `contentUsage: false`, you can remove that key.
Production builds no longer generate a random runtime sync token.
Set `NUXT_APP_SECRET` with at least 32 characters on every server instance or Worker.
Existing `runtimeSyncSecret` values and legacy environment keys keep working while `appSecret` is unset.

## v3.4.0

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v3.3.1...v3.4.0)

This minor release covers the metadata and CLI features included in v3.3.1.
It retains the same parsing fixes and mdream 2.0.3 dependency floors.

### 🚀 Enhancements

- **markdown:** Preserve Open Graph and Twitter image metadata, plus bounded JSON-LD blocks ([#213](https://github.com/harlan-zw/nuxt-ai-ready/pull/213)).
- **cli:** Audit public Markdown negotiation and discovery with `nuxt-ai-ready audit` ([#210](https://github.com/harlan-zw/nuxt-ai-ready/pull/210)).

### 📝 Migration

Update the lockfile, rebuild generated Markdown, and refresh stored converted bodies.
Raw Markdown source hooks preserve their supplied metadata without extracting rendered HTML metadata.

## v3.3.1

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v3.3.0...v3.3.1)

### 🩹 Fixes

- **llms.txt:** Complete bounded section trees and preserve application routes ([#207](https://github.com/harlan-zw/nuxt-ai-ready/pull/207)).
- **markdown:** Preserve source Content-Signal headers ([#208](https://github.com/harlan-zw/nuxt-ai-ready/pull/208)).
- **sitemap:** Preserve source modification dates during indexing ([#212](https://github.com/harlan-zw/nuxt-ai-ready/pull/212)).
- **markdown:** Keep metadata titles literal instead of interpreting angle brackets as HTML ([#211](https://github.com/harlan-zw/nuxt-ai-ready/pull/211)).
- **markdown:** Require mdream 2.0.3 so underlined text stays readable instead of becoming strikethrough ([mdream #367](https://github.com/harlan-zw/mdream/pull/367)).

### 📝 Migration

Update the lockfile, rebuild generated Markdown, and refresh stored Markdown bodies.
Existing bodies retain their previous conversion until they are rebuilt or indexed again.

## v3.3.0

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v3.2.0...v3.3.0)

Generated discovery files now follow the selected sitemap and split large lists into linked files.

### 🚀 Enhancements

- **llms.txt:** Add sitemap admission, named sitemap sections, and bounded discovery files ([#198](https://github.com/harlan-zw/nuxt-ai-ready/pull/198)).
- **llms.txt:** Preserve curated `public/llms.txt` files and allow disabling the generated full export ([#198](https://github.com/harlan-zw/nuxt-ai-ready/pull/198)).

### 🩹 Fixes

- **markdown:** Negotiate dotted numeric page paths such as `/v1.2` ([#203](https://github.com/harlan-zw/nuxt-ai-ready/pull/203)).
- **prerender:** Respect excluded source pages and Markdown twins during sitemap crawling ([#204](https://github.com/harlan-zw/nuxt-ai-ready/pull/204)).
- **llms.txt:** Avoid baking cached page titles and links into prerendered output ([#205](https://github.com/harlan-zw/nuxt-ai-ready/pull/205)).

### 📝 Migration

Automatic discovery now excludes stored pages outside the selected sitemap.
Set `aiReady.llmsTxt.pages: 'all'` if those pages must remain discoverable.
Lists exceeding 80,000 characters now link to smaller files under `/llms/`.
If you copy static output, include that directory.
Set `aiReady.llmsTxt.maxLength` to change the per-file limit.
Set `aiReady.llmsFullTxt: false` to omit the full export and its generated link.

## v3.2.0

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v3.1.0...v3.2.0)

> llms.txt now links absolute `.md` URLs by default; set `llmsTxt.markdownLinks: false` to keep HTML links.

### 🚀 Enhancements

- **cloudflare:** Glob worker-first routes past the 100-entry limit ([#196](https://github.com/harlan-zw/nuxt-ai-ready/pull/196))
- Link llms.txt pages to absolute Markdown URLs by default ([#197](https://github.com/harlan-zw/nuxt-ai-ready/pull/197))
- Point every Markdown page at llms.txt ([#200](https://github.com/harlan-zw/nuxt-ai-ready/pull/200))

### 🩹 Fixes

- Serve local agent skills with the bytes their digest covers ([#194](https://github.com/harlan-zw/nuxt-ai-ready/pull/194))

## v3.1.0

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v3.0.4...v3.1.0)

### 🚀 Enhancements

- **mcp:** Serve the server card at the well-known paths ([#193](https://github.com/harlan-zw/nuxt-ai-ready/pull/193))
- Send a Content-Signal line by default and under @nuxtjs/seo ([#192](https://github.com/harlan-zw/nuxt-ai-ready/pull/192))

## v3.0.4

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v3.0.3...v3.0.4)

### 🩹 Fixes

- Keep mdream external in Nitro 3 prerender builds ([#188](https://github.com/harlan-zw/nuxt-ai-ready/pull/188))
- Write Markdown twins only for HTML pages ([#189](https://github.com/harlan-zw/nuxt-ai-ready/pull/189))

### ✅ Tests

- **cloudflare:** Count the deployed _headers rules in the budget test ([#190](https://github.com/harlan-zw/nuxt-ai-ready/pull/190))

## v3.0.3

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v3.0.2...v3.0.3)

### 🩹 Fixes

- **cloudflare:** Report the shared Markdown header rule as info ([#185](https://github.com/harlan-zw/nuxt-ai-ready/pull/185))

## v3.0.2

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v3.0.1...v3.0.2)

### 🔥 Performance

- Register the prerender middleware only while prerendering ([#183](https://github.com/harlan-zw/nuxt-ai-ready/pull/183))

### 🩹 Fixes

- Skip the status-aware Link header once a response is sent ([#180](https://github.com/harlan-zw/nuxt-ai-ready/pull/180))
- Publish the restore dump only with a runtime database ([#181](https://github.com/harlan-zw/nuxt-ai-ready/pull/181))
- Reject a drizzle-orm install outside the peer range ([#182](https://github.com/harlan-zw/nuxt-ai-ready/pull/182))
- **cloudflare:** Send each static header value once per path ([#184](https://github.com/harlan-zw/nuxt-ai-ready/pull/184))

## v3.0.1

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v3.0.0...v3.0.1)

### 💅 Refactors

- **mcp:** Derive tool cache keys from a hash ([#177](https://github.com/harlan-zw/nuxt-ai-ready/pull/177))

## v3.0.0

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v2.5.3...v3.0.0)

### 🚀 Enhancements

- ⚠️  Prepare AI Ready 3 for Nuxt 4.6 ([#148](https://github.com/harlan-zw/nuxt-ai-ready/pull/148))
- Default to Accept-only negotiation with cache warnings ([#160](https://github.com/harlan-zw/nuxt-ai-ready/pull/160))

### 🔥 Performance

- Prune disabled storage and reuse request negotiation ([#153](https://github.com/harlan-zw/nuxt-ai-ready/pull/153))
- **i18n:** Reuse common status-aware Link header work ([#154](https://github.com/harlan-zw/nuxt-ai-ready/pull/154))
- Resolve site URLs once per header build ([#155](https://github.com/harlan-zw/nuxt-ai-ready/pull/155))
- **cloudflare:** Preserve default static asset routing ([#170](https://github.com/harlan-zw/nuxt-ai-ready/pull/170))
- **deps:** Install mdream from the registry instead of vendoring ([#171](https://github.com/harlan-zw/nuxt-ai-ready/pull/171))
- **deps:** ⚠️  Make drizzle-orm an optional peer ([#172](https://github.com/harlan-zw/nuxt-ai-ready/pull/172))

### 🩹 Fixes

- **discovery:** Publish named ARD entries and agent guidance ([#158](https://github.com/harlan-zw/nuxt-ai-ready/pull/158))
- **markdown:** Preserve Accept variation after negotiation ([#159](https://github.com/harlan-zw/nuxt-ai-ready/pull/159))
- **skills:** Align metadata with the Agent Skills spec ([#161](https://github.com/harlan-zw/nuxt-ai-ready/pull/161))
- **skills:** Discover public artifacts by default ([#163](https://github.com/harlan-zw/nuxt-ai-ready/pull/163))
- **search:** Escape FTS5 queries and declare MCP tool hints ([#168](https://github.com/harlan-zw/nuxt-ai-ready/pull/168))
- **cloudflare:** Negotiate prerendered page Markdown ([#164](https://github.com/harlan-zw/nuxt-ai-ready/pull/164))
- **cloudflare:** Share discovery links on static assets ([#167](https://github.com/harlan-zw/nuxt-ai-ready/pull/167))

### 💅 Refactors

- Use native module dependencies for Site Config ([#162](https://github.com/harlan-zw/nuxt-ai-ready/pull/162))

### 📖 Documentation

- Add the module icon and unify the README badges ([#149](https://github.com/harlan-zw/nuxt-ai-ready/pull/149))
- **examples:** Add a basic example ([#166](https://github.com/harlan-zw/nuxt-ai-ready/pull/166))
- Add v3 release notes and Nuxt SEO v6 notes ([#165](https://github.com/harlan-zw/nuxt-ai-ready/pull/165))

### 🏡 Chore

- Schedule weekly package maintenance ([#150](https://github.com/harlan-zw/nuxt-ai-ready/pull/150))
- Remove Renovate ([#169](https://github.com/harlan-zw/nuxt-ai-ready/pull/169))

### 🤖 CI

- **nightly:** Pin runner to ubuntu-24.04 ([#157](https://github.com/harlan-zw/nuxt-ai-ready/pull/157))

#### ⚠️ Breaking Changes

- ⚠️  Prepare AI Ready 3 for Nuxt 4.6 ([#148](https://github.com/harlan-zw/nuxt-ai-ready/pull/148))
- **deps:** ⚠️  Make drizzle-orm an optional peer ([#172](https://github.com/harlan-zw/nuxt-ai-ready/pull/172))

## v2.5.3

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v2.5.2...v2.5.3)

### 🩹 Fixes

- Preserve private cache headers for Markdown responses ([#146](https://github.com/harlan-zw/nuxt-ai-ready/pull/146))

## v2.5.2

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v2.5.1...v2.5.2)

### 🩹 Fixes

- Preserve failed-route retry timing when sitemap routes are seeded ([#144](https://github.com/harlan-zw/nuxt-ai-ready/pull/144))
- Prune pages when routes return HTTP 410 and preserve removal during stale checks within the same build ([#144](https://github.com/harlan-zw/nuxt-ai-ready/pull/144))
- Return a gone result for manual reindexing and exclude removed routes from batch failures ([#144](https://github.com/harlan-zw/nuxt-ai-ready/pull/144))

## v2.5.1

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v2.5.0...v2.5.1)

### 🩹 Fixes

- Adopt mdream v2 beta on edge runtimes ([#141](https://github.com/harlan-zw/nuxt-ai-ready/pull/141))
- Use the published mdream beta in portable archives ([#142](https://github.com/harlan-zw/nuxt-ai-ready/pull/142))

## v2.4.0...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v2.4.0...main)

### 🩹 Fixes

- Drop s-maxage so Cloudflare serves stale responses ([#133](https://github.com/harlan-zw/nuxt-ai-ready/pull/133))

### 🏡 Chore

- Bump ([427c71e](https://github.com/harlan-zw/nuxt-ai-ready/commit/427c71e))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v2.3.4...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v2.3.4...main)

### 🚀 Enhancements

- Date sitemap lastmod from detected content drift ([#131](https://github.com/harlan-zw/nuxt-ai-ready/pull/131))

### 🩹 Fixes

- Stop inventing page dates for sitemap lastmod ([#126](https://github.com/harlan-zw/nuxt-ai-ready/pull/126))
- **markdown:** Omit last_updated when the page has no date ([#128](https://github.com/harlan-zw/nuxt-ai-ready/pull/128))
- **markdown:** Map redirect targets onto markdown siblings ([#130](https://github.com/harlan-zw/nuxt-ai-ready/pull/130))
- **db:** Hash page body only so build and runtime agree ([#127](https://github.com/harlan-zw/nuxt-ai-ready/pull/127))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## 2.3.4

[Compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v2.3.3...v2.3.4)

- chore: bump ([ced7476](https://github.com/harlan-zw/nuxt-ai-ready/commit/ced7476a20c059c3514949e4967fe8ed4b1e7212))
- docs: move and refresh changed-only IndexNow recipe (#121) ([6e632ee](https://github.com/harlan-zw/nuxt-ai-ready/commit/6e632ee9b0dd2056c237b13c4b0a6131c34b7b54))
- docs: refresh all Nuxt AI Ready guides and references (#122) ([afb03e9](https://github.com/harlan-zw/nuxt-ai-ready/commit/afb03e9d601d49e768c2b3b761395f42ec501d54))
- fix(markdown): serve markdown for an @handle page route (#124) ([c8f26a6](https://github.com/harlan-zw/nuxt-ai-ready/commit/c8f26a6ed4ff99d93b738c68b64231252c70e4b8))

# Changelog


## v2.3.2...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v2.3.2...main)

### 🩹 Fixes

- **i18n:** Use shared domain rules and public request hosts ([#119](https://github.com/harlan-zw/nuxt-ai-ready/pull/119))
- **db:** Skip seedRoutes writes for unchanged rows ([#120](https://github.com/harlan-zw/nuxt-ai-ready/pull/120))

### 🏡 Chore

- Bump ([c8aee0b](https://github.com/harlan-zw/nuxt-ai-ready/commit/c8aee0b))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v2.3.1...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v2.3.1...main)

### 🩹 Fixes

- **prerender:** Leave agent skill artifacts out of the markdown twin hook ([#117](https://github.com/harlan-zw/nuxt-ai-ready/pull/117))

### 🏡 Chore

- Bump ([7a74bdf](https://github.com/harlan-zw/nuxt-ai-ready/commit/7a74bdf))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v2.3.0...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v2.3.0...main)

### 🩹 Fixes

- **agent-skills:** Resolve external links against the index ([#116](https://github.com/harlan-zw/nuxt-ai-ready/pull/116))

### 🏡 Chore

- Bump ([27f4807](https://github.com/harlan-zw/nuxt-ai-ready/commit/27f4807))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v2.2.1...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v2.2.1...main)

### 🚀 Enhancements

- **agent-skills:** Serve a local skill at a root alias ([#111](https://github.com/harlan-zw/nuxt-ai-ready/pull/111))
- **agent-skills:** Discover skills/<name>/SKILL.md and publish by convention ([#113](https://github.com/harlan-zw/nuxt-ai-ready/pull/113))

### 🩹 Fixes

- **module:** Decide the _headers budget on the route rules ([#112](https://github.com/harlan-zw/nuxt-ai-ready/pull/112))

### 📖 Documentation

- **changelog:** Record recent releases ([#115](https://github.com/harlan-zw/nuxt-ai-ready/pull/115))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v2.2.0...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v2.2.0...main)

### 🩹 Fixes

- **module:** Keep _headers under the Cloudflare rule limit ([#110](https://github.com/harlan-zw/nuxt-ai-ready/pull/110))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v2.1.0...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v2.1.0...main)

### 🚀 Enhancements

- Add sitemap.md, canonical and describedby links ([#101](https://github.com/harlan-zw/nuxt-ai-ready/pull/101))
- **server:** Add single-route reindex endpoint and cli ([#104](https://github.com/harlan-zw/nuxt-ai-ready/pull/104))

### 🩹 Fixes

- **cron:** Report a failed run instead of throwing out of the task ([#95](https://github.com/harlan-zw/nuxt-ai-ready/pull/95))
- **server:** Gate devtools debug endpoint to dev or debug mode ([#97](https://github.com/harlan-zw/nuxt-ai-ready/pull/97))
- **db:** Add lock ownership tokens and guard poll endpoint ([#98](https://github.com/harlan-zw/nuxt-ai-ready/pull/98))
- **module:** Align config defaults and wire poll batch size ([#99](https://github.com/harlan-zw/nuxt-ai-ready/pull/99))
- **db:** Retry errored pages and derive locale from page url ([#100](https://github.com/harlan-zw/nuxt-ai-ready/pull/100))
- **db:** Repair neon transactions, LIKE escaping and seed chunking ([#102](https://github.com/harlan-zw/nuxt-ai-ready/pull/102))
- **module:** Emit one Content-Signal line in robots.txt ([#108](https://github.com/harlan-zw/nuxt-ai-ready/pull/108))

### 💅 Refactors

- **webmcp:** Remove unimplemented declarative API types ([#96](https://github.com/harlan-zw/nuxt-ai-ready/pull/96))

### 📖 Documentation

- Refresh CLAUDE.md to match current architecture ([d381c3a](https://github.com/harlan-zw/nuxt-ai-ready/commit/d381c3a))

### 🏡 Chore

- Bump ([ad644cd](https://github.com/harlan-zw/nuxt-ai-ready/commit/ad644cd))
- **db:** Remove dead query exports ([#103](https://github.com/harlan-zw/nuxt-ai-ready/pull/103))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v2.0.1...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v2.0.1...main)

### 🚀 Enhancements

- **database:** Add PostgreSQL support ([#91](https://github.com/harlan-zw/nuxt-ai-ready/pull/91))

### 🩹 Fixes

- Keep runtime indexing on HTML representation ([#94](https://github.com/harlan-zw/nuxt-ai-ready/pull/94))

### 📖 Documentation

- Add IndexNow recipe ([ba0e68c](https://github.com/harlan-zw/nuxt-ai-ready/commit/ba0e68c))
- Humanize IndexNow recipe ([9875fb5](https://github.com/harlan-zw/nuxt-ai-ready/commit/9875fb5))

### 🏡 Chore

- Bump ([15b4ae9](https://github.com/harlan-zw/nuxt-ai-ready/commit/15b4ae9))
- Bump ([1abc4dc](https://github.com/harlan-zw/nuxt-ai-ready/commit/1abc4dc))

### ✅ Tests

- Configure hooks fixture site URL ([#93](https://github.com/harlan-zw/nuxt-ai-ready/pull/93))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v2.0.0...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v2.0.0...main)

### 🏡 Chore

- Bump ([cf3eb34](https://github.com/harlan-zw/nuxt-ai-ready/commit/cf3eb34))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v1.8.0...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v1.8.0...main)

### 🚀 Enhancements

- **markdown:** Serve source Markdown without masking errors ([#89](https://github.com/harlan-zw/nuxt-ai-ready/pull/89))
- ⚠️  Remove IndexNow support ([#78](https://github.com/harlan-zw/nuxt-ai-ready/pull/78))

### 🩹 Fixes

- **markdown:** Run Accept negotiation before the static handler ([#88](https://github.com/harlan-zw/nuxt-ai-ready/pull/88))
- **database:** Use storage only when needed ([#87](https://github.com/harlan-zw/nuxt-ai-ready/pull/87))

### 🏡 Chore

- Bump ([d12400a](https://github.com/harlan-zw/nuxt-ai-ready/commit/d12400a))

#### ⚠️ Breaking Changes

- ⚠️  Remove IndexNow support ([#78](https://github.com/harlan-zw/nuxt-ai-ready/pull/78))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v1.7.11...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v1.7.11...main)

### 🩹 Fixes

- **i18n:** Omit hreflang from error responses ([#79](https://github.com/harlan-zw/nuxt-ai-ready/pull/79))

### 🏡 Chore

- Bump ([a39ca2f](https://github.com/harlan-zw/nuxt-ai-ready/commit/a39ca2f))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v1.7.10...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v1.7.10...main)

### 🩹 Fixes

- Canonicalise route so '' and '/' cannot collide ([#77](https://github.com/harlan-zw/nuxt-ai-ready/pull/77))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v1.7.9...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v1.7.9...main)

### 🩹 Fixes

- Activate prerender capture with crawlLinks ([#76](https://github.com/harlan-zw/nuxt-ai-ready/pull/76))
- Handle query strings on markdown routes ([#75](https://github.com/harlan-zw/nuxt-ai-ready/pull/75))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v1.7.6...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v1.7.6...main)

### 🩹 Fixes

- Respect IndexNow backoff and runtime TTL ([#74](https://github.com/harlan-zw/nuxt-ai-ready/pull/74))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v1.7.5...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v1.7.5...main)

### 🔥 Performance

- **db:** Batch writes and reduce indexing round trips ([#72](https://github.com/harlan-zw/nuxt-ai-ready/pull/72))

### 🩹 Fixes

- Resume bounded sitemap crawls ([#73](https://github.com/harlan-zw/nuxt-ai-ready/pull/73))
- **i18n:** Resolve hreflang alternates through translated routes ([#71](https://github.com/harlan-zw/nuxt-ai-ready/pull/71))

### 🏡 Chore

- Bump ([c9835b7](https://github.com/harlan-zw/nuxt-ai-ready/commit/c9835b7))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))
- Daniel Christensen ([@BobTheShoplifter](https://github.com/BobTheShoplifter))

## v1.7.4...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v1.7.4...main)

### 🔥 Performance

- Lazy-load optional module features ([#70](https://github.com/harlan-zw/nuxt-ai-ready/pull/70))

### 🏡 Chore

- Bump ([d99d408](https://github.com/harlan-zw/nuxt-ai-ready/commit/d99d408))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v1.7.3...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v1.7.3...main)

### 🩹 Fixes

- Set prerendered markdown content type ([#69](https://github.com/harlan-zw/nuxt-ai-ready/pull/69))

### 🏡 Chore

- Bump ([c465e86](https://github.com/harlan-zw/nuxt-ai-ready/commit/c465e86))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v1.7.2...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v1.7.2...main)

### 🩹 Fixes

- Route raw fetches through shared Nitro bridge ([#66](https://github.com/harlan-zw/nuxt-ai-ready/pull/66))

### 🏡 Chore

- Bump ([beb656b](https://github.com/harlan-zw/nuxt-ai-ready/commit/beb656b))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v1.7.1...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v1.7.1...main)

### 🩹 Fixes

- Route Nitro APIs through compatibility aliases ([#65](https://github.com/harlan-zw/nuxt-ai-ready/pull/65))

### 🏡 Chore

- Bump ([255dd0d](https://github.com/harlan-zw/nuxt-ai-ready/commit/255dd0d))

### ❤️ Contributors

- Harlan Wilton <harlan@harlanzw.com>

## v1.7.0...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v1.7.0...main)

### 🩹 Fixes

- Complete MCP discovery packaging ([#64](https://github.com/harlan-zw/nuxt-ai-ready/pull/64))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v1.6.0...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v1.6.0...main)

### 🚀 Enhancements

- Add agent discovery endpoints ([#63](https://github.com/harlan-zw/nuxt-ai-ready/pull/63))
- Support Nitro 3 runtime compatibility ([#62](https://github.com/harlan-zw/nuxt-ai-ready/pull/62))

### 🏡 Chore

- Bump deps ([1fa3c12](https://github.com/harlan-zw/nuxt-ai-ready/commit/1fa3c12))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v1.5.8...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v1.5.8...main)

### 🚀 Enhancements

- Opt-in WebMCP support ([#57](https://github.com/harlan-zw/nuxt-ai-ready/pull/57))

### 🩹 Fixes

- Preserve Markdown structure in llms-full.txt ([#56](https://github.com/harlan-zw/nuxt-ai-ready/pull/56))
- Resolve Markdown negotiation per request ([#61](https://github.com/harlan-zw/nuxt-ai-ready/pull/61))

### 💅 Refactors

- Adopt sitemapd reader ([#60](https://github.com/harlan-zw/nuxt-ai-ready/pull/60))

### 🏡 Chore

- Code cleanup sweep ([#54](https://github.com/harlan-zw/nuxt-ai-ready/pull/54))
- Adopt nuxtseo-shared 5.3.4 APIs ([#55](https://github.com/harlan-zw/nuxt-ai-ready/pull/55))
- Bump deps ([6ce583a](https://github.com/harlan-zw/nuxt-ai-ready/commit/6ce583a))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))
- Daniel Christensen ([@BobTheShoplifter](https://github.com/BobTheShoplifter))
- MicroHoffman ([@microHoffman](https://github.com/microHoffman))

## v1.5.7...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v1.5.7...main)

### 🚀 Enhancements

- Link llms.txt pages to available Markdown ([#53](https://github.com/harlan-zw/nuxt-ai-ready/pull/53))

### ❤️ Contributors

- MicroHoffman ([@microHoffman](https://github.com/microHoffman))

## v1.5.6...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v1.5.6...main)

### 🔥 Performance

- **sitemap:** Stream sitemap parsing ([#52](https://github.com/harlan-zw/nuxt-ai-ready/pull/52))

### 🩹 Fixes

- Align llms.txt output with proposal format ([#51](https://github.com/harlan-zw/nuxt-ai-ready/pull/51))

### 🏡 Chore

- Bump deps ([8c1da90](https://github.com/harlan-zw/nuxt-ai-ready/commit/8c1da90))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))
- MicroHoffman ([@microHoffman](https://github.com/microHoffman))

## v1.5.5...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v1.5.5...main)

### 🩹 Fixes

- Handle app base URLs in AI-ready routes ([#50](https://github.com/harlan-zw/nuxt-ai-ready/pull/50))

### 🏡 Chore

- Bump deps ([fee04b2](https://github.com/harlan-zw/nuxt-ai-ready/commit/fee04b2))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))
- MicroHoffman ([@microHoffman](https://github.com/microHoffman))

## v1.5.4...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v1.5.4...main)

### 🔥 Performance

- Reuse already-prerendered HTML instead of re-rendering pages for markdown ([#44](https://github.com/harlan-zw/nuxt-ai-ready/pull/44))
- Avoid duplicate sitemap markdown renders ([#49](https://github.com/harlan-zw/nuxt-ai-ready/pull/49))

### 🩹 Fixes

- Propagate prerender markdown hook mutations ([#45](https://github.com/harlan-zw/nuxt-ai-ready/pull/45))
- Preserve user headers for markdown assets ([#47](https://github.com/harlan-zw/nuxt-ai-ready/pull/47))
- Preserve default robots rule with content signals ([#48](https://github.com/harlan-zw/nuxt-ai-ready/pull/48))

### 📖 Documentation

- Content audit sweep (grammar, links, structure) ([#42](https://github.com/harlan-zw/nuxt-ai-ready/pull/42))

### 🏡 Chore

- Bump ([9fe3de7](https://github.com/harlan-zw/nuxt-ai-ready/commit/9fe3de7))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))
- Domenico Pata ([@domeOo](https://github.com/domeOo))
- MicroHoffman ([@microHoffman](https://github.com/microHoffman))

## v1.5.3...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v1.5.3...main)

### 🩹 Fixes

- Avoid empty `/llms-full.txt` ([6f5c23c](https://github.com/harlan-zw/nuxt-ai-ready/commit/6f5c23c))
- Better db errors ([a20f178](https://github.com/harlan-zw/nuxt-ai-ready/commit/a20f178))

### 🏡 Chore

- Bump ([b595564](https://github.com/harlan-zw/nuxt-ai-ready/commit/b595564))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v1.5.2...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v1.5.2...main)

### 🩹 Fixes

- Avoid crash when robots config is not explicitly set ([#41](https://github.com/harlan-zw/nuxt-ai-ready/pull/41))

### 🏡 Chore

- Bump ([10035c1](https://github.com/harlan-zw/nuxt-ai-ready/commit/10035c1))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v1.5.0...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v1.5.0...main)

### 🩹 Fixes

- **prerender:** Always render HTML for prerender requests ([#36](https://github.com/harlan-zw/nuxt-ai-ready/pull/36), [#37](https://github.com/harlan-zw/nuxt-ai-ready/pull/37))
- Write markdown twins beside trailing slash routes ([#39](https://github.com/harlan-zw/nuxt-ai-ready/pull/39))

### 🏡 Chore

- Bump deps ([e2ef857](https://github.com/harlan-zw/nuxt-ai-ready/commit/e2ef857))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v1.4.0...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v1.4.0...main)

### 🚀 Enhancements

- Allow omitting Content-Usage from robots.txt ([#33](https://github.com/harlan-zw/nuxt-ai-ready/pull/33))

### 🩹 Fixes

- Repair pnpm workspace catalog ([c2713be](https://github.com/harlan-zw/nuxt-ai-ready/commit/c2713be))
- **db:** Fall back to writable temp dir for read-only libsql file db ([#35](https://github.com/harlan-zw/nuxt-ai-ready/pull/35))
- **i18n:** Use absolute hreflang link URLs ([#34](https://github.com/harlan-zw/nuxt-ai-ready/pull/34))

### 🏡 Chore

- Bump deps ([ea07a64](https://github.com/harlan-zw/nuxt-ai-ready/commit/ea07a64))
- Bump deps ([c780b2b](https://github.com/harlan-zw/nuxt-ai-ready/commit/c780b2b))
- Bump deps ([3da8ce3](https://github.com/harlan-zw/nuxt-ai-ready/commit/3da8ce3))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v1.3.9...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v1.3.9...main)

### 🚀 Enhancements

- **devtools:** Ship devtools as a layer ([#29](https://github.com/harlan-zw/nuxt-ai-ready/pull/29))

### 💅 Refactors

- **devtools:** State.ts/rpc.ts pattern + dedupe panel + ^5.2.4 ([#30](https://github.com/harlan-zw/nuxt-ai-ready/pull/30))

### 🏡 Chore

- Bump deps ([05d15a3](https://github.com/harlan-zw/nuxt-ai-ready/commit/05d15a3))
- Bump deps ([09a90e8](https://github.com/harlan-zw/nuxt-ai-ready/commit/09a90e8))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v1.3.7...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v1.3.7...main)

### 🩹 Fixes

- Fail fast when better-sqlite3 is missing for the sqlite driver ([#27](https://github.com/harlan-zw/nuxt-ai-ready/pull/27))

### 🏡 Chore

- Bump ([e5a096b](https://github.com/harlan-zw/nuxt-ai-ready/commit/e5a096b))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v1.3.6...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v1.3.6...main)

### 🩹 Fixes

- Possible CI hang ([60fd4c6](https://github.com/harlan-zw/nuxt-ai-ready/commit/60fd4c6))

### 🏡 Chore

- Bump ([07b3cf9](https://github.com/harlan-zw/nuxt-ai-ready/commit/07b3cf9))
- Bump ([8bee5c8](https://github.com/harlan-zw/nuxt-ai-ready/commit/8bee5c8))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v1.3.4...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v1.3.4...main)

### 🩹 Fixes

- **markdown:** URL-encode paths in Link header to keep ASCII-only ([60b1616](https://github.com/harlan-zw/nuxt-ai-ready/commit/60b1616))

### 🏡 Chore

- Lint ([bb75337](https://github.com/harlan-zw/nuxt-ai-ready/commit/bb75337))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v1.3.2...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v1.3.2...main)

### 🩹 Fixes

- **indexnow:** Chunk route IN clause to respect D1 100-param cap ([16257d6](https://github.com/harlan-zw/nuxt-ai-ready/commit/16257d6))

### 🏡 Chore

- Bump ([3f9e01f](https://github.com/harlan-zw/nuxt-ai-ready/commit/3f9e01f))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v1.3.1...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v1.3.1...main)

### 🩹 Fixes

- Honor markdown header ([#26](https://github.com/harlan-zw/nuxt-ai-ready/pull/26))

### ❤️ Contributors

- Divine ([@divine](https://github.com/divine))

## v1.2.0...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v1.2.0...main)

### 🚀 Enhancements

- I18n integration ([#24](https://github.com/harlan-zw/nuxt-ai-ready/pull/24))
- @nuxt/content integration ([#25](https://github.com/harlan-zw/nuxt-ai-ready/pull/25))

### 🩹 Fixes

- Redirect to .md on Accept negotiation; document CDN limitation ([#23](https://github.com/harlan-zw/nuxt-ai-ready/pull/23))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v1.1.1...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v1.1.1...main)

### 🏡 Chore

- Bump ([b542ba1](https://github.com/harlan-zw/nuxt-ai-ready/commit/b542ba1))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v1.1.0...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v1.1.0...main)

### 🏡 Chore

- Bump ([f34c052](https://github.com/harlan-zw/nuxt-ai-ready/commit/f34c052))
- Bump ([b787329](https://github.com/harlan-zw/nuxt-ai-ready/commit/b787329))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v1.0.4...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v1.0.4...main)

### 🚀 Enhancements

- ⚠️  MIT module ([c4649c0](https://github.com/harlan-zw/nuxt-ai-ready/commit/c4649c0))

### 🏡 Chore

- Bump deps ([883cbee](https://github.com/harlan-zw/nuxt-ai-ready/commit/883cbee))

#### ⚠️ Breaking Changes

- ⚠️  MIT module ([c4649c0](https://github.com/harlan-zw/nuxt-ai-ready/commit/c4649c0))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v1.0.3...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v1.0.3...main)

### 🩹 Fixes

- Allow sitemap v8 ([b3cffca](https://github.com/harlan-zw/nuxt-ai-ready/commit/b3cffca))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v1.0.2...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v1.0.2...main)

### 🏡 Chore

- Broken build ([c7feda2](https://github.com/harlan-zw/nuxt-ai-ready/commit/c7feda2))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v1.0.1...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v1.0.1...main)

### 🏡 Chore

- Bump deps ([6f79cb5](https://github.com/harlan-zw/nuxt-ai-ready/commit/6f79cb5))
- Bump deps ([b816c82](https://github.com/harlan-zw/nuxt-ai-ready/commit/b816c82))
- Sync ([6952abd](https://github.com/harlan-zw/nuxt-ai-ready/commit/6952abd))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v1.0.0...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v1.0.0...main)

### 💅 Refactors

- Inhherit nuxt seo pro license check ([e5372ad](https://github.com/harlan-zw/nuxt-ai-ready/commit/e5372ad))

### 🏡 Chore

- Sync ([dfd9779](https://github.com/harlan-zw/nuxt-ai-ready/commit/dfd9779))
- Build ([f9e17a1](https://github.com/harlan-zw/nuxt-ai-ready/commit/f9e17a1))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.12.1...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v0.12.1...main)

### 🚀 Enhancements

- ⚠️  Migrate to `mdream` v1 ([931e6ef](https://github.com/harlan-zw/nuxt-ai-ready/commit/931e6ef))
- Support optional sections in llms.txt ([#18](https://github.com/harlan-zw/nuxt-ai-ready/pull/18))
- Add pagination to MCP pages resource ([#17](https://github.com/harlan-zw/nuxt-ai-ready/pull/17))
- ⚠️  V1 breaking changes and quality improvements ([#15](https://github.com/harlan-zw/nuxt-ai-ready/pull/15))

### 🩹 Fixes

- **test:** Disable mcp-toolkit in test fixtures (h3 v2 incompatibility) ([b85366b](https://github.com/harlan-zw/nuxt-ai-ready/commit/b85366b))
- **test:** Update llms.txt expectations for new format, skip cloudflare WASM ([d31f698](https://github.com/harlan-zw/nuxt-ai-ready/commit/d31f698))
- Vary markdown cache by accept headers ([f513c08](https://github.com/harlan-zw/nuxt-ai-ready/commit/f513c08))

### 🏡 Chore

- Bump deps ([db4700b](https://github.com/harlan-zw/nuxt-ai-ready/commit/db4700b))
- Bump deps ([2740b06](https://github.com/harlan-zw/nuxt-ai-ready/commit/2740b06))
- Sync ([322e439](https://github.com/harlan-zw/nuxt-ai-ready/commit/322e439))
- V1 migration helpers ([a0f913b](https://github.com/harlan-zw/nuxt-ai-ready/commit/a0f913b))

#### ⚠️ Breaking Changes

- ⚠️  Migrate to `mdream` v1 ([931e6ef](https://github.com/harlan-zw/nuxt-ai-ready/commit/931e6ef))
- ⚠️  V1 breaking changes and quality improvements ([#15](https://github.com/harlan-zw/nuxt-ai-ready/pull/15))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.12.1...0.x

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v0.12.1...0.x)

### 🩹 Fixes

- Vary markdown cache by accept headers ([73ca6ae](https://github.com/harlan-zw/nuxt-ai-ready/commit/73ca6ae))

## v0.12.0...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v0.12.0...main)

### 🩹 Fixes

- Safer markdown serving logic ([428adea](https://github.com/harlan-zw/nuxt-ai-ready/commit/428adea))
- Broken prerendering for index.md ([3ff4cb9](https://github.com/harlan-zw/nuxt-ai-ready/commit/3ff4cb9))

### 🏡 Chore

- Bump and lint ([13e1b28](https://github.com/harlan-zw/nuxt-ai-ready/commit/13e1b28))
- Lint ([860113f](https://github.com/harlan-zw/nuxt-ai-ready/commit/860113f))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.11.0...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v0.11.0...main)

### 🚀 Enhancements

- Add Vercel Edge & Neon Postgres support with Drizzle ORM ([#11](https://github.com/harlan-zw/nuxt-ai-ready/pull/11))

### 📖 Documentation

- Add skilld agent skill snippet ([#13](https://github.com/harlan-zw/nuxt-ai-ready/pull/13))

### 🏡 Chore

- Release v0.11.0 ([97a91e7](https://github.com/harlan-zw/nuxt-ai-ready/commit/97a91e7))
- Sync ([e2f353e](https://github.com/harlan-zw/nuxt-ai-ready/commit/e2f353e))
- Test ([1cb12b1](https://github.com/harlan-zw/nuxt-ai-ready/commit/1cb12b1))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.11.0...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v0.11.0...main)

### 🚀 Enhancements

- Add Vercel Edge & Neon Postgres support with Drizzle ORM ([#11](https://github.com/harlan-zw/nuxt-ai-ready/pull/11))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.10.11...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v0.10.11...main)

### 🚀 Enhancements

- Implement proper database connection lifecycle and cleanup ([63b45e6](https://github.com/harlan-zw/nuxt-ai-ready/commit/63b45e6))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.10.10...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v0.10.10...main)

### 🚀 Enhancements

- **prerender:** Add concurrency option and use KB for file size logs ([9e178eb](https://github.com/harlan-zw/nuxt-ai-ready/commit/9e178eb))

### 🩹 Fixes

- **module:** Silence node:sqlite rollup warning in virtual module ([8e046f5](https://github.com/harlan-zw/nuxt-ai-ready/commit/8e046f5))

### 💅 Refactors

- **prerender:** Crawl sitemap entries in batches to improve performance ([a30b9ce](https://github.com/harlan-zw/nuxt-ai-ready/commit/a30b9ce))

### 🏡 Chore

- Bump deps ([5f9b51a](https://github.com/harlan-zw/nuxt-ai-ready/commit/5f9b51a))
- Broken type ([ad6183e](https://github.com/harlan-zw/nuxt-ai-ready/commit/ad6183e))
- Broken type ([214987e](https://github.com/harlan-zw/nuxt-ai-ready/commit/214987e))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.10.9...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v0.10.9...main)

### 🩹 Fixes

- **cloudflare-worker:** Not rechecking sitemap ([42619f4](https://github.com/harlan-zw/nuxt-ai-ready/commit/42619f4))

### 🏡 Chore

- Bump deps ([7dfa2e7](https://github.com/harlan-zw/nuxt-ai-ready/commit/7dfa2e7))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.10.8...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v0.10.8...main)

### 🩹 Fixes

- **cloudflare-worker:** Rework bulk work ([cce54ec](https://github.com/harlan-zw/nuxt-ai-ready/commit/cce54ec))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.10.7...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v0.10.7...main)

### 🩹 Fixes

- **cloudflare-workers:** Indexnow 500 error ([1950ed2](https://github.com/harlan-zw/nuxt-ai-ready/commit/1950ed2))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.10.6...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v0.10.6...main)

### 🩹 Fixes

- Maybe cron sitemap bug ([52668ec](https://github.com/harlan-zw/nuxt-ai-ready/commit/52668ec))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.10.5...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v0.10.5...main)

### 🩹 Fixes

- **cloudflare-workers:** Broken sitemap fetching ([5ae3c22](https://github.com/harlan-zw/nuxt-ai-ready/commit/5ae3c22))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.10.4...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v0.10.4...main)

### 🩹 Fixes

- Expose indexing status ([97fac9e](https://github.com/harlan-zw/nuxt-ai-ready/commit/97fac9e))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.10.3...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v0.10.3...main)

### 🔥 Performance

- Optimize cron ([e21f5ce](https://github.com/harlan-zw/nuxt-ai-ready/commit/e21f5ce))
- Optimize cron ([af45652](https://github.com/harlan-zw/nuxt-ai-ready/commit/af45652))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.10.2...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v0.10.2...main)

### 🔥 Performance

- Optimize cron ([0b35ba6](https://github.com/harlan-zw/nuxt-ai-ready/commit/0b35ba6))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.10.1...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v0.10.1...main)

### 🩹 Fixes

- Misc cron bugs ([075c5ce](https://github.com/harlan-zw/nuxt-ai-ready/commit/075c5ce))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.10.0...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v0.10.0...main)

### 🩹 Fixes

- Safer cron usage ([c446b77](https://github.com/harlan-zw/nuxt-ai-ready/commit/c446b77))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.9.4...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v0.9.4...main)

### 🚀 Enhancements

- `debugCron` ([394c2be](https://github.com/harlan-zw/nuxt-ai-ready/commit/394c2be))

### 🩹 Fixes

- Debug changed pages between builds ([9e1226b](https://github.com/harlan-zw/nuxt-ai-ready/commit/9e1226b))
- Better runtime debug logs ([e6c51ef](https://github.com/harlan-zw/nuxt-ai-ready/commit/e6c51ef))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.9.3...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v0.9.3...main)

### 🩹 Fixes

- Debug changed pages between builds ([41be12a](https://github.com/harlan-zw/nuxt-ai-ready/commit/41be12a))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.9.2...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v0.9.2...main)

### 🩹 Fixes

- **cloudflare-pages:** Disable nitro tasks ([b6c54f0](https://github.com/harlan-zw/nuxt-ai-ready/commit/b6c54f0))
- Module telementry ([8f0e3c2](https://github.com/harlan-zw/nuxt-ai-ready/commit/8f0e3c2))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.9.1...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v0.9.1...main)

### 🩹 Fixes

- Less dev noise ([adb389d](https://github.com/harlan-zw/nuxt-ai-ready/commit/adb389d))
- **cloudflare-pages:** Disable cron usage ([01acbae](https://github.com/harlan-zw/nuxt-ai-ready/commit/01acbae))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.9.0...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v0.9.0...main)

### 🩹 Fixes

- Use nuxt seo pro key as secret ([aac00ec](https://github.com/harlan-zw/nuxt-ai-ready/commit/aac00ec))
- Dev node:sql warning ([e72fe7b](https://github.com/harlan-zw/nuxt-ai-ready/commit/e72fe7b))
- **cloudflare:** Configure wrangler crons ([ebed74c](https://github.com/harlan-zw/nuxt-ai-ready/commit/ebed74c))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.8.2...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v0.8.2...main)

### 🚀 Enhancements

- ⚠️  Rename indexNowKey to indexNow with auto-generation ([0d6cb7b](https://github.com/harlan-zw/nuxt-ai-ready/commit/0d6cb7b))

#### ⚠️ Breaking Changes

- ⚠️  Rename indexNowKey to indexNow with auto-generation ([0d6cb7b](https://github.com/harlan-zw/nuxt-ai-ready/commit/0d6cb7b))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.8.1...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v0.8.1...main)

### 🚀 Enhancements

- **cli:** Add nuxt-ai-ready CLI for runtime management ([#10](https://github.com/harlan-zw/nuxt-ai-ready/pull/10))

### 🩹 Fixes

- Broken full URL resolving ([9f52168](https://github.com/harlan-zw/nuxt-ai-ready/commit/9f52168))

### 🏡 Chore

- Bump ([72e0b41](https://github.com/harlan-zw/nuxt-ai-ready/commit/72e0b41))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.8.0...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v0.8.0...main)

### 🏡 Chore

- Missing files ([8836b69](https://github.com/harlan-zw/nuxt-ai-ready/commit/8836b69))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.7.16...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v0.7.16...main)

### 🔥 Performance

- **indexnow:** Use waitUntil for background DB updates ([b7ca8b7](https://github.com/harlan-zw/nuxt-ai-ready/commit/b7ca8b7))

### 💅 Refactors

- **cloudflare:** Move staleness detection to cron for D1 reliability ([d1876ca](https://github.com/harlan-zw/nuxt-ai-ready/commit/d1876ca))

### 📖 Documentation

- Update IndexNow guide for static + runtime support ([#9](https://github.com/harlan-zw/nuxt-ai-ready/pull/9))

### 🏡 Chore

- Missing files ([720b0d7](https://github.com/harlan-zw/nuxt-ai-ready/commit/720b0d7))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.7.16

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v0.7.15...v0.7.16)

### 🚀 Enhancements

- Fallback to bing on IndexNow rate limit ([ea443ae](https://github.com/harlan-zw/nuxt-ai-ready/commit/ea443ae))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.7.15

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v0.7.14...v0.7.15)

### 🚀 Enhancements

- Add IndexNow submission log (debug mode only) ([f284722](https://github.com/harlan-zw/nuxt-ai-ready/commit/f284722))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.7.14

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v0.7.13...v0.7.14)

### 🚀 Enhancements

- Add exponential backoff for IndexNow rate limits ([ebcf51e](https://github.com/harlan-zw/nuxt-ai-ready/commit/ebcf51e))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.7.13

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v0.7.12...v0.7.13)

### 🩹 Fixes

- Indexnow key handler reading wrong config path ([5d5e4dd](https://github.com/harlan-zw/nuxt-ai-ready/commit/5d5e4dd))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.7.12

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v0.7.11...v0.7.12)

### ✅ Tests

- Add restore endpoint test ([8db4ab4](https://github.com/harlan-zw/nuxt-ai-ready/commit/8db4ab4))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.7.11

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v0.7.10...v0.7.11)

### 🩹 Fixes

- Register restore endpoint in module ([15f9130](https://github.com/harlan-zw/nuxt-ai-ready/commit/15f9130))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.7.10

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v0.7.9...v0.7.10)

### 🚀 Enhancements

- Add restore endpoint for force-restoring from dump ([d6780db](https://github.com/harlan-zw/nuxt-ai-ready/commit/d6780db))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.7.8...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v0.7.8...main)

### 🩹 Fixes

- Split type templates for proper build-time type resolution ([24c594d](https://github.com/harlan-zw/nuxt-ai-ready/commit/24c594d))
- Remove global DB caching to avoid async operations at global scope ([89bdcf9](https://github.com/harlan-zw/nuxt-ai-ready/commit/89bdcf9))
- Resolve cloudflare workers global scope async error ([3241517](https://github.com/harlan-zw/nuxt-ai-ready/commit/3241517))
- Remove global DB caching to avoid async operations at global scope ([#8](https://github.com/harlan-zw/nuxt-ai-ready/pull/8))
- Cron throwing error ([78c41a7](https://github.com/harlan-zw/nuxt-ai-ready/commit/78c41a7))
- Cron throwing error ([08deaa2](https://github.com/harlan-zw/nuxt-ai-ready/commit/08deaa2))

### 🏡 Chore

- Bump deps ([6823056](https://github.com/harlan-zw/nuxt-ai-ready/commit/6823056))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.7.7...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v0.7.7...main)

### 🩹 Fixes

- D1 binding resolution race condition ([ed70142](https://github.com/harlan-zw/nuxt-ai-ready/commit/ed70142))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.7.6...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v0.7.6...main)

### 🩹 Fixes

- D1 binding access for Cloudflare Workers ([dff81e0](https://github.com/harlan-zw/nuxt-ai-ready/commit/dff81e0))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.7.5...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v0.7.5...main)

### 🚀 Enhancements

- Split sqlite provider into node and bun ([51a13d9](https://github.com/harlan-zw/nuxt-ai-ready/commit/51a13d9))

### 💅 Refactors

- Separate database providers and use alias to load ([2f81d58](https://github.com/harlan-zw/nuxt-ai-ready/commit/2f81d58))

### 🌊 Types

- Add #ai-ready/db-provider virtual module declaration ([23e6661](https://github.com/harlan-zw/nuxt-ai-ready/commit/23e6661))

### 🏡 Chore

- Remove session context ([beb6621](https://github.com/harlan-zw/nuxt-ai-ready/commit/beb6621))
- Type check ([273e3a2](https://github.com/harlan-zw/nuxt-ai-ready/commit/273e3a2))
- Support `node-sqlite` ([10ae789](https://github.com/harlan-zw/nuxt-ai-ready/commit/10ae789))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.7.4...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v0.7.4...main)

### 🏡 Chore

- Still running in dev ([da7bc5e](https://github.com/harlan-zw/nuxt-ai-ready/commit/da7bc5e))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.7.3...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v0.7.3...main)

### 🩹 Fixes

- Disable cron in development ([dc6a6c9](https://github.com/harlan-zw/nuxt-ai-ready/commit/dc6a6c9))

### 🏡 Chore

- Bump ([aa86cf4](https://github.com/harlan-zw/nuxt-ai-ready/commit/aa86cf4))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.7.2...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v0.7.2...main)

### 🩹 Fixes

- **perf:** Memory optimizations ([a4654bd](https://github.com/harlan-zw/nuxt-ai-ready/commit/a4654bd))

### 🏡 Chore

- Sync documentation files ([cb11e3c](https://github.com/harlan-zw/nuxt-ai-ready/commit/cb11e3c))
- Sync ([662c227](https://github.com/harlan-zw/nuxt-ai-ready/commit/662c227))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.7.1...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v0.7.1...main)

### 🩹 Fixes

- Follow redirects do md ([7e34304](https://github.com/harlan-zw/nuxt-ai-ready/commit/7e34304))
- Debug mode ([1a6e37f](https://github.com/harlan-zw/nuxt-ai-ready/commit/1a6e37f))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.7.0...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v0.7.0...main)

### 🩹 Fixes

- Enable nitro tasks by default ([897b84a](https://github.com/harlan-zw/nuxt-ai-ready/commit/897b84a))
- Broken `/mcp` endpoint ([becef3b](https://github.com/harlan-zw/nuxt-ai-ready/commit/becef3b))

### 🏡 Chore

- Misisng ([c8d27b0](https://github.com/harlan-zw/nuxt-ai-ready/commit/c8d27b0))
- Sync ([7ad0cac](https://github.com/harlan-zw/nuxt-ai-ready/commit/7ad0cac))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.6.3...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v0.6.3...main)

### 🚀 Enhancements

- Sitemap-driven runtime indexing ([78a218f](https://github.com/harlan-zw/nuxt-ai-ready/commit/78a218f))
- Polling-based indexing system ([a060b0e](https://github.com/harlan-zw/nuxt-ai-ready/commit/a060b0e))
- Sitemap-driven runtime indexing ([#3](https://github.com/harlan-zw/nuxt-ai-ready/pull/3))
- Runtime sync improvements and API refinements ([#6](https://github.com/harlan-zw/nuxt-ai-ready/pull/6))
- IndexNow integration ([#7](https://github.com/harlan-zw/nuxt-ai-ready/pull/7))

### 🩹 Fixes

- Pass event to useDatabase for D1 compatibility ([c857012](https://github.com/harlan-zw/nuxt-ai-ready/commit/c857012))

### 💅 Refactors

- Extract shared indexing logic to indexPage utility ([ff778e7](https://github.com/harlan-zw/nuxt-ai-ready/commit/ff778e7))

### 🏡 Chore

- Lint ([8a15a6b](https://github.com/harlan-zw/nuxt-ai-ready/commit/8a15a6b))
- Sync ([ac198bb](https://github.com/harlan-zw/nuxt-ai-ready/commit/ac198bb))
- Sync ([6787749](https://github.com/harlan-zw/nuxt-ai-ready/commit/6787749))
- Sync ([17cdd82](https://github.com/harlan-zw/nuxt-ai-ready/commit/17cdd82))
- Sync ([f8fc6b8](https://github.com/harlan-zw/nuxt-ai-ready/commit/f8fc6b8))
- Sync ([ad66f2d](https://github.com/harlan-zw/nuxt-ai-ready/commit/ad66f2d))
- Sync ([c4ed89a](https://github.com/harlan-zw/nuxt-ai-ready/commit/c4ed89a))
- Sync ([1249cfc](https://github.com/harlan-zw/nuxt-ai-ready/commit/1249cfc))
- Sync ([023510b](https://github.com/harlan-zw/nuxt-ai-ready/commit/023510b))
- Sync ([a4c3c87](https://github.com/harlan-zw/nuxt-ai-ready/commit/a4c3c87))
- Sync ([001f82e](https://github.com/harlan-zw/nuxt-ai-ready/commit/001f82e))
- Sync ([9ace929](https://github.com/harlan-zw/nuxt-ai-ready/commit/9ace929))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.6.2...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v0.6.2...main)

### 🩹 Fixes

- Avoid runtime indexing during prerender ([fa9b714](https://github.com/harlan-zw/nuxt-ai-ready/commit/fa9b714))

### 🏡 Chore

- Sync ([cec489c](https://github.com/harlan-zw/nuxt-ai-ready/commit/cec489c))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.5.3...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v0.5.3...main)

### 🚀 Enhancements

- Runtime indexing ([67d7ea5](https://github.com/harlan-zw/nuxt-ai-ready/commit/67d7ea5))
- Keyword extraction ([9ec7ad4](https://github.com/harlan-zw/nuxt-ai-ready/commit/9ec7ad4))
- ⚠️  Migrate to SQLite with FTS5 full-text search ([#2](https://github.com/harlan-zw/nuxt-ai-ready/pull/2))

### 🩹 Fixes

- `search_pages_fuzzy` -> search headings also ([57309a6](https://github.com/harlan-zw/nuxt-ai-ready/commit/57309a6))
- Use `ai_ready_` prefix on db tables ([2ed7a61](https://github.com/harlan-zw/nuxt-ai-ready/commit/2ed7a61))

### 🏡 Chore

- Sync ([e2e595c](https://github.com/harlan-zw/nuxt-ai-ready/commit/e2e595c))
- Broken link ([bf1409f](https://github.com/harlan-zw/nuxt-ai-ready/commit/bf1409f))
- Missing files ([63558b9](https://github.com/harlan-zw/nuxt-ai-ready/commit/63558b9))
- Release v0.6.1 ([de45025](https://github.com/harlan-zw/nuxt-ai-ready/commit/de45025))

#### ⚠️ Breaking Changes

- ⚠️  Migrate to SQLite with FTS5 full-text search ([#2](https://github.com/harlan-zw/nuxt-ai-ready/pull/2))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.6.0...feat/sqlite-fts5-database

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v0.6.0...feat/sqlite-fts5-database)

### 🩹 Fixes

- Use `ai_ready_` prefix on db tables ([11fd2ea](https://github.com/harlan-zw/nuxt-ai-ready/commit/11fd2ea))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.5.3...feat/sqlite-fts5-database

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v0.5.3...feat/sqlite-fts5-database)

### 🚀 Enhancements

- Runtime indexing ([67d7ea5](https://github.com/harlan-zw/nuxt-ai-ready/commit/67d7ea5))
- Keyword extraction ([9ec7ad4](https://github.com/harlan-zw/nuxt-ai-ready/commit/9ec7ad4))
- Migrate to SQLite/db0 with FTS5 full-text search ([734c9a7](https://github.com/harlan-zw/nuxt-ai-ready/commit/734c9a7))

### 🩹 Fixes

- `search_pages_fuzzy` -> search headings also ([57309a6](https://github.com/harlan-zw/nuxt-ai-ready/commit/57309a6))

### 📖 Documentation

- Add Cloudflare D1 deployment guide ([7af3895](https://github.com/harlan-zw/nuxt-ai-ready/commit/7af3895))
- Update installation and cloudflare guides ([38842b5](https://github.com/harlan-zw/nuxt-ai-ready/commit/38842b5))

### 🏡 Chore

- Sync ([e2e595c](https://github.com/harlan-zw/nuxt-ai-ready/commit/e2e595c))
- Broken link ([bf1409f](https://github.com/harlan-zw/nuxt-ai-ready/commit/bf1409f))
- Missing files ([63558b9](https://github.com/harlan-zw/nuxt-ai-ready/commit/63558b9))
- Remove accidentally committed files ([71f4827](https://github.com/harlan-zw/nuxt-ai-ready/commit/71f4827))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.5.2...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v0.5.2...main)

### 🩹 Fixes

- Barrel exports for easier custom mcp usage ([c9600be](https://github.com/harlan-zw/nuxt-ai-ready/commit/c9600be))

### 🏡 Chore

- Bump deps ([42864b0](https://github.com/harlan-zw/nuxt-ai-ready/commit/42864b0))
- Broken build ([94ea752](https://github.com/harlan-zw/nuxt-ai-ready/commit/94ea752))
- Broken build ([aa3867a](https://github.com/harlan-zw/nuxt-ai-ready/commit/aa3867a))
- Dedupe ([d17798c](https://github.com/harlan-zw/nuxt-ai-ready/commit/d17798c))
- Dedupe ([abe6cbd](https://github.com/harlan-zw/nuxt-ai-ready/commit/abe6cbd))
- Cache ci ([083c9f4](https://github.com/harlan-zw/nuxt-ai-ready/commit/083c9f4))
- Bump ([3faa863](https://github.com/harlan-zw/nuxt-ai-ready/commit/3faa863))
- Fix h3 ([ba8a7d3](https://github.com/harlan-zw/nuxt-ai-ready/commit/ba8a7d3))
- Fix h3 ([93700c3](https://github.com/harlan-zw/nuxt-ai-ready/commit/93700c3))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.4.2...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v0.4.2...main)

### 🩹 Fixes

- Less permissive md serving ([76cbfb4](https://github.com/harlan-zw/nuxt-ai-ready/commit/76cbfb4))
- Infinite redirect ([0fe5d6d](https://github.com/harlan-zw/nuxt-ai-ready/commit/0fe5d6d))

### 🏡 Chore

- Bump ([a7673d6](https://github.com/harlan-zw/nuxt-ai-ready/commit/a7673d6))
- Tests ([9af8599](https://github.com/harlan-zw/nuxt-ai-ready/commit/9af8599))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.4.1...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v0.4.1...main)

### 🩹 Fixes

- Ignore routes that had errors ([7834bd8](https://github.com/harlan-zw/nuxt-ai-ready/commit/7834bd8))
- Nicer grouping of pages ([6821d9b](https://github.com/harlan-zw/nuxt-ai-ready/commit/6821d9b))

### 🏡 Chore

- Tests ([e74da99](https://github.com/harlan-zw/nuxt-ai-ready/commit/e74da99))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.4.0...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v0.4.0...main)

### 🩹 Fixes

- Broken types for mcptoolkit < 5.0 ([9a28ea1](https://github.com/harlan-zw/nuxt-ai-ready/commit/9a28ea1))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.3.8...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v0.3.8...main)

### 🩹 Fixes

- Nice debug output ([c0c4bd3](https://github.com/harlan-zw/nuxt-ai-ready/commit/c0c4bd3))
- Memory improvements ([b2cca2f](https://github.com/harlan-zw/nuxt-ai-ready/commit/b2cca2f))
- ⚠️  Rework module ([2535042](https://github.com/harlan-zw/nuxt-ai-ready/commit/2535042))
- Better error handling ([e0adb1c](https://github.com/harlan-zw/nuxt-ai-ready/commit/e0adb1c))

### 🏡 Chore

- Lint ([298ee78](https://github.com/harlan-zw/nuxt-ai-ready/commit/298ee78))
- Sync ([539bab2](https://github.com/harlan-zw/nuxt-ai-ready/commit/539bab2))
- Sync ([7abccba](https://github.com/harlan-zw/nuxt-ai-ready/commit/7abccba))
- Remove log ([0712a86](https://github.com/harlan-zw/nuxt-ai-ready/commit/0712a86))
- Bump ([969fc75](https://github.com/harlan-zw/nuxt-ai-ready/commit/969fc75))
- Tests ([f282d26](https://github.com/harlan-zw/nuxt-ai-ready/commit/f282d26))

#### ⚠️ Breaking Changes

- ⚠️  Rework module ([2535042](https://github.com/harlan-zw/nuxt-ai-ready/commit/2535042))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.3.7...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v0.3.7...main)

### 🩹 Fixes

- **mcp:** Wrong description ([c9b21f0](https://github.com/harlan-zw/nuxt-ai-ready/commit/c9b21f0))
- **md:** Avoid stripping markdown on non-chunked content ([4b73a09](https://github.com/harlan-zw/nuxt-ai-ready/commit/4b73a09))
- **md:** Broken encoding headers ([94fff9d](https://github.com/harlan-zw/nuxt-ai-ready/commit/94fff9d))

### 🏡 Chore

- Bump ([0b10b87](https://github.com/harlan-zw/nuxt-ai-ready/commit/0b10b87))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.3.6...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v0.3.6...main)

### 🩹 Fixes

- Check nuxt seo pro license ([c774d17](https://github.com/harlan-zw/nuxt-ai-ready/commit/c774d17))

### 🏡 Chore

- Skip test license checks ([34d6f59](https://github.com/harlan-zw/nuxt-ai-ready/commit/34d6f59))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.3.5...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v0.3.5...main)

### 🏡 Chore

- Types ([bac106d](https://github.com/harlan-zw/nuxt-ai-ready/commit/bac106d))
- Bump deps ([e4a9c71](https://github.com/harlan-zw/nuxt-ai-ready/commit/e4a9c71))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.3.4...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v0.3.4...main)

### 🩹 Fixes

- Whitespace ([0ef82a8](https://github.com/harlan-zw/nuxt-ai-ready/commit/0ef82a8))
- **mcp:** Responses are hanging ([30a0aeb](https://github.com/harlan-zw/nuxt-ai-ready/commit/30a0aeb))

### 🏡 Chore

- Broken test ([41e5bed](https://github.com/harlan-zw/nuxt-ai-ready/commit/41e5bed))
- Lint ([45c3c5f](https://github.com/harlan-zw/nuxt-ai-ready/commit/45c3c5f))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.3.3...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v0.3.3...main)

### 🏡 Chore

- Bump ([caf71d8](https://github.com/harlan-zw/nuxt-ai-ready/commit/caf71d8))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.3.2...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v0.3.2...main)

### 🩹 Fixes

- Bump chunk size ([e667e9b](https://github.com/harlan-zw/nuxt-ai-ready/commit/e667e9b))
- Markdown conversion race condition ([20c6a84](https://github.com/harlan-zw/nuxt-ai-ready/commit/20c6a84))

### 🏡 Chore

- Bump ([8443623](https://github.com/harlan-zw/nuxt-ai-ready/commit/8443623))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.3.1...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v0.3.1...main)

### 🩹 Fixes

- Route matching ([f8a76c6](https://github.com/harlan-zw/nuxt-ai-ready/commit/f8a76c6))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.3.0...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v0.3.0...main)

### 🩹 Fixes

- Improved mcp compatibility ([af3aba4](https://github.com/harlan-zw/nuxt-ai-ready/commit/af3aba4))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.2.4...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v0.2.4...main)

### 🚀 Enhancements

- Content timestamps ([#1](https://github.com/harlan-zw/nuxt-ai-ready/pull/1))

### 🏡 Chore

- Lint ([9464d65](https://github.com/harlan-zw/nuxt-ai-ready/commit/9464d65))
- Missing files ([8c5fff3](https://github.com/harlan-zw/nuxt-ai-ready/commit/8c5fff3))
- Typecheck ([b7d6b9b](https://github.com/harlan-zw/nuxt-ai-ready/commit/b7d6b9b))
- Unstorage ([0fdbcbd](https://github.com/harlan-zw/nuxt-ai-ready/commit/0fdbcbd))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.2.3...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v0.2.3...main)

### 🏡 Chore

- Bump deps ([b8390f9](https://github.com/harlan-zw/nuxt-ai-ready/commit/b8390f9))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.2.2...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v0.2.2...main)

### 🩹 Fixes

- Broken utf8 encoding ([f376ac3](https://github.com/harlan-zw/nuxt-ai-ready/commit/f376ac3))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.2.1...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v0.2.1...main)

### 🏡 Chore

- Typecheck ([7ede7c1](https://github.com/harlan-zw/nuxt-ai-ready/commit/7ede7c1))
- Typecheck ([ebb81ea](https://github.com/harlan-zw/nuxt-ai-ready/commit/ebb81ea))
- Bump deps ([a65e259](https://github.com/harlan-zw/nuxt-ai-ready/commit/a65e259))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.2.0...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v0.2.0...main)

### 🩹 Fixes

- Add `/llms.txt` and `/llms-full.txt` routes to avoid 404 ([e0b3971](https://github.com/harlan-zw/nuxt-ai-ready/commit/e0b3971))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.1.5...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v0.1.5...main)

### 🏡 Chore

- Progress ([a5795f1](https://github.com/harlan-zw/nuxt-ai-ready/commit/a5795f1))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.1.4...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v0.1.4...main)

### 🩹 Fixes

- Maybe fix cloudflare fetch ([a2a0507](https://github.com/harlan-zw/nuxt-ai-ready/commit/a2a0507))

### 🏡 Chore

- Bump deps ([9c367d0](https://github.com/harlan-zw/nuxt-ai-ready/commit/9c367d0))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.1.3...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v0.1.3...main)

### 🏡 Chore

- Edge case testing ([7276ac3](https://github.com/harlan-zw/nuxt-ai-ready/commit/7276ac3))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.1.2...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v0.1.2...main)

### 🩹 Fixes

- **perf:** Avoid double handling markdown ([3a8af10](https://github.com/harlan-zw/nuxt-ai-ready/commit/3a8af10))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.1.1...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v0.1.1...main)

### 🏡 Chore

- Missing files ([c5f4585](https://github.com/harlan-zw/nuxt-ai-ready/commit/c5f4585))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.1.0...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v0.1.0...main)

### 🩹 Fixes

- **perf:** Stream llms.txt generation ([5e2fc6e](https://github.com/harlan-zw/nuxt-ai-ready/commit/5e2fc6e))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.0.3...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v0.0.3...main)

### 🚀 Enhancements

- `contentSignal` module config ([edb4580](https://github.com/harlan-zw/nuxt-ai-ready/commit/edb4580))

### 🏡 Chore

- Broken import ([ac80dd8](https://github.com/harlan-zw/nuxt-ai-ready/commit/ac80dd8))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.0.2...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v0.0.2...main)

### 🩹 Fixes

- Fallback when sitemap module is missing ([e5e57f3](https://github.com/harlan-zw/nuxt-ai-ready/commit/e5e57f3))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v0.0.1...main

[compare changes](https://github.com/harlan-zw/nuxt-ai-ready/compare/v0.0.1...main)

### 🩹 Fixes

- Llms.txt util export ([99e2b77](https://github.com/harlan-zw/nuxt-ai-ready/commit/99e2b77))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## ...main


### 🏡 Chore

- Ci ([20e2e7b](https://github.com/harlan-zw/nuxt-ai-ready/commit/20e2e7b))
- Ci ([51ceab1](https://github.com/harlan-zw/nuxt-ai-ready/commit/51ceab1))
- Ci ([41ab380](https://github.com/harlan-zw/nuxt-ai-ready/commit/41ab380))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

