<script setup lang="ts">
import { createError } from '#imports'

throw createError({
  statusCode: 500,
  statusMessage: 'Intentional fixture render failure',
})
</script>

<template>
  <div />
</template>
