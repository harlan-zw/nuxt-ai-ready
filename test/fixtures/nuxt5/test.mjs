import assert from 'node:assert/strict'
import { spawn, spawnSync } from 'node:child_process'
import { setTimeout as delay } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import { stripVTControlCharacters } from 'node:util'
import { verifyCatalogDiscovery } from '../../helpers/catalog-discovery.ts'
import { verifyNegotiationCache } from '../../helpers/negotiation-cache.ts'

const nuxtCli = fileURLToPath(new URL('./bin/nuxt.mjs', import.meta.resolve('nuxt/package.json')))
const build = spawnSync(process.execPath, [nuxtCli, 'build'], {
  cwd: import.meta.dirname,
  encoding: 'utf8',
})
if (build.error)
  throw build.error
process.stdout.write(build.stdout)
process.stderr.write(build.stderr)
assert.equal(build.status, 0, 'Nuxt build failed')
const routeRuleWarnings = stripVTControlCharacters(`${build.stdout}\n${build.stderr}`)
  .split('\n')
  .filter(line => /NUXT_B4029|rules: (?:compiler: )?preMerge/.test(line))
assert.deepEqual(routeRuleWarnings, [])

const server = spawn(process.execPath, ['.output/server/index.mjs'], {
  cwd: import.meta.dirname,
  env: {
    ...process.env,
    HOST: '127.0.0.1',
    PORT: '0',
  },
  stdio: ['ignore', 'pipe', 'inherit'],
})

let output = ''
server.stdout.setEncoding('utf8')
server.stdout.on('data', chunk => output += chunk)

async function waitForServer() {
  for (let attempt = 0; attempt < 100; attempt++) {
    const match = output.match(/Listening on:? (http:\/\/[^/]+)\//)
    if (match)
      return match[1]
    if (server.exitCode !== null)
      throw new Error(`Nuxt 5 server exited with code ${server.exitCode}`)
    await delay(50)
  }
  throw new Error('Timed out waiting for Nuxt 5 server')
}

try {
  const origin = await waitForServer()
  await verifyCatalogDiscovery(origin)
  await verifyNegotiationCache(origin)
  const readDocument = async (name) => {
    const response = await fetch(`${origin}/api/documents/${name}`)
    assert.equal(response.status, 200)
    return response.text()
  }
  assert.notEqual(await readDocument('live.md'), await readDocument('live.md'), 'A dynamic Markdown endpoint must skip inherited caching')
  assert.notEqual(await readDocument('live.md/'), await readDocument('live.md/'), 'Markdown with a trailing slash must skip inherited caching')
  assert.notEqual(await readDocument('live.MD'), await readDocument('live.MD'), 'A case-insensitive router must skip inherited Markdown caching')
  assert.notEqual(await readDocument('live%2Emd'), await readDocument('live%2Emd'), 'A normalized Markdown extension must skip inherited caching')
  assert.notEqual(await readDocument('rewritten.md'), await readDocument('rewritten.md'), 'Cache bypass must use the original request path')
  assert.equal(await readDocument('cached.md'), await readDocument('cached.md'), 'An explicit Markdown cache rule must still apply')
  const protectedMarkdown = await fetch(`${origin}/cache/protected.md`)
  if (protectedMarkdown.status !== 403)
    throw new Error(`Markdown must preserve application access checks: ${protectedMarkdown.status}`)
  const response = await fetch(`${origin}/api/compat`)
  if (!response.ok)
    throw new Error(`Compatibility endpoint returned ${response.status}`)
  const result = await response.json()
  if (result.marker !== 'nuxt-5')
    throw new Error(`Unexpected compatibility marker: ${JSON.stringify(result)}`)
  if (result.requestContextMarker !== 'nuxt-5-context')
    throw new Error(`Unexpected request context marker: ${JSON.stringify(result)}`)

  const htmlResponse = await fetch(origin)
  const html = await htmlResponse.text()
  if (!html.includes('id="alias-app">false'))
    throw new Error('The app alias did not render its value')

  const markdownResponse = await fetch(`${origin}/index.md`)
  if (markdownResponse.headers.get('content-signal') !== 'ai-train=no')
    throw new Error('Prerendered Markdown must preserve its source Content-Signal policy')
  if (!markdownResponse.ok)
    throw new Error(`Markdown endpoint returned ${markdownResponse.status}`)
  const markdown = await markdownResponse.text()
  if (!markdown.includes('# Nuxt 5 compatibility'))
    throw new Error(`Unexpected markdown response: ${markdown}`)

  const negotiatedResponse = await fetch(`${origin}/prebuilt`, {
    headers: { accept: 'text/markdown' },
    redirect: 'manual',
  })
  if (negotiatedResponse.status !== 307)
    throw new Error(`Negotiated Markdown returned ${negotiatedResponse.status}`)
  if (negotiatedResponse.headers.get('location') !== '/prebuilt.md')
    throw new Error(`Unexpected Markdown redirect: ${negotiatedResponse.headers.get('location')}`)
}
finally {
  server.kill('SIGTERM')
  await new Promise(resolve => server.once('exit', resolve))
}
