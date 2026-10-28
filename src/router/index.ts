import { createRouter, createWebHistory } from 'vue-router'

import Harmonograph from '@/views/Harmonograph.vue'
import PageNotFound from '@/views/404.vue'

const routes = [
  {
    path: "/",
    component: Harmonograph
  },
  {
    path: '/:pathMatch(.*)*',
    component: PageNotFound
  },
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: routes,
})

export default router
