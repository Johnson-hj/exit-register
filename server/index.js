import crypto from 'node:crypto'
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dataFile = path.resolve(root, 'data/records.json')
const passwordFile = path.resolve(root, 'data/passwords.json')
const distDir = path.resolve(root, 'dist')
const port = Number(process.env.PORT || 5175)
const initPassword = '1Csnt@test.com'

function hashPassword(text) {
  return crypto.createHash('sha256').update(String(text)).digest('hex')
}

function readPasswords() {
  if (!fs.existsSync(passwordFile)) return {}
  const raw = fs.readFileSync(passwordFile, 'utf-8')
  if (!raw.trim()) return {}
  return JSON.parse(raw)
}

function writePasswords(data) {
  fs.mkdirSync(path.dirname(passwordFile), { recursive: true })
  fs.writeFileSync(passwordFile, JSON.stringify(data, null, 2))
}

function currentPasswordHash(name) {
  const data = readPasswords()
  return data[name] || hashPassword(initPassword)
}

function readRecords() {
  if (!fs.existsSync(dataFile)) return []
  const raw = fs.readFileSync(dataFile, 'utf-8')
  if (!raw.trim()) return []
  return JSON.parse(raw)
}

function writeRecords(list) {
  fs.mkdirSync(path.dirname(dataFile), { recursive: true })
  fs.writeFileSync(dataFile, JSON.stringify(list, null, 2))
}

function sendJson(res, status, data) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type')
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS')
  res.end(JSON.stringify(data))
}

function readBody(req) {
  return new Promise((resolve, reject) => {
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

function recordDate(item) {
  return String(item?.exitTime ?? '').slice(0, 10)
}

function matchQuery(item, query) {
  const date = recordDate(item)
  if (!date) return false
  if (query.mode === 'day') return date === query.day
  if (query.mode === 'month') return date.slice(0, 7) === query.month
  if (query.mode === 'range') return date >= query.start && date <= query.end
  return true
}

function filterRecords(query) {
  return readRecords().filter((item) => {
    if (query.driverName && item.driverName !== query.driverName) return false
    return matchQuery(item, query)
  })
}

function buildSummary(list) {
  const drivers = []
  list.forEach((item) => {
    const found = drivers.find(row => row.driverName === item.driverName && row.phone === item.phone)
    if (found) {
      found.count += 1
      found.netWeight += Number(item.netWeight) || 0
    } else {
      drivers.push({
        driverName: item.driverName,
        phone: item.phone,
        count: 1,
        netWeight: Number(item.netWeight) || 0,
      })
    }
  })
  return {
    count: list.length,
    netWeight: list.reduce((sum, item) => sum + (Number(item.netWeight) || 0), 0),
    drivers,
  }
}

function validate(body) {
  const driverName = String(body?.driverName ?? '').trim()
  const phone = String(body?.phone ?? '').trim()
  const plateNo = String(body?.plateNo ?? '').trim()
  const netWeight = Number(body?.netWeight)
  const exitTime = String(body?.exitTime ?? '').trim()
  if (!driverName) return '请输入司机姓名'
  if (!/^1\d{10}$/.test(phone)) return '请输入11位手机号'
  if (!plateNo) return '请输入车牌号'
  if (!Number.isFinite(netWeight) || netWeight <= 0) return '净重须为大于0的数字'
  if (!/^\d+(\.\d{1,4})?$/.test(String(body?.netWeight ?? '').trim())) return '净重最多四位小数'
  if (!exitTime) return '请输入出场时间'
  return ''
}

function queryFromUrl(url) {
  return {
    mode: String(url.searchParams.get('mode') ?? ''),
    day: String(url.searchParams.get('day') ?? ''),
    month: String(url.searchParams.get('month') ?? ''),
    start: String(url.searchParams.get('start') ?? ''),
    end: String(url.searchParams.get('end') ?? ''),
    driverName: String(url.searchParams.get('driverName') ?? ''),
  }
}

function contentType(filePath) {
  if (filePath.endsWith('.html')) return 'text/html; charset=utf-8'
  if (filePath.endsWith('.js')) return 'application/javascript; charset=utf-8'
  if (filePath.endsWith('.css')) return 'text/css; charset=utf-8'
  if (filePath.endsWith('.json')) return 'application/json; charset=utf-8'
  if (filePath.endsWith('.svg')) return 'image/svg+xml'
  if (filePath.endsWith('.png')) return 'image/png'
  if (filePath.endsWith('.ico')) return 'image/x-icon'
  return 'application/octet-stream'
}

function serveStatic(req, res) {
  const url = new URL(req.url || '/', 'http://localhost')
  let filePath = path.join(distDir, url.pathname === '/' ? 'index.html' : url.pathname)
  if (!filePath.startsWith(distDir)) {
    res.statusCode = 403
    res.end('forbidden')
    return
  }
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(distDir, 'index.html')
  }
  if (!fs.existsSync(filePath)) {
    res.statusCode = 404
    res.end('not found')
    return
  }
  res.statusCode = 200
  res.setHeader('Content-Type', contentType(filePath))
  fs.createReadStream(filePath).pipe(res)
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    sendJson(res, 200, { ok: true })
    return
  }

  const url = new URL(req.url || '/', 'http://localhost')

  try {
    if (url.pathname === '/api/login' && req.method === 'POST') {
      const body = await readBody(req)
      const name = String(body?.name ?? '').trim()
      const password = String(body?.password ?? '')
      if (!name) {
        sendJson(res, 400, { message: '请输入名字' })
        return
      }
      if (!password) {
        sendJson(res, 400, { message: '请输入密码' })
        return
      }
      if (hashPassword(password) !== currentPasswordHash(name)) {
        sendJson(res, 400, { message: '密码错误' })
        return
      }
      sendJson(res, 200, { data: { name } })
      return
    }

    if (url.pathname === '/api/password' && req.method === 'POST') {
      const body = await readBody(req)
      const name = String(body?.name ?? '').trim()
      const oldPassword = String(body?.oldPassword ?? '')
      const newPassword = String(body?.newPassword ?? '')
      if (!name) {
        sendJson(res, 400, { message: '请输入名字' })
        return
      }
      if (!oldPassword) {
        sendJson(res, 400, { message: '请输入原密码' })
        return
      }
      if (!newPassword) {
        sendJson(res, 400, { message: '请输入新密码' })
        return
      }
      if (hashPassword(oldPassword) !== currentPasswordHash(name)) {
        sendJson(res, 400, { message: '原密码错误' })
        return
      }
      const data = readPasswords()
      data[name] = hashPassword(newPassword)
      writePasswords(data)
      sendJson(res, 200, { data: { name } })
      return
    }

    if (url.pathname === '/api/records' && req.method === 'POST') {
      const body = await readBody(req)
      const message = validate(body)
      if (message) {
        sendJson(res, 400, { message })
        return
      }
      const record = {
        id: `${Date.now()}`,
        driverName: String(body.driverName).trim(),
        phone: String(body.phone).trim(),
        plateNo: String(body.plateNo).trim(),
        netWeight: Number(body.netWeight),
        exitTime: String(body.exitTime).trim(),
      }
      const list = readRecords()
      list.unshift(record)
      writeRecords(list)
      sendJson(res, 200, { data: record })
      return
    }

    if (url.pathname === '/api/records/update' && req.method === 'POST') {
      const body = await readBody(req)
      const id = String(body?.id ?? '').trim()
      const netWeight = Number(body?.netWeight)
      if (!id) {
        sendJson(res, 400, { message: '记录不存在' })
        return
      }
      if (!Number.isFinite(netWeight) || netWeight <= 0) {
        sendJson(res, 400, { message: '净重须为大于0的数字' })
        return
      }
      if (!/^\d+(\.\d{1,4})?$/.test(String(body?.netWeight ?? '').trim())) {
        sendJson(res, 400, { message: '净重最多四位小数' })
        return
      }
      const list = readRecords()
      const row = list.find(item => item.id === id)
      if (!row) {
        sendJson(res, 404, { message: '记录不存在' })
        return
      }
      if (row.driverName !== String(body.driverName).trim()) {
        sendJson(res, 400, { message: '只能修改自己的登记' })
        return
      }
      row.netWeight = netWeight
      writeRecords(list)
      sendJson(res, 200, { data: row })
      return
    }

    if (url.pathname === '/api/records' && req.method === 'GET') {
      sendJson(res, 200, { data: filterRecords(queryFromUrl(url)) })
      return
    }

    if (url.pathname === '/api/summary' && req.method === 'GET') {
      sendJson(res, 200, { data: buildSummary(filterRecords(queryFromUrl(url))) })
      return
    }

    if (url.pathname.startsWith('/api/')) {
      sendJson(res, 404, { message: '接口不存在' })
      return
    }

    serveStatic(req, res)
  } catch {
    sendJson(res, 500, { message: '服务异常' })
  }
})

server.listen(port, '0.0.0.0', () => {
  console.log(`exit-register server http://127.0.0.1:${port}`)
})
