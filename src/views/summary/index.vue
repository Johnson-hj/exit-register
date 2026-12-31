<script setup lang="ts">
import { showConfirmDialog, showFailToast, showSuccessToast } from 'vant'
import { deleteRecord, exportRecords, getRecords, getSummary, nowText } from '@/api/records'
import { clearLogin, getLogin, isLijun } from '@/utils/login'
import 'vant/es/toast/style'
import 'vant/es/dialog/style'

defineOptions({ name: 'Summary' })

const router = useRouter()
const user = getLogin()
const operator = user?.name || ''
const lijun = isLijun(user)

const modes = [
  { mode: 'day', label: '按日' },
  { mode: 'month', label: '按月' },
  { mode: 'range', label: '按时间' },
]

const mode = ref('day')
const day = ref(nowText().slice(0, 10))
const month = ref(nowText().slice(0, 7))
const start = ref(nowText().slice(0, 10))
const end = ref(nowText().slice(0, 10))
const showDayPicker = ref(false)
const showMonthPicker = ref(false)
const showStartPicker = ref(false)
const showEndPicker = ref(false)
const dayPickerValue = ref(nowText().slice(0, 10).split('-'))
const monthPickerValue = ref(nowText().slice(0, 7).split('-'))
const startPickerValue = ref(nowText().slice(0, 10).split('-'))
const endPickerValue = ref(nowText().slice(0, 10).split('-'))
const summary = ref<any>({})
const loading = ref(false)
const exporting = ref(false)
const recordMap = reactive<any>({})
const expandedKeys = reactive<any>({})
const deletingId = ref('')

function driverKey(item: any) {
  return `${item.driverName}-${item.phone}`
}

function resetExpand() {
  Object.keys(recordMap).forEach(key => delete recordMap[key])
  Object.keys(expandedKeys).forEach(key => delete expandedKeys[key])
}

async function loadDriverRecords(item: any) {
  const res = await getRecords({
    mode: mode.value,
    day: day.value,
    month: month.value,
    start: start.value,
    end: end.value,
    driverName: item.driverName,
  })
  recordMap[driverKey(item)] = (res?.data ?? []).filter((row: any) => row.phone === item.phone)
}

async function toggleDriver(item: any) {
  const key = driverKey(item)
  if (expandedKeys[key]) {
    expandedKeys[key] = false
    return
  }
  expandedKeys[key] = true
  try {
    await loadDriverRecords(item)
  } catch (error: any) {
    expandedKeys[key] = false
    showFailToast(error?.message || '加载失败')
  }
}

async function removeRecord(item: any, record: any) {
  try {
    await showConfirmDialog({
      title: '删除登记记录',
      message: '删除后无法恢复，是否删除？',
      className: 'delete-dialog',
    })
  } catch {
    return
  }
  deletingId.value = record.id
  try {
    await deleteRecord({ id: record.id, operator })
    showSuccessToast('已删除')
    await loadDriverRecords(item)
    await loadSummary()
  } catch (error: any) {
    showFailToast(error?.message || '删除失败')
  } finally {
    deletingId.value = ''
  }
}

const totals = [
  { label: '登记次数', prop: 'count' },
  { label: '净重合计', prop: 'netWeight' },
]

async function loadSummary() {
  if (mode.value === 'range' && start.value > end.value) {
    showFailToast('开始日期不能晚于结束日期')
    return
  }
  loading.value = true
  try {
    const res = await getSummary({
      mode: mode.value,
      day: day.value,
      month: month.value,
      start: start.value,
      end: end.value,
    })
    summary.value = res?.data ?? {}
  } catch (error: any) {
    showFailToast(error?.message || '加载失败')
  } finally {
    loading.value = false
  }
}

function onDayConfirm({ selectedValues }: any) {
  day.value = selectedValues.join('-')
  showDayPicker.value = false
  resetExpand()
  loadSummary()
}

function onMonthConfirm({ selectedValues }: any) {
  month.value = selectedValues.join('-')
  showMonthPicker.value = false
  resetExpand()
  loadSummary()
}

function onStartConfirm({ selectedValues }: any) {
  start.value = selectedValues.join('-')
  showStartPicker.value = false
  resetExpand()
  loadSummary()
}

function onEndConfirm({ selectedValues }: any) {
  end.value = selectedValues.join('-')
  showEndPicker.value = false
  resetExpand()
  loadSummary()
}

watch(mode, () => {
  resetExpand()
  loadSummary()
})

async function exportFile() {
  exporting.value = true
  try {
    const ok = await exportRecords({
      mode: mode.value,
      day: day.value,
      month: month.value,
      start: start.value,
      end: end.value,
    })
    if (!ok)
      showFailToast('暂无记录')
    else showSuccessToast('已导出')
  }
  catch (error: any) {
    showFailToast(error?.message || '导出失败')
  }
  finally {
    exporting.value = false
  }
}

function logout() {
  clearLogin()
  router.replace('/login')
}

onMounted(() => {
  loadSummary()
})
</script>

<template>
  <div class="page">
    <div class="modes">
      <div
        v-for="item in modes"
        :key="item.mode"
        class="mode"
        :class="mode === item.mode ? 'active' : ''"
        @click="mode = item.mode"
      >
        {{ item.label }}
      </div>
    </div>

    <div v-if="mode === 'day'" class="row" @click="showDayPicker = true">
      <div class="label">日期</div>
      <div class="value">{{ day }}</div>
    </div>
    <div v-if="mode === 'month'" class="row" @click="showMonthPicker = true">
      <div class="label">月份</div>
      <div class="value">{{ month }}</div>
    </div>
    <template v-if="mode === 'range'">
      <div class="row" @click="showStartPicker = true">
        <div class="label">开始日期</div>
        <div class="value">{{ start }}</div>
      </div>
      <div class="row" @click="showEndPicker = true">
        <div class="label">结束日期</div>
        <div class="value">{{ end }}</div>
      </div>
    </template>

    <div class="totals">
      <div v-for="item in totals" :key="item.prop" class="total">
        <div class="label">{{ item.label }}</div>
        <div class="num">{{ summary[item.prop] ?? 0 }}</div>
      </div>
    </div>

    <div class="list">
      <div v-for="item in summary.drivers" :key="driverKey(item)" class="driver">
        <div class="driver-head" @click="toggleDriver(item)">
          <div class="driver-info">
            <div class="name">{{ item.driverName }}</div>
            <div class="phone">{{ item.phone }}</div>
            <div class="meta">次数 {{ item.count }}　净重 {{ item.netWeight }}</div>
          </div>
          <div class="expand-tip">
            <span>{{ expandedKeys[driverKey(item)] ? '收起' : '展开记录' }}</span>
            <van-icon :name="expandedKeys[driverKey(item)] ? 'arrow-up' : 'arrow-down'" />
          </div>
        </div>
        <div v-if="expandedKeys[driverKey(item)]" class="records">
          <div v-for="record in recordMap[driverKey(item)] || []" :key="record.id" class="record">
            <div class="record-info">
              <div class="record-line">车牌 {{ record.plateNo }}</div>
              <div class="record-line">净重 {{ record.netWeight }}</div>
              <div class="record-line">{{ record.exitTime }}</div>
            </div>
            <van-button
              v-if="lijun"
              size="small"
              plain
              type="danger"
              :loading="deletingId === record.id"
              @click.stop="removeRecord(item, record)"
            >
              删除
            </van-button>
          </div>
          <div v-if="!(recordMap[driverKey(item)] && recordMap[driverKey(item)].length)" class="record-empty">
            暂无记录
          </div>
        </div>
      </div>
      <div v-if="!loading && !(summary.drivers && summary.drivers.length)" class="empty">暂无记录</div>
    </div>

    <div class="footer">
      <van-button type="primary" block color="#2F7CF6" :loading="exporting" @click="exportFile">
        导出
      </van-button>
      <van-button v-if="lijun" block plain type="primary" color="#2F7CF6" @click="router.push('/drivers')">
        司机账号管理
      </van-button>
      <van-button block plain type="primary" color="#2F7CF6" @click="logout">
        退出
      </van-button>
    </div>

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
  gap: 16px;
  min-height: calc(100vh - 46px);
  padding: 16px 16px 0;
  background: #f3f6fb;
}

.footer {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-top: auto;
  padding: 16px 0;
  background: #f3f6fb;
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
  background: #fff;
  border-radius: 8px;
}

.mode.active {
  color: #2f7cf6;
  background: #e8f1fe;
}

.row {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 0;
}

.label {
  flex-shrink: 0;
  color: #4b5563;
  font-size: 14px;
}

.value {
  flex: 1;
  color: #1f2937;
  font-size: 14px;
}

.totals {
  display: flex;
  gap: 12px;
}

.total {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 8px;
  padding: 12px;
  background: #fff;
  border-radius: 12px;
}

.num {
  color: #1f2937;
  font-size: 20px;
  font-weight: 600;
}

.list {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 12px;
}

.driver {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 14px;
  background: #fff;
  border-radius: 12px;
}

.driver-head {
  display: flex;
  align-items: center;
  gap: 12px;
}

.driver-info {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 6px;
}

.expand-tip {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: 4px;
  color: #2f7cf6;
  font-size: 13px;
}

.records {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding-top: 10px;
  border-top: 1px solid #eef2f7;
}

.record {
  display: flex;
  align-items: center;
  gap: 10px;
}

.record-info {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 4px;
}

.record-line {
  color: #4b5563;
  font-size: 13px;
}

.record-empty {
  color: #9ca3af;
  font-size: 13px;
  text-align: center;
}

.name {
  color: #1f2937;
  font-size: 16px;
}

.phone,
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

:deep(.van-button) {
  height: 44px;
  border-radius: 10px;
  font-size: 16px;
}

</style>

<style lang="scss">
.delete-dialog {
  background: #fff !important;

  .van-dialog__header {
    color: #1f2937 !important;
  }

  .van-dialog__message {
    color: #4b5563 !important;
  }

  .van-dialog__footer,
  .van-dialog__cancel,
  .van-dialog__confirm {
    background: #fff !important;
  }

  .van-dialog__cancel,
  .van-dialog__confirm {
    color: #1f2937 !important;
  }
}
</style>
