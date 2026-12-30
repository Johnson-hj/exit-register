<script setup lang="ts">
import { showFailToast, showSuccessToast } from 'vant'
import { createRecord, exportRecords, nowText } from '@/api/records'
import 'vant/es/toast/style'

defineOptions({ name: 'Register' })

const fields = [
  { prop: 'driverName', label: '司机姓名', placeholder: '请输入司机姓名', inputType: 'text' },
  { prop: 'phone', label: '手机号', placeholder: '请输入11位手机号', inputType: 'tel' },
  { prop: 'plateNo', label: '车牌号', placeholder: '请输入车牌号', inputType: 'text' },
  { prop: 'netWeight', label: '净重', placeholder: '请输入净重', inputType: 'number' },
  { prop: 'exitTime', label: '出场时间', placeholder: '请输入出场时间', inputType: 'text' },
]

const form = reactive<any>({
  driverName: '',
  phone: '',
  plateNo: '',
  netWeight: '',
  exitTime: nowText(),
})

const submitting = ref(false)
const exporting = ref(false)

function validate() {
  if (!String(form.driverName).trim()) return '请输入司机姓名'
  if (!/^1\d{10}$/.test(String(form.phone).trim())) return '请输入11位手机号'
  if (!String(form.plateNo).trim()) return '请输入车牌号'
  const netWeight = Number(form.netWeight)
  if (!Number.isFinite(netWeight) || netWeight <= 0) return '净重须为大于0的数字'
  if (!String(form.exitTime).trim()) return '请输入出场时间'
  return ''
}

async function submit() {
  const message = validate()
  if (message) {
    showFailToast(message)
    return
  }

  submitting.value = true
  try {
    const res = await createRecord({
      driverName: String(form.driverName).trim(),
      phone: String(form.phone).trim(),
      plateNo: String(form.plateNo).trim(),
      netWeight: Number(form.netWeight),
      exitTime: String(form.exitTime).trim(),
    })
    showSuccessToast(`登记成功 ${res?.data?.exitTime ?? ''}`)
    form.driverName = ''
    form.phone = ''
    form.plateNo = ''
    form.netWeight = ''
    form.exitTime = nowText()
  } catch (error: any) {
    showFailToast(error?.message || '提交失败')
  } finally {
    submitting.value = false
  }
}

async function exportFile() {
  exporting.value = true
  try {
    const ok = await exportRecords()
    if (!ok) showFailToast('暂无记录')
  } catch (error: any) {
    showFailToast(error?.message || '导出失败')
  } finally {
    exporting.value = false
  }
}
</script>

<template>
  <div class="page">
    <div class="body">
      <div v-for="item in fields" :key="item.prop" class="row">
        <div class="label">{{ item.label }}</div>
        <van-field
          v-model="form[item.prop]"
          :type="item.inputType as any"
          :placeholder="item.placeholder"
          :border="false"
          class="field"
        />
      </div>
    </div>

    <div class="footer">
      <van-button type="primary" block color="#2F7CF6" :loading="submitting" @click="submit">
        提交登记
      </van-button>
      <van-button block plain type="primary" color="#2F7CF6" :loading="exporting" @click="exportFile">
        导出记录
      </van-button>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.page {
  display: flex;
  flex-direction: column;
  min-height: 100%;
  background: #fff;
}

.body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 16px;
  overflow-y: auto;
  padding: 16px 0 160px;
}

.row {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 16px;
  background: #fff;
}

.label {
  flex-shrink: 0;
  color: #4b5563;
  font-size: 14px;
  white-space: nowrap;
}

.field {
  flex: 1;
}

.footer {
  position: fixed;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 50;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px;
  background: #fff;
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
