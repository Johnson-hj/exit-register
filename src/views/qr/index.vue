<script setup lang="ts">
import QRCode from 'qrcode'
import { getRegisterUrl } from '@/api/records'

defineOptions({ name: 'Qr' })

const registerUrl = ref('')
const qrImage = ref('')

onMounted(async () => {
  const res = getRegisterUrl()
  registerUrl.value = res?.data?.url ?? ''
  if (registerUrl.value) {
    qrImage.value = await QRCode.toDataURL(registerUrl.value, {
      width: 280,
      margin: 1,
    })
  }
})
</script>

<template>
  <div class="page">
    <div class="card">
      <div class="title">请司机扫码登记</div>
      <img v-if="qrImage" class="qr" :src="qrImage" alt="出厂登记二维码">
      <div class="url">{{ registerUrl }}</div>
    </div>
  </div>
</template>

<style scoped>
.page {
  display: flex;
  justify-content: center;
  min-height: 100%;
  padding: 16px;
  background: #f5f7fa;
}

.card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  width: 100%;
  padding: 20px 16px;
  background: #fff;
}

.title {
  font-size: 16px;
  font-weight: 600;
}

.qr {
  width: 280px;
  height: 280px;
}

.url {
  width: 100%;
  color: #4b5563;
  font-size: 13px;
  word-break: break-all;
  text-align: center;
}
</style>
