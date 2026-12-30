/**
 * 企业微信认证配置
 *
 * VITE_WEWORK_ENABLED: 是否启用
 * VITE_WEWORK_CORP_ID: 企业 ID
 * VITE_WEWORK_AGENT_ID: 应用 AgentId
 * VITE_WEWORK_REDIRECT_URI: 回调地址（需在企微后台配置）
 */

export function getWeWorkConfig() {
  const enabled = import.meta.env.VITE_WEWORK_ENABLED === 'true'
  const corpId = import.meta.env.VITE_WEWORK_CORP_ID || ''
  const agentId = import.meta.env.VITE_WEWORK_AGENT_ID || ''
  const redirectUri = import.meta.env.VITE_WEWORK_REDIRECT_URI || ''

  // 与 huanyu-mobile 一致的企微 OAuth2.0 授权地址
  const authUrl = `https://open.weixin.qq.com/connect/oauth2/authorize?appid=${corpId}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=code&scope=snsapi_userinfo&state=STATE#wechat_redirect`

  return {
    enabled,
    corpId,
    agentId,
    redirectUri,
    authUrl,
  }
}

export function isWeWorkAuthEnabled() {
  return import.meta.env.VITE_WEWORK_ENABLED === 'true'
}

export const WEWORK_CONSTANTS = {
  CALLBACK_ROUTE_NAME: 'wework-callback',
  CALLBACK_ROUTE_PATH: '/wework-callback',
  HOME_PATH: '/index',
  LOGIN_PATH: '/login',
  CODE_STORAGE_KEY: 'wework_auth_code',
}
