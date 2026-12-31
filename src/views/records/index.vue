<script setup lang="ts">
import { showFailToast, showSuccessToast } from 'vant'
import { getRecords, updateRecord } from '@/api/records'
import { clearLogin, getLogin } from '@/utils/login'
import 'vant/es/toast/style'

defineOptions({ name: 'Records' })

const router = useRouter()
const list = ref<any[]>([])
const loading = ref(false)
const saving = ref(false)
const showEdit = ref(false)
const form = reactive<any>({
  id: '',
  plateNo: '',
  netWeight: '',
  exitTime: '',
})

async function loadList() {
  const user = getLogin()
  loading.value = true
  try {
    const res = await getRecords({ driverName: user?.name })
    list.value = res?.data ?? []
  }
  catch (error: any) {
    showFailToast(error?.message || '加载失败')
  }
  finally {
    loading.value = false
  }
}

function openEdit(item: any) {
  form.id = item.id
  form.plateNo = item.plateNo
  form.netWeight = item.netWeight
  form.exitTime = item.exitTime
  showEdit.value = true
}

function validate() {
  const netWeight = Number(form.netWeight)
  if (!Number.isFinite(netWeight) || netWeight <= 0)
    return '净重须为大于0的数字'
  if (!/^\d+(\.\d{1,4})?$/.test(String(form.netWeight).trim()))
    return '净重最多四位小数'
  return ''
}

async function save() {
  const message = validate()
  if (message) {
    showFailToast(message)
    return
  }
  const user = getLogin()
  saving.value = true
  try {
    await updateRecord({
      id: form.id,
      driverName: user?.name,
      netWeight: Number(form.netWeight),
    })
    showSuccessToast('已修改')
    showEdit.value = false
    await loadList()
  }
  catch (error: any) {
    showFailToast(error?.message || '修改失败')
  }
  finally {
    saving.value = false
  }
}

function logout() {
  clearLogin()
  router.replace('/login')
}

onMounted(loadList)
</script>

<template>
  <div class="page">
    <div class="list">
      <div v-for="item in list" :key="item.id" class="item">
        <div class="name">{{ item.plateNo }}</div>
        <div class="meta">净重 {{ item.netWeight }}</div>
        <div class="meta">{{ item.exitTime }}</div>
        <van-button size="small" plain type="primary" color="#2F7CF6" @click="openEdit(item)">
          修改
        </van-button>
      </div>
      <div v-if="!loading && !list.length" class="empty">暂无记录</div>
    </div>

    <div class="footer">
      <van-button block plain type="primary" color="#2F7CF6" @click="router.push('/register')">
        返回登记
      </van-button>
      <van-button block plain type="primary" color="#2F7CF6" @click="logout">
        退出
      </van-button>
    </div>

    <van-popup v-model:show="showEdit" position="bottom" round class="edit-popup">
      <div class="edit">
        <div class="title">修改净重</div>
        <!-- <div class="row">
          <div class="label">车牌号</div>
          <van-field v-model="form.plateNo" placeholder="请输入车牌号" :border="false" class="field" />
        </div> -->
        <div class="row">
          <div class="label">净重</div>
          <van-field v-model="form.netWeight" type="number" placeholder="请输入净重" :border="false" class="field" />
        </div>
        <!-- <div class="row">
          <div class="label">出场时间</div>
          <van-field v-model="form.exitTime" placeholder="请输入出场时间" :border="false" class="field" />
        </div> -->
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
  flex-direction: column;
  gap: 8px;
  padding: 14px;
  background: #fff;
  border-radius: 12px;
}

.name {
  color: #1f2937;
  font-size: 16px;
}

.meta {
  color: #4b5563;
  font-size: 14px;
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
}

.label {
  flex-shrink: 0;
  color: #4b5563;
  font-size: 14px;
}

.field {
  flex: 1;
}

:deep(.field.van-cell) {
  padding: 0;
  background: transparent;
}

:deep(.field .van-field__control) {
  color: #1f2937;
  font-size: 14px;
}
</style>
