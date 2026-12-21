<script setup lang="ts">
defineProps<{ title?: string; description?: string; icon?: string }>()
</script>

<template>
  <div class="flex flex-col items-center justify-center rounded-xl border border-dashed border-gray-300 bg-white py-16 text-center">
    <div class="mb-3 text-5xl">{{ icon || '📭' }}</div>
    <h3 class="text-base font-semibold text-gray-700">{{ title || '暂无数据' }}</h3>
    <p v-if="description" class="mt-1 max-w-sm text-sm text-gray-400">{{ description }}</p>
    <div class="mt-4"><slot /></div>
  </div>
</template>
