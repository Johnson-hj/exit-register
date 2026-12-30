<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'

const route = useRoute()
const title = computed(() => String(route.meta.title ?? ''))
</script>

<template>
  <van-nav-bar
    fixed
    placeholder
    :title="title"
  />
</template>

<style scoped></style>
