<script setup lang="ts">
import { ref, computed, watch } from 'vue'
interface Props {
  show: boolean
  type?: 'time' | 'date' | 'picker' | 'custom'
  title?: string
  height?: string | number
  position?: 'bottom' | 'top' | 'left' | 'right'
  round?: boolean
  destroyOnClose?: boolean
  columns?: any[]
  value?: any
  filter?: any
}
const props = withDefaults(defineProps<Props>(), {
  type: 'time',
  title: '',
  height: '40%',
  position: 'bottom',
  round: true,
  destroyOnClose: true,
  columns: () => [],
})
const emit = defineEmits<{
  (e: 'update:show', val: boolean): void
  (e: 'update:value', val: any): void
  (e: 'confirm', val: any): void
  (e: 'cancel'): void
  (e: 'change', val: any): void
}>()

const innerValue = ref<any>(props.value)

watch(() => props.value, (val) => {
  innerValue.value = val
})
watch(innerValue, (val) => {
  emit('change', val)
})

const showProxy = computed({
  get: () => props.show,
  set: val => emit('update:show', val),
})

function normalizeConfirmValue(payload: any) {
  if (payload && typeof payload === 'object' && 'selectedValues' in payload) {
    return (payload as any).selectedValues
  }
  return payload
}

function onConfirm(payload?: any) {
  const v = normalizeConfirmValue(payload) ?? innerValue.value
  innerValue.value = v
  emit('update:value', v)
  emit('confirm', v)
  emit('update:show', false)
}
function onCancel() {
  emit('cancel')
  emit('update:show', false)
}
</script>

<template>
  <van-popup
    v-model:show="showProxy"
    :round="props.round"
    :position="props.position"
    :destroy-on-close="props.destroyOnClose"
    :style="{ height: typeof props.height === 'number' ? `${props.height}px` : String(props.height) }"
  >
    <template v-if="props.type === 'time'">
      <van-time-picker
        v-if="showProxy"
        v-model="innerValue"
        :title="props.title || '选择时间'"
        :filter="props.filter"
        @confirm="onConfirm"
        @cancel="onCancel"
      />
    </template>
    <template v-else-if="props.type === 'date'">
      <van-date-picker
        v-if="showProxy"
        v-model="innerValue"
        :title="props.title || '选择日期'"
        @confirm="onConfirm"
        @cancel="onCancel"
      />
    </template>
    <template v-else-if="props.type === 'picker'">
      <van-picker
        v-if="showProxy"
        v-model="innerValue"
        :columns="props.columns"
        :title="props.title"
        @confirm="onConfirm"
        @cancel="onCancel"
      />
    </template>
    <template v-else>
      <slot />
    </template>
  </van-popup>
</template>
