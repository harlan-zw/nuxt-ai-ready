import type { H3Event } from 'h3'
import type { AiReadyDatabaseEvent as RuntimeDatabaseEvent } from '../../src/runtime'
import type { AiReadyDatabaseEvent } from '../../src/runtime/server'
import { expectTypeOf } from 'vitest'
import { countPages, searchPages } from '../../src/runtime/server'

expectTypeOf<H3Event>().toMatchTypeOf<AiReadyDatabaseEvent>()
expectTypeOf<AiReadyDatabaseEvent>().toEqualTypeOf<RuntimeDatabaseEvent>()
expectTypeOf(searchPages).parameter(0).toEqualTypeOf<AiReadyDatabaseEvent | undefined>()
expectTypeOf(countPages).parameter(0).toEqualTypeOf<AiReadyDatabaseEvent | undefined>()
