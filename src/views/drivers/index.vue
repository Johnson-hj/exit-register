<script setup lang="ts">
import { showConfirmDialog, showFailToast, showSuccessToast } from 'vant'
import { createDriver, deleteDriver, getDrivers, resetDriverPassword, updateDriver } from '@/api/records'
import { getLogin } from '@/utils/login'
import 'vant/es/toast/style'
import 'vant/es/dialog/style'

defineOptions({ name: 'Drivers' })

const router = useRouter()
const operator = getLogin()?.name || ''
const list = ref<any[]>([])
const loading = ref(false)
const saving = ref(false)
const showEdit = ref(false)
const form = reactive<any>({
  id: '',
  name: '',
  phone: '',
})

async function loadList() {
  loading.value = true
  try {
    const res = await getDrivers()
    list.value = res?.data ?? []
  }
  catch (error: any) {
    showFailToast(error?.message || '加载失败')
  }
  finally {
    loading.value = false
  }
}

function openCreate() {
  form.id = ''
  form.name = ''
  form.phone = ''
  showEdit.value = true
}

function openEdit(item: any) {
  form.id = item.id
  form.name = item.name
  form.phone = item.phone
  showEdit.value = true
}

function validate() {
  if (!form.id && !String(form.name).trim())
    return '请输入司机姓名'
  if (!/^1\d{10}$/.test(String(form.phone).trim()))
    return '请输入11位手机号'
  return ''
}

async function save() {
  const message = validate()
  if (message) {
    showFailToast(message)
    return
  }
  saving.value = true
  try {
    const payload = form.id
      ? { id: form.id, phone: String(form.phone).trim(), operator }
      : { name: String(form.name).trim(), phone: String(form.phone).trim(), operator }
    if (form.id)
      await updateDriver(payload)
    else
      await createDriver(payload)
    showSuccessToast(form.id ? '已修改' : '已新增')
    showEdit.value = false
    await loadList()
  }
  catch (error: any) {
    showFailToast(error?.message || '保存失败')
  }
  finally {
    saving.value = false
  }
}

async function resetPassword(item: any) {
  try {
    await showConfirmDialog({
      title: '重置密码',
      message: `确定将 ${item.name} 的密码重置为初始密码 123456？`,
      className: 'confirm-dialog',
    })
  }
  catch {
    return
  }
  try {
    await resetDriverPassword({ name: item.name, operator })
    showSuccessToast('密码已重置为 123456')
  }
  catch (error: any) {
    showFailToast(error?.message || '重置失败')
  }
}

async function remove(item: any) {
  try {
    await showConfirmDialog({
      title: '删除司机',
      message: `确定删除 ${item.name} 的账号？历史登记记录会保留。`,
      className: 'confirm-dialog',
    })
  }
  catch {
    return
  }
  try {
    await deleteDriver({ id: item.id, operator })
    showSuccessToast('已删除')
    await loadList()
  }
  catch (error: any) {
    showFailToast(error?.message || '删除失败')
  }
}

onMounted(loadList)
</script>

<template>
  <div class="page">
    <div class="list">
      <div v-for="item in list" :key="item.id" class="item">
        <div class="info">
          <div class="name">{{ item.name }}</div>
          <div class="phone">{{ item.phone }}</div>
        </div>
        <div class="actions">
          <van-button size="small" plain type="primary" color="#2F7CF6" @click="openEdit(item)">
            编辑
          </van-button>
          <van-button size="small" plain type="primary" color="#2F7CF6" @click="resetPassword(item)">
            重置密码
          </van-button>
          <van-button size="small" plain type="danger" @click="remove(item)">
            删除
          </van-button>
        </div>
      </div>
      <div v-if="!loading && !list.length" class="empty">暂无司机</div>
    </div>

    <div class="footer">
      <van-button type="primary" block color="#2F7CF6" @click="openCreate">
        新增司机
      </van-button>
      <van-button block plain type="primary" color="#2F7CF6" @click="router.push('/summary')">
        返回汇总
      </van-button>
    </div>

    <van-popup v-model:show="showEdit" position="bottom" round class="edit-popup">
      <div class="edit">
        <div class="title">{{ form.id ? '编辑司机' : '新增司机' }}</div>
        <div class="row">
          <div class="label">名字</div>
          <van-field v-model="form.name" placeholder="请输入司机姓名" :border="false" :readonly="!!form.id" class="field" />
        </div>
        <div class="row">
          <div class="label">手机号</div>
          <van-field v-model="form.phone" type="tel" placeholder="请输入11位手机号" :border="false" class="field" />
        </div>
        <div v-if="!form.id" class="tip">新增司机初始密码为 123456</div>
        <van-button type="primary" block color="#2F7CF6" :loading="saving" @click="save">
          保存
        </van-button>
      </div>
    </van-popup>
  </div>
</template>

<style lang="scss" scoped>
.page {
  display: flex;
  flex-direction: column;
  min-height: calc(100vh - 46px);
  background: #f3f6fb;
}

.list {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 12px;
  padding: 16px;
}

.item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px;
  background: #fff;
  border-radius: 12px;
}

.info {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 6px;
}

.name {
  color: #1f2937;
  font-size: 16px;
}

.phone {
  color: #4b5563;
  font-size: 14px;
}

.actions {
  display: flex;
  flex-shrink: 0;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 6px;
  max-width: 60%;
}

.empty {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  color: #9ca3af;
  font-size: 15px;
}

.footer {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px;
  background: #f3f6fb;
}

:deep(.van-button) {
  border-radius: 10px;
}

.edit-popup {
  background: #fff;
}

.edit {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 16px;
  background: #fff;
}

.title {
  color: #1f2937;
  font-size: 16px;
  font-weight: 600;
  text-align: center;
}

.row {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 4px 14px;
  background: #f5f7fa;
  border-radius: 10px;
}

.label {
  flex-shrink: 0;
  color: #4b5563;
  font-size: 15px;
}

.field {
  flex: 1;
}

:deep(.field.van-cell) {
  padding: 10px 0;
  background: transparent;
}

:deep(.field .van-field__control) {
  color: #1f2937;
  font-size: 15px;
}

.tip {
  color: #9ca3af;
  font-size: 13px;
  text-align: center;
}

.footer :deep(.van-button) {
  height: 44px;
  font-size: 16px;
}
</style>
