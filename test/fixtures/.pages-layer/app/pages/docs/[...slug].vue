<script lang="ts" setup>
import { computed } from 'vue'
import { useRoute, useSeoMeta } from '#imports'

const path = useRoute().path

const mdPath = computed(() => {
  return `${path}.md`
})

useSeoMeta({
  title: `Docs - ${path}`,
})
</script>

<template>
  <div>
    <p>{{ mdPath }}</p>
    <NuxtLink :to="mdPath">
      {{ mdPath }}
    </NuxtLink>
  </div>
</template>
