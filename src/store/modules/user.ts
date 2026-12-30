import { defineStore } from 'pinia'
import { ref } from 'vue'
import { logoutApi } from '@/api/user'
import { removeToken } from '@/utils/token'
import router from '@/router'

export const useUserStore = defineStore('user', () => {
  const userInfo = ref<any>(null)

  function setUserInfo(data: any) {
    userInfo.value = data
  }

  function getUserInfoByKey(key: string) {
    return userInfo.value?.[key]
  }

  function clearUserInfo() {
    userInfo.value = null
  }

  async function logout() {
    logoutApi().catch(() => undefined)
    removeToken()
    clearUserInfo()
    await router.replace({ name: 'login' })
  }

  return {
    userInfo,
    setUserInfo,
    getUserInfoByKey,
    clearUserInfo,
    logout,
  }
})
