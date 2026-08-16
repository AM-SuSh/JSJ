<script setup>
import { ref } from 'vue'
import { store, actions } from '../store'
import { exportProjectJSON, importProjectFile } from '../exporters.js'
import CharacterPanel from './CharacterPanel.vue'
import MessagePanel from './MessagePanel.vue'
import PhonePreview from './PhonePreview.vue'

const fileInput = ref(null)

function onSwitchWork(e) {
  const id = e.target.value
  if (id === '__new__') {
    actions.createWork(true)
  } else {
    actions.openWork(id)
  }
}

function exportJSON() {
  if (!store.project) return
  exportProjectJSON(store.project, store.project.title).catch((err) => alert('导出失败：' + err.message))
}

async function onImportFile(e) {
  const file = e.target.files[0]
  e.target.value = ''
  if (!file) return
  try {
    await importProjectFile(file, actions)
  } catch (err) {
    alert('导入失败：' + err.message)
  }
}
</script>

<template>
  <div class="app">
    <header class="topbar">
      <span class="logo">📱 捡手机编辑器</span>
      <select v-if="store.works.length" class="work-select" :value="store.activeId" @change="onSwitchWork">
        <option v-for="w in store.works" :key="w.id" :value="w.id">{{ w.chat.name || '未命名' }}</option>
        <option value="__new__">＋ 新建聊天…</option>
      </select>
      <button v-else class="btn" @click="actions.createWork(true)">＋ 新建聊天</button>
      <template v-if="store.project">
        <input v-model.trim="store.project.title" class="title-input" placeholder="作品标题（用于导出文件命名）" />
        <div class="topbar-actions">
          <button class="btn" @click="fileInput.click()">导入 JSON</button>
          <button class="btn" @click="exportJSON">导出 JSON</button>
        </div>
      </template>
      <input ref="fileInput" type="file" accept="application/json,.json" hidden @change="onImportFile" />
    </header>
    <main v-if="store.project" class="main">
      <CharacterPanel />
      <MessagePanel />
      <PhonePreview />
    </main>
    <main v-else class="main main-empty">
      <button class="btn primary" @click="actions.createWork(true)">＋ 新建聊天记录</button>
    </main>
  </div>
</template>
