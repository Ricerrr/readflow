<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import NavBar from './components/NavBar.vue'
import { useUserStore } from './stores/user'

const user = useUserStore()
const route = useRoute()
const immersive = computed(() => route.meta.immersive === true)
</script>

<template>
  <NavBar v-if="user.token && !immersive" />
  <main :class="immersive ? '' : 'mx-auto max-w-6xl px-4 pb-12'">
    <RouterView />
  </main>
</template>
