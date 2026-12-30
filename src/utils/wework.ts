/**
 * 企业微信认证
 * 1. 跳转授权页拿 code
 * 2. 用 code 调后端换 token
 * 3. 拉取用户信息完成登录
 */

import { showFailToast } from 'vant'
import { getUserInfoApi } from '@/api/user'
import { getWeWorkConfig, WEWORK_CONSTANTS, isWeWorkAuthEnabled } from '@/config/wework'
import { useUserStore } from '@/store/modules/user'
import { http } from '@/utils/http'
import { setToken } from '@/utils/token'
import 'vant/es/toast/style'

/** 跳转企微授权页 */
export function redirectToWeWorkAuth() {
  const config = getWeWorkConfig()
  if (!config.enabled) {
    console.warn('企业微信认证未启用')
    return
  }
  if (!config.corpId || !config.redirectUri) {
    console.warn('企业微信配置不完整：请检查 CORP_ID / REDIRECT_URI')
    return
  }
  window.location.href = config.authUrl
}

/**
 * 从 URL 取企微回调 code
 * hash 路由下企微常把 ?code= 拼在 hash 前面，两边都查
 */
export function checkWeWorkCallback(): { code: string } | null {
  const searchParams = new URLSearchParams(window.location.search)
  const codeFromSearch = searchParams.get('code')
  if (codeFromSearch) {
    return { code: codeFromSearch }
  }

  const hash = window.location.hash || ''
  const qIndex = hash.indexOf('?')
  if (qIndex >= 0) {
    const hashParams = new URLSearchParams(hash.slice(qIndex + 1))
    const codeFromHash = hashParams.get('code')
    if (codeFromHash) {
      return { code: codeFromHash }
    }
  }

  return null
}

/** 清除 URL 中的 code/state，不刷新页面 */
export function clearWeWorkCallbackParams() {
  const url = new URL(window.location.href)
  url.searchParams.delete('code')
  url.searchParams.delete('state')

  if (url.hash.includes('?')) {
    const [hashPath, hashQuery = ''] = url.hash.split('?')
    const hashParams = new URLSearchParams(hashQuery)
    hashParams.delete('code')
    hashParams.delete('state')
    const nextQuery = hashParams.toString()
    url.hash = nextQuery ? `${hashPath}?${nextQuery}` : hashPath
  }

  window.history.replaceState({}, '', url.toString())
}

/** 用 code 换 token */
async function exchangeCodeForToken(code: string): Promise<any> {
  return http.get('/wechatMeeting/login', {
    params: { code },
  })
}

/** 处理企微回调：换 token + 拉用户信息 */
export async function handleWeWorkCallback(code: string): Promise<boolean> {
  try {
    const res: any = await exchangeCodeForToken(code)

    if (res?.data?.errorCount) {
      showFailToast(res.message || '企业微信登录失败')
      return false
    }

    if (res?.success === false) {
      showFailToast(res.message || '企业微信登录失败')
      return false
    }

    if (res?.value) {
      setToken(res.value)
    }

    const userRes: any = await getUserInfoApi()
    useUserStore().setUserInfo(userRes?.data)
    return true
  }
  catch (error) {
    console.error('企业微信认证失败:', error)
    return false
  }
}

export function getAuthRedirectPath() {
  return WEWORK_CONSTANTS.HOME_PATH
}

export { isWeWorkAuthEnabled }
