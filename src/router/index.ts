import {
  createRouter,
  createWebHashHistory,
} from 'vue-router'
import { useCachedViewStore } from '@/store/modules/cached-view'
import { getLogin, isAdmin, isLijun } from '@/utils/login'
import setPageTitle from '@/utils/set-page-title'
import routes from './routes'

const router = createRouter({
  history: createWebHashHistory(),
  routes,
})

router.beforeEach((to, _from, next) => {
  useCachedViewStore().addCachedView(to)
  setPageTitle(to.meta.title)
  const user = getLogin()
  if (to.name === 'Login') {
    if (!user) {
      next()
      return
    }
    next(isAdmin(user) ? '/summary' : '/register')
    return
  }
  if (!user) {
    next({ name: 'Login', query: { redirect: to.fullPath } })
    return
  }
  if (to.name === 'Summary' && !isAdmin(user)) {
    next('/records')
    return
  }
  if (to.name === 'Drivers' && !isLijun(user)) {
    next('/summary')
    return
  }
  if ((to.name === 'Register' || to.name === 'Records') && isAdmin(user)) {
    next('/summary')
    return
  }
  next()
})

export default router
