<script setup lang="ts">
import { showFailToast, showSuccessToast } from 'vant'
import { changePassword, loginByPassword } from '@/api/records'
import { findDriver } from '@/data/drivers'
import { isAdmin, setLogin } from '@/utils/login'
import 'vant/es/toast/style'

defineOptions({ name: 'Login' })

const router = useRouter()
const route = useRoute()
const name = ref('')
const password = ref('')
const submitting = ref(false)
const saving = ref(false)
const showPassword = ref(false)
const passwordForm = reactive<any>({
  name: '',
  oldPassword: '',
  newPassword: '',
})
const cardRef = ref<HTMLElement | null>(null)
const pageRef = ref<HTMLElement | null>(null)
const titles = ['嘉峪关德丰物流石灰石', '运输车辆出厂登记']

function keyboardOffset() {
  const viewport = window.visualViewport
  if (!viewport)
    return 0
  return Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop)
}

function updateKeyboardOffset() {
  const offset = showPassword.value ? keyboardOffset() : 0
  pageRef.value?.style.setProperty('--keyboard-offset', `${offset}px`)
}

function keepCardVisible() {
  nextTick(() => {
    cardRef.value?.scrollIntoView({ block: 'start' })
  })
}

function keepPasswordVisible() {
  updateKeyboardOffset()
  nextTick(() => {
    updateKeyboardOffset()
    const active = document.activeElement as HTMLElement | null
    active?.scrollIntoView({ block: 'nearest' })
  })
}

function onViewportChange() {
  if (showPassword.value) {
    keepPasswordVisible()
    return
  }
  keepCardVisible()
}

watch(showPassword, (show) => {
  if (!show)
    updateKeyboardOffset()
})

onMounted(() => {
  window.visualViewport?.addEventListener('resize', onViewportChange)
  window.visualViewport?.addEventListener('scroll', onViewportChange)
})

onUnmounted(() => {
  window.visualViewport?.removeEventListener('resize', onViewportChange)
  window.visualViewport?.removeEventListener('scroll', onViewportChange)
  pageRef.value?.style.removeProperty('--keyboard-offset')
})

function openPassword() {
  passwordForm.name = String(name.value).trim()
  passwordForm.oldPassword = ''
  passwordForm.newPassword = ''
  showPassword.value = true
}

async function savePassword() {
  const text = String(passwordForm.name).trim()
  if (!text) {
    showFailToast('请输入名字')
    return
  }
  if (!isAdmin({ name: text }) && !findDriver(text)) {
    showFailToast('未备案，无法修改')
    return
  }
  if (!String(passwordForm.oldPassword)) {
    showFailToast('请输入原密码')
    return
  }
  if (!String(passwordForm.newPassword)) {
    showFailToast('请输入新密码')
    return
  }

  saving.value = true
  try {
    await changePassword({
      name: text,
      oldPassword: String(passwordForm.oldPassword),
      newPassword: String(passwordForm.newPassword),
    })
    showSuccessToast('密码已修改')
    showPassword.value = false
    password.value = ''
  } catch (error: any) {
    showFailToast(error?.message || '修改失败')
  } finally {
    saving.value = false
  }
}

async function submit() {
  const text = String(name.value).trim()
  if (!text) {
    showFailToast('请输入名字')
    return
  }
  if (!String(password.value)) {
    showFailToast('请输入密码')
    return
  }

  submitting.value = true
  try {
    if (isAdmin({ name: text })) {
      await loginByPassword({ name: text, password: String(password.value) })
      setLogin({ name: text, role: 'admin' })
      router.replace(String(route.query.redirect || '/summary'))
      return
    }

    const driver = findDriver(text)
    if (!driver) {
      showFailToast('未备案，无法登录')
      return
    }

    await loginByPassword({ name: driver.name, password: String(password.value) })
    setLogin({ name: driver.name, phone: driver.phone, role: 'driver' })
    const redirect = String(route.query.redirect || '/register')
    router.replace(redirect === '/summary' ? '/register' : redirect)
  } catch (error: any) {
    showFailToast(error?.message || '登录失败')
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div ref="pageRef" class="page">
    <div ref="cardRef" class="card">
      <div class="title">
        <div v-for="item in titles" :key="item">{{ item }}</div>
      </div>
      <div class="row">
        <div class="label">名字</div>
        <van-field
          v-model="name"
          placeholder="请输入名字"
          :border="false"
          class="field"
          @focus="keepCardVisible"
        />
      </div>
      <div class="row">
        <div class="label">密码</div>
        <van-field
          v-model="password"
          type="password"
          placeholder="请输入密码"
          :border="false"
          class="field"
          @focus="keepCardVisible"
        />
      </div>
      <van-button type="primary" block color="#2F7CF6" :loading="submitting" @click="submit">
        进入
      </van-button>
      <div class="link" @click="openPassword">修改密码</div>
    </div>

    <van-popup v-model:show="showPassword" position="bottom" round class="edit-popup">
      <div class="edit">
        <div class="edit-title">修改密码</div>
        <div class="row">
          <div class="label">名字</div>
          <van-field
            v-model="passwordForm.name"
            placeholder="请输入名字"
            :border="false"
            class="field"
            @focus="keepPasswordVisible"
          />
        </div>
        <div class="row">
          <div class="label">原密码</div>
          <van-field
            v-model="passwordForm.oldPassword"
            type="password"
            placeholder="请输入原密码"
            :border="false"
            class="field"
            @focus="keepPasswordVisible"
          />
        </div>
        <div class="row">
          <div class="label">新密码</div>
          <van-field
            v-model="passwordForm.newPassword"
            type="password"
            placeholder="请输入新密码"
            :border="false"
            class="field"
            @focus="keepPasswordVisible"
          />
        </div>
        <van-button type="primary" block color="#2F7CF6" :loading="saving" @click="savePassword">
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
  align-items: center;
  justify-content: flex-start;
  min-height: 100%;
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

.title {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  color: #1f2937;
  font-size: 18px;
  font-weight: 600;
  line-height: 1.5;
  text-align: center;
}

.row {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 16px;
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

.link {
  color: #2f7cf6;
  font-size: 15px;
  text-align: center;
}

.edit-popup {
  bottom: var(--keyboard-offset, 0px);
  max-height: calc(100% - var(--keyboard-offset, 0px));
  background: #fff;
}

.edit {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 16px;
  background: #fff;
}

.edit-title {
  color: #1f2937;
  font-size: 16px;
  font-weight: 600;
  text-align: center;
}

.edit .row {
  margin-top: 0;
}
</style>
