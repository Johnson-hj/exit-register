'use strict'

const crypto = require('crypto')
const db = uniCloud.database()
const collection = db.collection('exit_records')
const passwordCollection = db.collection('exit_passwords')
const driverCollection = db.collection('exit_drivers')
const initPassword = '123456'
const managerNames = ['admin', '李骏', '会计']
const managerOperator = '李骏'

const defaultDrivers = [
  { name: '张建文', phone: '15209473955' },
  { name: '胡德年', phone: '15352177995' },
  { name: '姚成祥', phone: '13639372128' },
  { name: '满自旭', phone: '13669381340' },
  { name: '任培宏', phone: '15349375178' },
  { name: '幕明广', phone: '13993786669' },
  { name: '范开礼', phone: '18893532559' },
  { name: '周大文', phone: '13830796559' },
  { name: '刘昊', phone: '18719766548' },
  { name: '王传金', phone: '15393258710' },
  { name: '王四堂', phone: '18219793355' },
  { name: '张辉', phone: '18193775944' },
  { name: '田彦虎', phone: '19209445931' },
  { name: '王勇', phone: '15293473691' },
  { name: '赵建强', phone: '18093762260' },
  { name: '张清和', phone: '15293737015' },
  { name: '杜万松', phone: '15209470801' },
  { name: '张汉斌', phone: '13014183071' },
  { name: '张海东', phone: '18298964004' },
  { name: '王丹', phone: '15352171803' },
  { name: '柳伟', phone: '18629569843' },
  { name: '赵军', phone: '13993727149' },
  { name: '李世杰', phone: '13389475561' },
  { name: '宋义红', phone: '15117230188' },
  { name: '白家华', phone: '13085964564' },
  { name: '裴学飞', phone: '18093737053' },
  { name: '唐天鸿', phone: '15393262522' },
  { name: '孙永平', phone: '18919010121' },
  { name: '陈满刚', phone: '13893675809' },
  { name: '李建新', phone: '18993794336' },
  { name: '王瞻远', phone: '15009475008' },
  { name: '王浩久', phone: '13993773993' },
  { name: '靳生军', phone: '15352118299' },
  { name: '李龙', phone: '17793713008' },
  { name: '万明忠', phone: '13993172844' },
  { name: '杨自雄', phone: '15339477038' },
  { name: '来小强', phone: '19909473255' },
  { name: '李军', phone: '13014100827' },
  { name: '张鹏刚', phone: '17718688131' },
  { name: '严玉年', phone: '15346755313' },
  { name: '赵有红', phone: '13519477336' },
  { name: '张荣', phone: '13079308598' },
]

function hashPassword(text) {
  return crypto.createHash('sha256').update(String(text)).digest('hex')
}

async function ensurePasswordCollection() {
  try {
    await db.createCollection('exit_passwords')
  } catch (error) {}
}

async function ensureDriverCollection() {
  try {
    await db.createCollection('exit_drivers')
  } catch (error) {}
}

async function ensureDriverReady() {
  await ensureDriverCollection()
  const existed = await driverCollection.limit(1).get()
  if (existed.data && existed.data.length) return
  for (const item of defaultDrivers) {
    await driverCollection.add({ name: item.name, phone: item.phone })
  }
}

async function listDrivers() {
  await ensureDriverReady()
  const res = await driverCollection.limit(1000).get()
  return (res.data || []).map(item => ({
    id: item._id,
    name: item.name,
    phone: item.phone,
  }))
}

async function findDriverRow(name) {
  await ensureDriverReady()
  const res = await driverCollection.where({ name }).limit(1).get()
  return (res.data && res.data[0]) || null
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

function validateDriver(body) {
  const name = String(body?.name || '').trim()
  const phone = String(body?.phone || '').trim()
  if (!name) return '请输入司机姓名'
  if (!/^1\d{10}$/.test(phone)) return '请输入11位手机号'
  return ''
}

function isManagerOperator(body) {
  return String(body?.operator || '').trim() === managerOperator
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
      const manager = managerNames.includes(name)
      const driver = manager ? null : await findDriverRow(name)
      if (!manager && !driver) return json(400, { message: '未备案，无法登录' })
      if (hashPassword(password) !== await currentPasswordHash(name)) return json(400, { message: '密码错误' })
      return json(200, {
        data: {
          name,
          phone: driver ? driver.phone : '',
          role: manager ? 'admin' : 'driver',
        },
      })
    }

    if (path === '/password' && method === 'POST') {
      const body = parseBody(event)
      const name = String(body?.name || '').trim()
      const oldPassword = String(body?.oldPassword || '')
      const newPassword = String(body?.newPassword || '')
      if (!name) return json(400, { message: '请输入名字' })
      if (!oldPassword) return json(400, { message: '请输入原密码' })
      if (!newPassword) return json(400, { message: '请输入新密码' })
      if (!managerNames.includes(name) && !await findDriverRow(name)) return json(400, { message: '未备案，无法修改' })
      if (hashPassword(oldPassword) !== await currentPasswordHash(name)) return json(400, { message: '原密码错误' })
      await savePassword(name, newPassword)
      return json(200, { data: { name } })
    }

    if (path === '/drivers' && method === 'GET') {
      return json(200, { data: await listDrivers() })
    }

    if (path === '/drivers' && method === 'POST') {
      const body = parseBody(event)
      if (!isManagerOperator(body)) return json(403, { message: '无权限' })
      const message = validateDriver(body)
      if (message) return json(400, { message })
      const name = String(body.name).trim()
      const phone = String(body.phone).trim()
      if (await findDriverRow(name)) return json(400, { message: '司机已存在' })
      const addRes = await driverCollection.add({ name, phone })
      return json(200, { data: { id: addRes.id, name, phone } })
    }

    if (path === '/drivers/update' && method === 'POST') {
      const body = parseBody(event)
      if (!isManagerOperator(body)) return json(403, { message: '无权限' })
      const id = String(body?.id || '').trim()
      if (!id) return json(400, { message: '司机不存在' })
      const phone = String(body?.phone || '').trim()
      if (!/^1\d{10}$/.test(phone)) return json(400, { message: '请输入11位手机号' })
      const current = await driverCollection.doc(id).get()
      const row = (current.data && current.data[0]) || null
      if (!row) return json(404, { message: '司机不存在' })
      await driverCollection.doc(id).update({ phone })
      return json(200, { data: { id, name: row.name, phone } })
    }

    if (path === '/drivers/delete' && method === 'POST') {
      const body = parseBody(event)
      if (!isManagerOperator(body)) return json(403, { message: '无权限' })
      const id = String(body?.id || '').trim()
      if (!id) return json(400, { message: '司机不存在' })
      const current = await driverCollection.doc(id).get()
      const row = (current.data && current.data[0]) || null
      if (!row) return json(404, { message: '司机不存在' })
      await driverCollection.doc(id).remove()
      const pwdRow = await findPasswordRow(row.name)
      if (pwdRow && pwdRow._id) await passwordCollection.doc(pwdRow._id).remove()
      return json(200, { data: { id } })
    }

    if (path === '/drivers/reset-password' && method === 'POST') {
      const body = parseBody(event)
      if (!isManagerOperator(body)) return json(403, { message: '无权限' })
      const name = String(body?.name || '').trim()
      if (!name) return json(400, { message: '请输入司机姓名' })
      const pwdRow = await findPasswordRow(name)
      if (pwdRow && pwdRow._id) await passwordCollection.doc(pwdRow._id).remove()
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

    if (path === '/records/delete' && method === 'POST') {
      const body = parseBody(event)
      if (!isManagerOperator(body)) return json(403, { message: '无权限' })
      const id = String(body?.id || '').trim()
      if (!id) return json(400, { message: '记录不存在' })
      const current = await collection.doc(id).get()
      const row = (current.data && current.data[0]) || null
      if (!row) return json(404, { message: '记录不存在' })
      await collection.doc(id).remove()
      return json(200, { data: { id } })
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
