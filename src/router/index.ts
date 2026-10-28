import { createRouter, createWebHistory } from 'vue-router'

import Login from '@/views/auth/Login.vue'
import Registration from '@/views/auth/Registration.vue'
import Password_change from '@/views/auth/PasswordChange.vue'
import Products from '@/views/products/Products.vue'
import Product from '@/views/products/Product.vue'
import User from '@/views/User.vue'
import Categories from '@/views/Categories.vue'
import PageNotFound from '@/views/404.vue'
import Auth from '@/views/auth/Auth.vue'

const routes = [
  {
    path: "/auth",
    component: Auth,
    children:[
      {
        path: "login",
        component: Login
      },
      {
        path: "register",
        component: Registration
      },
      {
        path: "reset",
        component: Password_change
      },
    ]
  },
  
  {
    path: "/products",
    component: Products,
    children:[
      {
          path: "/products/:id",
          component: Product,
          props: true
      }
    ], 
    alias: "/"
  },
  {
    path: "/user",
    component: User
  },
  {
    path: "/categories",
    component: Categories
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
