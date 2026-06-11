import { createRouter, createWebHistory } from 'vue-router'
import DragAndDropView from '@/views/DragandDrop.vue'
import EinkaufslisteView from '@/views/Einkaufsliste.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'home',
      component: DragAndDropView,
    },
    {
      path:'/einkaufsliste',
      name:'einkaufsliste',
      component: EinkaufslisteView
    },
  ],
})

export default router
