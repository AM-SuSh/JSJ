<script setup>
import { ref, computed, nextTick } from 'vue'
import { store } from '../store'
import { exportChatImage } from '../exporters.js'
import WeChatChat from './WeChatChat.vue'

// 平台样式注册表：新增平台时在这里挂上对应渲染组件即可
const platformRenderers = { wechat: WeChatChat }
const platformNames = { wechat: '微信' }
const renderer = computed(() => platformRenderers[store.project.platform] || WeChatChat)
const platformName = computed(() => platformNames[store.project.platform] || store.project.platform)

const screenRef = ref(null)
const exporting = ref(false)

async function exportImage() {
  if (exporting.value || !screenRef.value) return
  exporting.value = true
  const el = screenRef.value
  el.classList.add('exporting')
  await nextTick()
  await new Promise((r) => setTimeout(r, 80))
  try {
    await exportChatImage(el, store.project.title)
  } catch (err) {
    alert('导出失败：' + (err?.message || err))
  } finally {
    el.classList.remove('exporting')
    exporting.value = false
  }
}
</script>

<template>
  <section class="preview-col">
    <div class="preview-toolbar">
      <span class="preview-tip">预览 · {{ platformName }}样式</span>
      <button class="btn primary" :disabled="exporting || !store.project.messages.length" @click="exportImage">
        {{ exporting ? '导出中…' : '导出长图' }}
      </button>
    </div>
    <div class="preview-scroll">
      <div class="phone">
        <div ref="screenRef" class="phone-screen">
          <component :is="renderer" :project="store.project" />
        </div>
      </div>
    </div>
  </section>
</template>
