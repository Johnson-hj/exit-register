<script setup lang="ts">
import NavBar from '@/components/nav-bar/index.vue'
import { useCachedViewStore } from '@/store/modules/cached-view'
import { useDarkModeStore } from '@/store/modules/dark-mode'

const cachedViewStore = useCachedViewStore()
const { cachedViewList } = storeToRefs(cachedViewStore)

const darkModeStore = useDarkModeStore()
const { theme } = storeToRefs(darkModeStore)
// const route = useRoute()
</script>

<template>
  <div class="app-wrapper">
    <van-config-provider :theme="theme">
      <!-- <NavBar /> -->
      <!-- <NavBar v-if="route.name !== 'Login'" /> -->
      <router-view v-slot="{ Component }">
        <keep-alive :include="cachedViewList">
          <component :is="Component" />
        </keep-alive>
      </router-view>
    </van-config-provider>
  </div>
</template>

<style lang="less" scoped>
@import "@/styles/mixin.less";

.app-wrapper {
  .clearfix();
  position: relative;
  height: 100%;
  width: 100%;
  background: #f3f6fb;
}

:deep(.van-nav-bar) {
  background: #f3f6fb;
}

:deep(.van-nav-bar__title) {
  color: #1f2937;
  font-weight: 600;
}
</style>
