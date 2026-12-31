import type { RouteRecordRaw } from 'vue-router'
import Layout from '@/layout/index.vue'

const routes: Array<RouteRecordRaw> = [
  {
    path: '/',
    name: 'root',
    component: Layout,
    redirect: { name: 'Register' },
    children: [
      {
        path: 'login',
        name: 'Login',
        component: () => import('@/views/login/index.vue'),
        meta: {
          title: '登录',
          noCache: true,
        },
      },
      {
        path: 'register',
        name: 'Register',
        component: () => import('@/views/register/index.vue'),
        meta: {
          title: '出厂登记',
          noCache: true,
        },
      },
      {
        path: 'records',
        name: 'Records',
        component: () => import('@/views/records/index.vue'),
        meta: {
          title: '我的登记',
          noCache: true,
        },
      },
      {
        path: 'summary',
        name: 'Summary',
        component: () => import('@/views/summary/index.vue'),
        meta: {
          title: '汇总',
          noCache: true,
        },
      },
      {
        path: 'drivers',
        name: 'Drivers',
        component: () => import('@/views/drivers/index.vue'),
        meta: {
          title: '司机账号',
          noCache: true,
        },
      },
      // {
      //   path: 'qr',
      //   name: 'Qr',
      //   component: () => import('@/views/qr/index.vue'),
      //   meta: {
      //     title: '厂区登记码',
      //     noCache: true,
      //   },
      // },
    ],
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'NotFound',
    component: () => import('@/views/404.vue'),
    meta: {
      title: '页面未找到',
      noCache: true,
    },
  },
]

export default routes
