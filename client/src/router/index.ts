import { createRouter, createWebHistory } from 'vue-router'
import { useUserStore } from '../stores/user'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/login', name: 'login', component: () => import('../views/Login.vue'), meta: { public: true } },
    { path: '/', name: 'home', component: () => import('../views/Home.vue') },
    { path: '/books/new', name: 'book-new', component: () => import('../views/BookForm.vue') },
    { path: '/books/:id', name: 'book-detail', component: () => import('../views/BookDetail.vue'), props: true },
    { path: '/books/:id/read', name: 'reader', component: () => import('../views/Reader.vue'), props: true, meta: { immersive: true } },
    { path: '/books/:id/edit', name: 'book-edit', component: () => import('../views/BookForm.vue'), props: true },
    { path: '/stats', name: 'stats', component: () => import('../views/Stats.vue') },
    { path: '/:pathMatch(.*)*', name: 'not-found', component: () => import('../views/NotFound.vue') },
  ],
})

router.beforeEach((to) => {
  const { token } = useUserStore()
  if (!token && to.path !== '/login') return '/login'
  if (token && to.path === '/login') return '/'
})

export default router
