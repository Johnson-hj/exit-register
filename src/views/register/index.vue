<script setup lang="ts">
import { showFailToast, showSuccessToast } from 'vant'
import { createRecord, exportRecords, nowText } from '@/api/records'
import { clearLogin, getLogin } from '@/utils/login'
import 'vant/es/toast/style'

const router = useRouter()

defineOptions({ name: 'Register' })

const fields = [
  { prop: 'driverName', label: '司机姓名', placeholder: '请输入司机姓名', inputType: 'text' },
  { prop: 'phone', label: '手机号', placeholder: '请输入11位手机号', inputType: 'tel' },
  { prop: 'plateNo', label: '车牌号', placeholder: '请输入车牌号', inputType: 'text' },
  { prop: 'netWeight', label: '净重', placeholder: '请输入净重', inputType: 'number' },
  { prop: 'exitTime', label: '出场时间', placeholder: '请输入出场时间', inputType: 'text' },
]

const exportModes = [
  { mode: 'day', label: '按日' },
  { mode: 'month', label: '按月' },
  { mode: 'range', label: '按时间' },
]

const form = reactive<any>({
  driverName: '',
  phone: '',
  plateNo: '',
  netWeight: '',
  exitTime: nowText(),
})

function fillDriver() {
  const user = getLogin()
  form.driverName = user?.name || ''
  form.phone = user?.phone || ''
}

onMounted(fillDriver)

const submitting = ref(false)
const exporting = ref(false)
const showExport = ref(false)
const exportMode = ref('day')
const exportDay = ref(nowText().slice(0, 10))
const exportMonth = ref(nowText().slice(0, 7))
const exportStart = ref(nowText().slice(0, 10))
const exportEnd = ref(nowText().slice(0, 10))
const showDayPicker = ref(false)
const showMonthPicker = ref(false)
const showStartPicker = ref(false)
const showEndPicker = ref(false)
const dayPickerValue = ref(nowText().slice(0, 10).split('-'))
const monthPickerValue = ref(nowText().slice(0, 7).split('-'))
const startPickerValue = ref(nowText().slice(0, 10).split('-'))
const endPickerValue = ref(nowText().slice(0, 10).split('-'))

function validate() {
  if (!String(form.driverName).trim()) return '请输入司机姓名'
  if (!/^1\d{10}$/.test(String(form.phone).trim())) return '请输入11位手机号'
  if (!String(form.plateNo).trim()) return '请输入车牌号'
  const netWeight = Number(form.netWeight)
  if (!Number.isFinite(netWeight) || netWeight <= 0) return '净重须为大于0的数字'
  if (!/^\d+(\.\d{1,4})?$/.test(String(form.netWeight).trim())) return '净重最多四位小数'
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
  const user = getLogin()
  try {
    const res = await createRecord({
      driverName: user?.name || String(form.driverName).trim(),
      phone: user?.phone || String(form.phone).trim(),
      plateNo: String(form.plateNo).trim(),
      netWeight: Number(form.netWeight),
      exitTime: String(form.exitTime).trim(),
    })
    showSuccessToast(`登记成功 ${res?.data?.exitTime ?? ''}`)
    form.plateNo = ''
    form.netWeight = ''
    form.exitTime = nowText()
    fillDriver()
  } catch (error: any) {
    showFailToast(error?.message || '提交失败')
  } finally {
    submitting.value = false
  }
}

// 登记页导出入口已隐藏，函数保留
function openExport() {
  const today = nowText().slice(0, 10)
  const month = today.slice(0, 7)
  exportDay.value = today
  exportMonth.value = month
  exportStart.value = today
  exportEnd.value = today
  dayPickerValue.value = today.split('-')
  monthPickerValue.value = month.split('-')
  startPickerValue.value = today.split('-')
  endPickerValue.value = today.split('-')
  showExport.value = true
}

function onDayConfirm({ selectedValues }: any) {
  exportDay.value = selectedValues.join('-')
  showDayPicker.value = false
}

function onMonthConfirm({ selectedValues }: any) {
  exportMonth.value = selectedValues.join('-')
  showMonthPicker.value = false
}

function onStartConfirm({ selectedValues }: any) {
  exportStart.value = selectedValues.join('-')
  showStartPicker.value = false
}

function onEndConfirm({ selectedValues }: any) {
  exportEnd.value = selectedValues.join('-')
  showEndPicker.value = false
}

function logout() {
  clearLogin()
  router.replace('/login')
}

async function exportFile() {
  if (exportMode.value === 'range' && exportStart.value > exportEnd.value) {
    showFailToast('开始日期不能晚于结束日期')
    return
  }

  exporting.value = true
  try {
    const ok = await exportRecords({
      mode: exportMode.value,
      day: exportDay.value,
      month: exportMonth.value,
      start: exportStart.value,
      end: exportEnd.value,
    })
    if (!ok) showFailToast('暂无记录')
    else showExport.value = false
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
          :readonly="item.prop === 'driverName' || item.prop === 'phone'"
          :border="false"
          class="field"
        />
      </div>
    </div>

    <div class="footer">
      <van-button type="primary" block color="#2F7CF6" :loading="submitting" @click="submit">
        提交登记
      </van-button>
      <van-button block plain type="primary" color="#2F7CF6" @click="router.push('/records')">
        我的登记
      </van-button>
      <van-button block plain type="primary" color="#2F7CF6" @click="logout">
        退出
      </van-button>
      <!-- <van-button block plain type="primary" color="#2F7CF6" @click="openExport">
        导出记录
      </van-button>
      <van-button block plain type="primary" color="#2F7CF6" @click="router.push('/summary')">
        汇总
      </van-button> -->
    </div>

    <van-popup v-model:show="showExport" position="bottom" round>
      <div class="export">
        <div class="title">导出记录</div>
        <div class="modes">
          <div
            v-for="item in exportModes"
            :key="item.mode"
            class="mode"
            :class="exportMode === item.mode ? 'active' : ''"
            @click="exportMode = item.mode"
          >
            {{ item.label }}
          </div>
        </div>

        <div v-if="exportMode === 'day'" class="row" @click="showDayPicker = true">
          <div class="label">日期</div>
          <div class="value">{{ exportDay }}</div>
        </div>
        <div v-if="exportMode === 'month'" class="row" @click="showMonthPicker = true">
          <div class="label">月份</div>
          <div class="value">{{ exportMonth }}</div>
        </div>
        <template v-if="exportMode === 'range'">
          <div class="row" @click="showStartPicker = true">
            <div class="label">开始日期</div>
            <div class="value">{{ exportStart }}</div>
          </div>
          <div class="row" @click="showEndPicker = true">
            <div class="label">结束日期</div>
            <div class="value">{{ exportEnd }}</div>
          </div>
        </template>

        <van-button type="primary" block color="#2F7CF6" :loading="exporting" @click="exportFile">
          导出
        </van-button>
      </div>
    </van-popup>

    <van-popup v-model:show="showDayPicker" position="bottom" round>
      <van-date-picker
        v-model="dayPickerValue"
        title="选择日期"
        @confirm="onDayConfirm"
        @cancel="showDayPicker = false"
      />
    </van-popup>
    <van-popup v-model:show="showMonthPicker" position="bottom" round>
      <van-date-picker
        v-model="monthPickerValue"
        title="选择月份"
        :columns-type="['year', 'month']"
        @confirm="onMonthConfirm"
        @cancel="showMonthPicker = false"
      />
    </van-popup>
    <van-popup v-model:show="showStartPicker" position="bottom" round>
      <van-date-picker
        v-model="startPickerValue"
        title="开始日期"
        @confirm="onStartConfirm"
        @cancel="showStartPicker = false"
      />
    </van-popup>
    <van-popup v-model:show="showEndPicker" position="bottom" round>
      <van-date-picker
        v-model="endPickerValue"
        title="结束日期"
        @confirm="onEndConfirm"
        @cancel="showEndPicker = false"
      />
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

.body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 12px;
  overflow-y: auto;
  padding: 16px;
}

.row {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 4px 14px;
  background: #fff;
  border-radius: 10px;
}

.label {
  flex-shrink: 0;
  width: 4em;
  color: #4b5563;
  font-size: 14px;
  white-space: nowrap;
}

.field {
  flex: 1;
}

.footer {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px;
  background: #f3f6fb;
}

.export {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 16px;
}

.title {
  color: #1f2937;
  font-size: 16px;
  font-weight: 600;
  text-align: center;
}

.modes {
  display: flex;
  gap: 8px;
}

.mode {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  padding: 8px 0;
  color: #4b5563;
  background: #f5f7fa;
}

.mode.active {
  color: #2f7cf6;
  background: #e8f1fe;
}

.value {
  flex: 1;
  color: #1f2937;
  font-size: 14px;
}

:deep(.van-button) {
  height: 44px;
  border-radius: 10px;
  font-size: 16px;
}

:deep(.field.van-cell) {
  padding: 10px 0;
  background: transparent;
}

:deep(.field .van-field__control) {
  color: #1f2937;
  font-size: 14px;
}
</style>
