'use strict'

const crypto = require('crypto')
const db = uniCloud.database()
const collection = db.collection('exit_records')
const passwordCollection = db.collection('exit_passwords')
const initPassword = '1Csnt@test.com'

function hashPassword(text) {
  return crypto.createHash('sha256').update(String(text)).digest('hex')
}

async function ensurePasswordCollection() {
  try {
    await db.createCollection('exit_passwords')
  } catch (error) {}
}

async function findPasswordRow(name) {
  await ensurePasswordCollection()
  const res = await passwordCollection.where({ name }).limit(1).get()
  return (res.data && res.data[0]) || null
}

async function currentPasswordHash(name) {
  const row = await findPasswordRow(name)
  if (row && row.password) return String(row.password)
  return hashPassword(initPassword)
}

async function savePassword(name, password) {
  const row = await findPasswordRow(name)
  const hashed = hashPassword(password)
  if (row && row._id) {
    await passwordCollection.doc(row._id).update({ password: hashed })
    return
  }
  await passwordCollection.add({ name, password: hashed })
}

function json(status, data) {
  return {
    mpserverlessComposedResponse: true,
    statusCode: status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
    },
    body: JSON.stringify(data),
  }
}

function parseBody(event) {
  let raw = event.body || ''
  if (event.isBase64Encoded && raw) {
    raw = Buffer.from(raw, 'base64').toString('utf-8')
  }
  if (!raw) return {}
  if (typeof raw === 'object') return raw
  return JSON.parse(raw)
}

function queryOf(event) {
  const query = event.queryStringParameters || {}
  return {
    mode: String(query.mode || ''),
    day: String(query.day || ''),
    month: String(query.month || ''),
    start: String(query.start || ''),
    end: String(query.end || ''),
    driverName: String(query.driverName || ''),
  }
}

function recordDate(item) {
  return String(item?.exitTime || '').slice(0, 10)
}

function matchQuery(item, query) {
  const date = recordDate(item)
  if (!date) return false
  if (query.mode === 'day') return date === query.day
  if (query.mode === 'month') return date.slice(0, 7) === query.month
  if (query.mode === 'range') return date >= query.start && date <= query.end
  return true
}

function matchDriver(item, query) {
  if (!query.driverName) return true
  return item.driverName === query.driverName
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
  const driverName = String(body?.driverName || '').trim()
  const phone = String(body?.phone || '').trim()
  const plateNo = String(body?.plateNo || '').trim()
  const netWeight = Number(body?.netWeight)
  const exitTime = String(body?.exitTime || '').trim()
  if (!driverName) return '请输入司机姓名'
  if (!/^1\d{10}$/.test(phone)) return '请输入11位手机号'
  if (!plateNo) return '请输入车牌号'
  if (!Number.isFinite(netWeight) || netWeight <= 0) return '净重须为大于0的数字'
  if (!/^\d+(\.\d{1,4})?$/.test(String(body?.netWeight ?? '').trim())) return '净重最多四位小数'
  if (!exitTime) return '请输入出场时间'
  return ''
}

async function readAll() {
  const list = []
  const size = 100
  let skip = 0
  while (true) {
    const res = await collection.orderBy('exitTime', 'desc').skip(skip).limit(size).get()
    const rows = res.data || []
    rows.forEach((item) => {
      list.push({
        id: item._id,
        driverName: item.driverName,
        phone: item.phone,
        plateNo: item.plateNo,
        netWeight: item.netWeight,
        exitTime: item.exitTime,
      })
    })
    if (rows.length < size) break
    skip += size
  }
  return list
}

function routePath(event) {
  const path = String(event.path || '/')
  return path.replace(/^\/exit-register/, '') || '/'
}

exports.main = async (event) => {
  const method = String(event.httpMethod || event.method || 'GET').toUpperCase()
  if (method === 'OPTIONS') return json(200, { ok: true })

  try {
    const path = routePath(event)
    const query = queryOf(event)

    if (path === '/login' && method === 'POST') {
      const body = parseBody(event)
      const name = String(body?.name || '').trim()
      const password = String(body?.password || '')
      if (!name) return json(400, { message: '请输入名字' })
      if (!password) return json(400, { message: '请输入密码' })
      if (hashPassword(password) !== await currentPasswordHash(name)) return json(400, { message: '密码错误' })
      return json(200, { data: { name } })
    }

    if (path === '/password' && method === 'POST') {
      const body = parseBody(event)
      const name = String(body?.name || '').trim()
      const oldPassword = String(body?.oldPassword || '')
      const newPassword = String(body?.newPassword || '')
      if (!name) return json(400, { message: '请输入名字' })
      if (!oldPassword) return json(400, { message: '请输入原密码' })
      if (!newPassword) return json(400, { message: '请输入新密码' })
      if (hashPassword(oldPassword) !== await currentPasswordHash(name)) return json(400, { message: '原密码错误' })
      await savePassword(name, newPassword)
      return json(200, { data: { name } })
    }

    if (path === '/records' && method === 'POST') {
      const body = parseBody(event)
      const message = validate(body)
      if (message) return json(400, { message })
      const record = {
        driverName: String(body.driverName).trim(),
        phone: String(body.phone).trim(),
        plateNo: String(body.plateNo).trim(),
        netWeight: Number(body.netWeight),
        exitTime: String(body.exitTime).trim(),
      }
      const addRes = await collection.add(record)
      return json(200, { data: { id: addRes.id, ...record } })
    }

    if (path === '/records/update' && method === 'POST') {
      const body = parseBody(event)
      const id = String(body?.id || '').trim()
      const netWeight = Number(body?.netWeight)
      if (!id) return json(400, { message: '记录不存在' })
      if (!Number.isFinite(netWeight) || netWeight <= 0) return json(400, { message: '净重须为大于0的数字' })
      if (!/^\d+(\.\d{1,4})?$/.test(String(body?.netWeight ?? '').trim())) return json(400, { message: '净重最多四位小数' })
      const current = await collection.doc(id).get()
      const row = (current.data && current.data[0]) || null
      if (!row) return json(404, { message: '记录不存在' })
      if (row.driverName !== String(body.driverName).trim()) return json(400, { message: '只能修改自己的登记' })
      await collection.doc(id).update({ netWeight })
      return json(200, { data: { id, driverName: row.driverName, phone: row.phone, plateNo: row.plateNo, netWeight, exitTime: row.exitTime } })
    }

    if (path === '/records' && method === 'GET') {
      const list = (await readAll()).filter(item => matchQuery(item, query) && matchDriver(item, query))
      return json(200, { data: list })
    }

    if (path === '/summary' && method === 'GET') {
      const list = (await readAll()).filter(item => matchQuery(item, query))
      return json(200, { data: buildSummary(list) })
    }

    return json(404, { message: '接口不存在' })
  } catch (error) {
    return json(500, { message: error?.message || '服务异常' })
  }
}
