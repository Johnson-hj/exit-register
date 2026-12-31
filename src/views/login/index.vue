<script setup lang="ts">
import { showFailToast } from 'vant'
import { findDriver } from '@/data/drivers'
import { setLogin } from '@/utils/login'
import 'vant/es/toast/style'

defineOptions({ name: 'Login' })

const router = useRouter()
const route = useRoute()
const name = ref('')
const submitting = ref(false)

function submit() {
  const text = String(name.value).trim()
  if (!text) {
    showFailToast('请输入名字')
    return
  }

  submitting.value = true
  if (text === 'admin') {
    setLogin({ name: 'admin', role: 'admin' })
    router.replace(String(route.query.redirect || '/summary'))
    submitting.value = false
    return
  }

  const driver = findDriver(text)
  if (!driver) {
    showFailToast('未备案，无法登录')
    submitting.value = false
    return
  }

  setLogin({ name: driver.name, phone: driver.phone, role: 'driver' })
  const redirect = String(route.query.redirect || '/register')
  router.replace(redirect === '/summary' ? '/register' : redirect)
  submitting.value = false
}
</script>

<template>
  <div class="page">
    <div class="card">
      <div class="row">
        <div class="label">名字</div>
        <van-field
          v-model="name"
          placeholder="请输入名字"
          :border="false"
          class="field"
        />
      </div>
      <van-button type="primary" block color="#2F7CF6" :loading="submitting" @click="submit">
        进入
      </van-button>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.page {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: calc(100vh - 46px);
  padding: 24px 16px;
  background: #f3f6fb;
}

.card {
  display: flex;
  flex-direction: column;
  gap: 20px;
  width: 100%;
  padding: 24px 16px;
  background: #fff;
  border-radius: 16px;
}

.row {
  display: flex;
  align-items: center;
  gap: 12px;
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
  font-size: 15px;
}
</style>
