/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_BASE_API: string
  readonly VITE_PUBLIC_PATH?: string
  readonly VITE_REGISTER_URL?: string
  readonly VITE_API_BASE?: string
  readonly VITE_CLIENT_ID?: string
  readonly VITE_WECOM_AUTO_INIT?: string
  readonly VITE_WECOM_CONFIG_API?: string
  readonly VITE_WECOM_JSSDK_URL?: string
  readonly VITE_WECOM_JSSDK_FALLBACK_URL?: string
  readonly VITE_WEWORK_ENABLED?: string
  readonly VITE_WEWORK_CORP_ID?: string
  readonly VITE_WEWORK_AGENT_ID?: string
  readonly VITE_WEWORK_REDIRECT_URI?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

interface Window {
  wx?: any
  jWeixin?: any
}
