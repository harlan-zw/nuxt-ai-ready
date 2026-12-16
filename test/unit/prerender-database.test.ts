import { once } from 'node:events'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Worker } from 'node:worker_threads'
import { describe, expect, it, vi } from 'vitest'
import { createPrerenderDatabase } from '../../src/prerender'

vi.mock('nuxtseo-shared/prerender', () => ({
  createPrerenderFetch: () => { throw new Error('The database test does not initialize a prerender app.') },
}))

describe('prerender database', () => {
  it('indexes a page when another connection briefly holds the write lock', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'nuxt-ai-ready-'))
    const path = join(directory, 'index.sqlite')
    const db = await createPrerenderDatabase(path)
    const writer = new Worker(`
      const { parentPort, workerData } = require('node:worker_threads')
      const { DatabaseSync } = require('node:sqlite')
      const db = new DatabaseSync(workerData)
      db.exec('CREATE TABLE pages (route TEXT); BEGIN IMMEDIATE')
      parentPort.postMessage('locked')
      parentPort.once('message', () => setTimeout(() => {
        db.exec('COMMIT')
        db.close()
      }, 100))
    `, { eval: true, workerData: path })

    try {
      await once(writer, 'message')
      writer.postMessage('release')
      await db.exec('INSERT INTO pages VALUES (?)', ['/export'])
      expect(await db.first('SELECT route FROM pages')).toEqual({ route: '/export' })
    }
    finally {
      await writer.terminate()
      await db.close?.()
      await rm(directory, { recursive: true, force: true })
    }
  })

  it('uses native node:sqlite when Node supports it', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'nuxt-ai-ready-'))
    const db = await createPrerenderDatabase(join(directory, 'index.sqlite'))

    await db.exec('CREATE TABLE proof (value TEXT NOT NULL)')
    await db.exec('INSERT INTO proof (value) VALUES (?)', ['native'])

    expect(await db.first<{ value: string }>('SELECT value FROM proof')).toEqual({ value: 'native' })
    await db.close?.()
  })

  it('opens without per-statement fsync', async () => {
    // Every page insert runs as its own implicit transaction. At the default
    // `synchronous = FULL` that is one fsync per page, which dominated the
    // prerender indexer. The build database is rebuilt every build, so the
    // durability it buys is worth nothing.
    const directory = await mkdtemp(join(tmpdir(), 'nuxt-ai-ready-'))
    const db = await createPrerenderDatabase(join(directory, 'index.sqlite'))

    expect(await db.first<{ synchronous: number }>('PRAGMA synchronous')).toEqual({ synchronous: 0 })
    await db.close?.()
  })
})
