import type { RouteLocationNormalized } from 'vue-router'

export const useCachedViewStore = defineStore('cached-view', () => {
  const cachedViewSet = ref(new Set<string>())
  const cachedViewList = ref<string[]>([])

  function addCachedView(view: RouteLocationNormalized) {
    const name = view.name as string
    if (view?.meta?.noCache) {
      delCachedView(view)
      return
    }
    if (cachedViewSet.value.has(name))
      return
    cachedViewSet.value.add(name)
    cachedViewList.value.push(name)
  }

  function delCachedView(view: RouteLocationNormalized) {
    const name = view.name as string
    cachedViewSet.value.delete(name)
    const index = cachedViewList.value.indexOf(name)
    if (index > -1) {
      cachedViewList.value.splice(index, 1)
    }
  }

  function delAllCachedViews() {
    cachedViewSet.value.clear()
    cachedViewList.value = []
  }

  return {
    cachedViewSet,
    cachedViewList,
    addCachedView,
    delCachedView,
    delAllCachedViews,
  }
})
