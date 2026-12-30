const STORE_KEY = 'exit-register-records'

function pad(value: number) {
  return String(value).padStart(2, '0')
}

export function nowText() {
  const date = new Date()
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

function readRecords() {
  try {
    return JSON.parse(localStorage.getItem(STORE_KEY) || '[]')
  } catch {
    return []
  }
}

function writeRecords(list: any[]) {
  localStorage.setItem(STORE_KEY, JSON.stringify(list))
}

export async function createRecord(payload: any) {
  const record = {
    id: `${Date.now()}`,
    driverName: String(payload?.driverName ?? '').trim(),
    phone: String(payload?.phone ?? '').trim(),
    plateNo: String(payload?.plateNo ?? '').trim(),
    netWeight: Number(payload?.netWeight),
    exitTime: String(payload?.exitTime ?? '').trim() || nowText(),
  }
  const list = readRecords()
  list.unshift(record)
  writeRecords(list)
  return { data: record }
}

export async function getRecordsByPhone(phone: string) {
  const list = readRecords().filter((item: any) => item.phone === phone)
  return { data: list }
}

const exportColumns = [
  { header: '司机姓名', key: 'driverName', width: 16 },
  { header: '手机号', key: 'phone', width: 16 },
  { header: '车牌号', key: 'plateNo', width: 14 },
  { header: '净重', key: 'netWeight', width: 12 },
  { header: '出场时间', key: 'exitTime', width: 22 },
]

export async function exportRecords() {
  const list = readRecords()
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
  link.download = '出厂登记.xlsx'
  link.click()
  URL.revokeObjectURL(url)
  return true
}

export function getRegisterUrl() {
  return {
    data: {
      url: import.meta.env.VITE_REGISTER_URL || `${location.origin}${location.pathname}#/register`,
    },
  }
}
