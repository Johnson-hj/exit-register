const exportColumns = [
  { header: '司机姓名', key: 'driverName', width: 16 },
  { header: '手机号', key: 'phone', width: 16 },
  { header: '车牌号', key: 'plateNo', width: 14 },
  { header: '净重', key: 'netWeight', width: 12 },
  { header: '出场时间', key: 'exitTime', width: 22 },
]

function pad(value: number) {
  return String(value).padStart(2, '0')
}

export function nowText() {
  const date = new Date()
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

function apiBase() {
  return String(import.meta.env.VITE_API_BASE || '/api').replace(/\/$/, '')
}

async function request(url: string, options?: RequestInit) {
  const res = await fetch(url, options)
  const data = await res.json()
  if (!res.ok) throw new Error(data?.message || '请求失败')
  return data
}

function queryText(query: any) {
  const params = new URLSearchParams()
  if (query?.mode) params.set('mode', query.mode)
  if (query?.day) params.set('day', query.day)
  if (query?.month) params.set('month', query.month)
  if (query?.start) params.set('start', query.start)
  if (query?.end) params.set('end', query.end)
  if (query?.driverName) params.set('driverName', query.driverName)
  const text = params.toString()
  return text ? `?${text}` : ''
}

function exportFileName(query: any) {
  if (query?.mode === 'day') return `出厂登记-${query.day}.xlsx`
  if (query?.mode === 'month') return `出厂登记-${query.month}.xlsx`
  if (query?.mode === 'range') return `出厂登记-${query.start}至${query.end}.xlsx`
  return '出厂登记.xlsx'
}

export async function createRecord(payload: any) {
  return request(`${apiBase()}/records`, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain' },
    body: JSON.stringify(payload),
  })
}

export async function updateRecord(payload: any) {
  return request(`${apiBase()}/records/update`, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain' },
    body: JSON.stringify(payload),
  })
}

export async function deleteRecord(payload: any) {
  return request(`${apiBase()}/records/delete`, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain' },
    body: JSON.stringify(payload),
  })
}

export async function getRecords(query?: any) {
  return request(`${apiBase()}/records${queryText(query)}`)
}

export async function getSummary(query?: any) {
  return request(`${apiBase()}/summary${queryText(query)}`)
}

export async function exportRecords(query?: any) {
  const res = await getRecords(query)
  const list = res?.data ?? []
  if (!list.length) return false

  const ExcelJS = (await import('exceljs')).default
  const workbook = new ExcelJS.Workbook()
  const sheet = workbook.addWorksheet('出厂登记')
  sheet.columns = exportColumns
  list.forEach((item: any) => {
    sheet.addRow({
      driverName: item.driverName,
      phone: item.phone,
      plateNo: item.plateNo,
      netWeight: item.netWeight,
      exitTime: item.exitTime,
    })
  })

  const buffer = await workbook.xlsx.writeBuffer()
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = exportFileName(query)
  link.click()
  URL.revokeObjectURL(url)
  return true
}

export async function loginByPassword(payload: any) {
  return request(`${apiBase()}/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain' },
    body: JSON.stringify(payload),
  })
}

export async function changePassword(payload: any) {
  return request(`${apiBase()}/password`, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain' },
    body: JSON.stringify(payload),
  })
}

export async function getDrivers() {
  return request(`${apiBase()}/drivers`)
}

export async function createDriver(payload: any) {
  return request(`${apiBase()}/drivers`, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain' },
    body: JSON.stringify(payload),
  })
}

export async function updateDriver(payload: any) {
  return request(`${apiBase()}/drivers/update`, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain' },
    body: JSON.stringify(payload),
  })
}

export async function deleteDriver(payload: any) {
  return request(`${apiBase()}/drivers/delete`, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain' },
    body: JSON.stringify(payload),
  })
}

export async function resetDriverPassword(payload: any) {
  return request(`${apiBase()}/drivers/reset-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain' },
    body: JSON.stringify(payload),
  })
}

export function getRegisterUrl() {
  return {
    data: {
      url: import.meta.env.VITE_REGISTER_URL || `${location.origin}${location.pathname}#/register`,
    },
  }
}
