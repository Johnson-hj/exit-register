import type { AxiosError, AxiosInstance, AxiosRequestConfig, AxiosResponse, InternalAxiosRequestConfig } from 'axios'
import Axios from 'axios'
import { showFailToast } from 'vant'
import serviceName from '@/api/service'
import { ContentTypeEnum, ResultEnum } from '@/enums/request-enum'
import { base64Encode } from '@/utils/crypto'
import { getToken, removeToken } from '@/utils/token'
import NProgress from '../progress'
import 'vant/es/toast/style'

const CLIENT_ID = import.meta.env.VITE_CLIENT_ID || 'sonep-client'

type RequestConfig = AxiosRequestConfig & {
  serviceName?: keyof typeof serviceName
}

// 默认 axios 实例请求配置
const configDefault: AxiosRequestConfig = {
  headers: {
    'Content-Type': ContentTypeEnum.JSON,
  },
  timeout: 0,
  baseURL: import.meta.env.VITE_BASE_API,
  data: {},
}

const HTTP_ERROR_MAP: Record<number, string> = {
  400: '请求错误',
  401: '未授权，请登录',
  403: '拒绝访问',
  404: '请求地址出错',
  408: '请求超时',
  500: '服务器内部错误',
  501: '服务未实现',
  502: '网关错误',
  503: '服务不可用',
  504: '网关超时',
  505: 'HTTP版本不受支持',
}

const axiosInstance: AxiosInstance = Axios.create(configDefault)

function resolveUrl(url: string, config?: RequestConfig) {
  const next: RequestConfig = { ...config }
  if (next.serviceName) {
    const prefix = serviceName[next.serviceName] || ''
    const path = url.startsWith('/') ? url : `/${url}`
    url = prefix + path
    delete next.serviceName
  }
  return { url, config: next }
}

axiosInstance.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    NProgress.start()
    const url = config.url || ''
    if (!url.endsWith('/oauth/token')) {
      const rawToken = getToken()
      if (rawToken) {
        const token = base64Encode(`${CLIENT_ID}:${rawToken}`)
        config.headers.set('Sonep-Token', token)
        config.headers.set('Authorization', `Bearer ${token}`)
      }
    }
    return config
  },
  (error: AxiosError) => {
    showFailToast(error.message)
    return Promise.reject(error)
  },
)

axiosInstance.interceptors.response.use(
  (response: AxiosResponse) => {
    NProgress.done()
    const res = response.data
    if (res && typeof res === 'object' && res.code === ResultEnum.SUCCESS) {
      return res.result
    }
    if (res && typeof res === 'object' && (res.success === false || (res.status && res.status !== 200))) {
      if (res.status === 408 || res.status === 401) {
        removeToken()
        const hash = window.location.hash || ''
        if (!hash.includes('/login')) {
          window.location.hash = '#/login'
        }
      }
      showFailToast(res.message || '请求失败')
      return Promise.reject(res)
    }
    return res
  },
  (error: AxiosError) => {
    NProgress.done()
    if (Axios.isCancel(error)) {
      return Promise.reject(error)
    }
    const status = error.response?.status
    if (status === 401) {
      removeToken()
      window.location.hash = '#/login'
    }
    const message = (status && HTTP_ERROR_MAP[status]) || '网络连接故障'
    showFailToast(message)
    return Promise.reject(error)
  },
)

export const http = {
  get<T = any>(url: string, config?: RequestConfig): Promise<T> {
    const resolved = resolveUrl(url, config)
    return axiosInstance.get(resolved.url, resolved.config)
  },
  post<T = any>(url: string, data?: any, config?: RequestConfig): Promise<T> {
    const resolved = resolveUrl(url, config)
    return axiosInstance.post(resolved.url, data, resolved.config)
  },
  put<T = any>(url: string, data?: any, config?: RequestConfig): Promise<T> {
    const resolved = resolveUrl(url, config)
    return axiosInstance.put(resolved.url, data, resolved.config)
  },
  delete<T = any>(url: string, config?: RequestConfig): Promise<T> {
    const resolved = resolveUrl(url, config)
    return axiosInstance.delete(resolved.url, resolved.config)
  },
  request<T = any>(config: RequestConfig): Promise<T> {
    if (config.url && config.serviceName) {
      const resolved = resolveUrl(config.url, config)
      return axiosInstance.request({ ...resolved.config, url: resolved.url })
    }
    return axiosInstance.request(config)
  },
  requestWithCancel<T = any>(config: RequestConfig) {
    const controller = new AbortController()
    let finalConfig: RequestConfig = {
      ...config,
      signal: controller.signal,
    }
    if (finalConfig.url && finalConfig.serviceName) {
      const resolved = resolveUrl(finalConfig.url, finalConfig)
      finalConfig = { ...resolved.config, url: resolved.url }
    }
    return {
      promise: axiosInstance.request<any, T>(finalConfig),
      cancel: () => controller.abort(),
    }
  },
}
