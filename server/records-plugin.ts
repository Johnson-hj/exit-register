import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import type { IncomingMessage, ServerResponse } from 'node:http'
import type { Plugin } from 'vite'

const dataFile = path.resolve(process.cwd(), 'data/records.json')

type RecordItem = {
  id?: string
  driverName?: string
  phone?: string
  plateNo?: string
  netWeight?: number
  exitTime?: string
}

function readRecords(): RecordItem[] {
  if (!fs.existsSync(dataFile)) return []
  const raw = fs.readFileSync(dataFile, 'utf-8')
  if (!raw.trim()) return []
  return JSON.parse(raw)
}

function writeRecords(list: RecordItem[]) {
  fs.mkdirSync(path.dirname(dataFile), { recursive: true })
  fs.writeFileSync(dataFile, JSON.stringify(list, null, 2))
}

function readBody(req: IncomingMessage) {
  return new Promise<any>((resolve, reject) => {
    let raw = ''
    req.on('data', chunk => {
      raw += chunk
    })
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {})
      } catch (error) {
        reject(error)
      }
    })
    req.on('error', reject)
  })
}

function sendJson(res: ServerResponse, status: number, data: any) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.end(JSON.stringify(data))
}

function pad(value: number) {
  return String(value).padStart(2, '0')
}

function nowText() {
  const date = new Date()
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

function lanIp() {
  const nets = os.networkInterfaces()
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      const family = String(net.family)
      if ((family === 'IPv4' || family === '4') && !net.internal) return net.address
    }
  }
  return '127.0.0.1'
}

function registerUrl(req: IncomingMessage) {
  const host = String(req.headers.host || '')
  const port = host.includes(':') ? host.split(':')[1] : '5174'
  return `http://${lanIp()}:${port}/#/register`
}

function validate(body: any) {
  const driverName = String(body?.driverName ?? '').trim()
  const phone = String(body?.phone ?? '').trim()
  const plateNo = String(body?.plateNo ?? '').trim()
  const netWeight = Number(body?.netWeight)

  if (!driverName) return '请输入司机姓名'
  if (!/^1\d{10}$/.test(phone)) return '请输入11位手机号'
  if (!plateNo) return '请输入车牌号'
  if (!Number.isFinite(netWeight) || netWeight <= 0) return '净重须为大于0的数字'
  return ''
}

async function handleRecords(req: IncomingMessage, res: ServerResponse) {
  const url = new URL(req.url || '', 'http://localhost')

  if (req.method === 'GET') {
    const phone = String(url.searchParams.get('phone') ?? '').trim()
    if (!/^1\d{10}$/.test(phone)) {
      sendJson(res, 400, { message: '请输入11位手机号' })
      return
    }
    const list = readRecords().filter(item => item.phone === phone)
    sendJson(res, 200, { data: list })
    return
  }

  if (req.method === 'POST') {
    const body = await readBody(req)
    const message = validate(body)
    if (message) {
      sendJson(res, 400, { message })
      return
    }

    const record: RecordItem = {
      id: `${Date.now()}`,
      driverName: String(body.driverName).trim(),
      phone: String(body.phone).trim(),
      plateNo: String(body.plateNo).trim(),
      netWeight: Number(body.netWeight),
      exitTime: nowText(),
    }
    const list = readRecords()
    list.unshift(record)
    writeRecords(list)
    sendJson(res, 200, { data: record })
    return
  }

  sendJson(res, 405, { message: '不支持的请求' })
}

function attach(middlewares: { use: (fn: any) => void }) {
  middlewares.use(async (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    if (req.url?.startsWith('/api/register-url')) {
      sendJson(res, 200, { data: { url: registerUrl(req) } })
      return
    }
    if (!req.url?.startsWith('/api/records')) {
      next()
      return
    }
    try {
      await handleRecords(req, res)
    } catch {
      sendJson(res, 500, { message: '服务异常' })
    }
  })
}

export function recordsPlugin(): Plugin {
  return {
    name: 'records-plugin',
    configureServer(server) {
      attach(server.middlewares)
    },
    configurePreviewServer(server) {
      attach(server.middlewares)
    },
  }
}
