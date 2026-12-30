const STORE_KEY = 'exit-register-records'

function pad(value: number) {
  return String(value).padStart(2, '0')
}

function nowText() {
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
    exitTime: nowText(),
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

export function getRegisterUrl() {
  return {
    data: {
      url: import.meta.env.VITE_REGISTER_URL || `${location.origin}${location.pathname}#/register`,
    },
  }
}
