import type { NuxtApp, ObjectPlugin } from 'nuxt/app'
import type { WebMcpRegisterOptions, WebMcpTool } from '../../src/runtime/webmcp'
import { loadOptions } from 'nitropack'
import { afterEach, expect, it, vi } from 'vitest'
import plugin from '../../src/runtime/app/plugins/webmcp.client'
import { setWebMcpDefaults } from '../../src/runtime/app/webmcp-config'
import { resolveSiteToolsConfig, resolveWebMcpConfig } from '../../src/utils/webmcp'

const runtime = vi.hoisted(() => ({
  app: { baseURL: '/' },
  public: {},
}))

vi.mock('nuxt/app', () => ({
  defineNuxtPlugin: (definition: ObjectPlugin) => definition.setup,
  useRuntimeConfig: () => runtime,
}))

afterEach(() => {
  setWebMcpDefaults({})
  vi.unstubAllGlobals()
})

it.each([
  { shared: undefined },
  {
    shared: ['https://agent.example.com'],
  },
])('preserves tool access after Nitro processes shared origins $shared', async ({ shared }) => {
  const custom = ['https://reader.example.com']
  const tools = resolveSiteToolsConfig({
    searchPages: {
      webmcp: { exposedTo: [] },
    },
    getPageMarkdown: {
      webmcp: { exposedTo: custom },
    },
  })
  const options = shared
    ? { exposedTo: shared }
    : true
  const result = resolveWebMcpConfig(options, tools.config)
  if (result._tag !== 'Enabled')
    throw new Error('WebMCP must be enabled for this test.')

  const { runtimeConfig } = await loadOptions({
    runtimeConfig: {
      public: {
        'nuxt-ai-ready': { webmcp: result.config },
      },
    },
  })
  runtime.public = runtimeConfig.public
  const registered = new Map<string, string[]>()
  const modelContext = {
    async registerTool(tool: WebMcpTool, { exposedTo = [] }: WebMcpRegisterOptions) {
      if (!Array.isArray(exposedTo))
        throw new TypeError('Expected a sequence of origins.')
      registered.set(tool.name, exposedTo)
    },
  }
  vi.stubGlobal('document', { modelContext })
  const hooks = new Map<string, () => Promise<void>>()
  const app = {
    hook: (name: string, callback: () => Promise<void>) => hooks.set(name, callback),
    callHook: vi.fn(),
  }
  await plugin(app as unknown as NuxtApp)
  await hooks.get('app:created')!()

  expect(registered.get('list_pages')).toEqual(shared ?? [])
  expect(registered.get('search_pages')).toEqual([])
  expect(registered.get('get_page_markdown')).toEqual(custom)
})
