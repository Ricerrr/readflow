<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(defineProps<{ value?: number; showLabel?: boolean }>(), {
  value: 0,
  showLabel: true,
})

const percent = computed(() => {
  const n = Number(props.value) || 0
  return Math.max(0, Math.min(100, n))
})
</script>

<template>
  <div class="w-full">
    <div class="h-2 w-full overflow-hidden rounded-full bg-gray-100">
      <div
        class="h-full rounded-full bg-brand-500 transition-all duration-300"
        :style="{ width: `${percent}%` }"
        :data-progress="percent"
      />
    </div>
    <span v-if="showLabel" class="mt-1 block text-xs text-gray-500">{{ percent }}%</span>
  </div>
</template>
