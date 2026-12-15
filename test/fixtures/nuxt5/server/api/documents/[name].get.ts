import { defineEventHandler } from 'nuxt/server'

export default defineEventHandler(() => crypto.randomUUID())
