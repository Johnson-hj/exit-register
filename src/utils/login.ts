const key = 'exit-login'

export function getLogin() {
  const raw = localStorage.getItem(key)
  if (!raw)
    return null
  try {
    return JSON.parse(raw)
  }
  catch {
    return null
  }
}

export function setLogin(user: any) {
  localStorage.setItem(key, JSON.stringify(user))
}

export function clearLogin() {
  localStorage.removeItem(key)
}

export function isAdmin(user?: any) {
  const name = String(user?.name || '')
  return name === 'admin' || name === '李骏' || name === '会计'
}

export function isLijun(user?: any) {
  return String(user?.name || '') === '李骏'
}
