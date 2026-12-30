import { http } from '@/utils/http'

export interface WeComJsConfig {
  corpId: string
  timestamp: number
  nonceStr: string
  signature: string
  jsApiList: string[]
  openTagList?: string[]
}

export interface WeComAgentConfig {
  corpId: string
  agentId: string
  timestamp: number
  nonceStr: string
  signature: string
  jsApiList: string[]
}

export interface WeComConfigApiResult {
  config: WeComJsConfig
  agentConfig?: WeComAgentConfig
}

export interface WeComInitOptions {
  debug?: boolean
  configApi?: string
  jsApiList?: string[]
  openTagList?: string[]
  agentJsApiList?: string[]
  sdkUrls?: string[]
  timeoutMs?: number
}

export interface WeComInitResult {
  inWeCom: boolean
  configured: boolean
  agentConfigured: boolean
  wx: any | null
}

const DEFAULT_SDK_URLS = [
  import.meta.env.VITE_WECOM_JSSDK_URL || 'https://res.wx.qq.com/open/js/jweixin-1.2.0.js',
  import.meta.env.VITE_WECOM_JSSDK_FALLBACK_URL || 'https://open.work.weixin.qq.com/wwopen/js/jwxwork-1.0.0.js',
].filter(Boolean)

let sdkLoadedPromise: Promise<void> | null = null

export function isWeCom() {
  const ua = navigator.userAgent.toLowerCase()
  return ua.includes('wxwork')
}

function getWx() {
  return window.wx ?? (window as any).jWeixin ?? null
}

function loadScript(src: string) {
  return new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${src}"]`)
    if (existing?.dataset.loaded === 'true') {
      resolve()
      return
    }

    const script = existing ?? document.createElement('script')
    script.src = src
    script.async = true
    script.dataset.loaded = 'false'
    script.onload = () => {
      script.dataset.loaded = 'true'
      resolve()
    }
    script.onerror = () => reject(new Error(`加载企业微信 JS-SDK 失败：${src}`))
    if (!existing) {
      document.head.appendChild(script)
    }
  })
}

async function ensureSdkLoaded(sdkUrls: string[]) {
  if (getWx()) {
    return
  }
  if (!sdkLoadedPromise) {
    sdkLoadedPromise = (async () => {
      let lastError: unknown
      for (const url of sdkUrls) {
        try {
          await loadScript(url)
          if (getWx()) {
            return
          }
        }
        catch (err) {
          lastError = err
        }
      }
      throw lastError ?? new Error('加载企业微信 JS-SDK 失败')
    })()
  }
  await sdkLoadedPromise
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number, name: string) {
  return new Promise<T>((resolve, reject) => {
    const timer = window.setTimeout(() => reject(new Error(`${name} 超时`)), timeoutMs)
    promise.then(
      (val) => {
        window.clearTimeout(timer)
        resolve(val)
      },
      (err) => {
        window.clearTimeout(timer)
        reject(err)
      },
    )
  })
}

function waitWxReady(timeoutMs: number) {
  return withTimeout(
    new Promise<void>((resolve, reject) => {
      const wx = getWx()
      if (!wx) {
        reject(new Error('企业微信 JS-SDK 未加载'))
        return
      }
      wx.ready(() => resolve())
      wx.error((err: any) => reject(err))
    }),
    timeoutMs,
    'wx.config',
  )
}

function waitAgentReady(timeoutMs: number) {
  return withTimeout(
    new Promise<void>((resolve, reject) => {
      const wx = getWx()
      if (!wx?.agentConfig) {
        resolve()
        return
      }
      wx.agentConfig({
        success: () => resolve(),
        fail: (err: any) => reject(err),
      })
    }),
    timeoutMs,
    'wx.agentConfig',
  )
}

function getCurrentUrlForSign() {
  return window.location.href.split('#')[0]
}

async function fetchWeComConfig(configApi: string, jsApiList: string[], openTagList?: string[], agentJsApiList?: string[]) {
  const url = getCurrentUrlForSign()
  const result = await http.get<WeComConfigApiResult>(configApi, {
    params: {
      url,
      jsApiList: jsApiList.join(','),
      openTagList: openTagList?.join(','),
      agentJsApiList: agentJsApiList?.join(','),
    },
  })
  return result
}

export async function initWeCom(options: WeComInitOptions = {}): Promise<WeComInitResult> {
  const inWeCom = isWeCom()
  if (!inWeCom) {
    return {
      inWeCom,
      configured: false,
      agentConfigured: false,
      wx: null,
    }
  }

  const configApi = options.configApi || import.meta.env.VITE_WECOM_CONFIG_API || '/wecom/jssdk/config'
  const timeoutMs = options.timeoutMs ?? 12000
  const jsApiList = options.jsApiList?.length ? options.jsApiList : ['checkJsApi']
  const agentJsApiList = options.agentJsApiList?.length ? options.agentJsApiList : jsApiList

  await ensureSdkLoaded(options.sdkUrls?.length ? options.sdkUrls : DEFAULT_SDK_URLS)

  const wx = getWx()
  if (!wx) {
    return {
      inWeCom,
      configured: false,
      agentConfigured: false,
      wx: null,
    }
  }

  const { config, agentConfig } = await fetchWeComConfig(
    configApi,
    jsApiList,
    options.openTagList,
    agentJsApiList,
  )

  wx.config({
    debug: Boolean(options.debug),
    beta: true,
    appId: config.corpId,
    timestamp: config.timestamp,
    nonceStr: config.nonceStr,
    signature: config.signature,
    jsApiList: config.jsApiList?.length ? config.jsApiList : jsApiList,
    openTagList: config.openTagList ?? options.openTagList,
  })

  await waitWxReady(timeoutMs)

  let agentConfigured = false
  if (agentConfig) {
    wx.agentConfig({
      corpid: agentConfig.corpId,
      agentid: agentConfig.agentId,
      timestamp: agentConfig.timestamp,
      nonceStr: agentConfig.nonceStr,
      signature: agentConfig.signature,
      jsApiList: agentConfig.jsApiList?.length ? agentConfig.jsApiList : agentJsApiList,
      success: () => {
        agentConfigured = true
      },
      fail: () => {
        agentConfigured = false
      },
    })
    await waitAgentReady(timeoutMs)
  }

  return {
    inWeCom,
    configured: true,
    agentConfigured,
    wx,
  }
}

export function wxInvoke<T = any>(method: string, params: Record<string, any> = {}) {
  const wx = getWx()
  if (!wx?.invoke) {
    return Promise.reject(new Error('当前环境不支持 wx.invoke（请在企业微信内打开）'))
  }
  return new Promise<T>((resolve, reject) => {
    wx.invoke(method, params, (res: any) => {
      const errMsg: string = String(res?.err_msg ?? '')
      if (errMsg.endsWith(':ok') || errMsg === 'ok') {
        resolve(res)
      }
      else {
        reject(res)
      }
    })
  })
}

export async function autoInitWeCom() {
  if (import.meta.env.VITE_WECOM_AUTO_INIT !== 'true') {
    return
  }
  await initWeCom()
}
