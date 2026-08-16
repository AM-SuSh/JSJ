<script setup>
import { ref, computed, watch, nextTick } from 'vue'
import { store, actions } from '../store'
import { vAutosize } from '../directives.js'
import { uid, nowHM } from '../utils.js'

const draft = ref('')
const senderId = ref('')
const listRef = ref(null)
const characters = computed(() => store.project.characters)

watch(
  () => store.project.characters.map((c) => c.id).join(','),
  () => {
    if (!characters.value.some((c) => c.id === senderId.value)) {
      senderId.value = store.project.selfId || characters.value[0]?.id || ''
    }
  },
  { immediate: true }
)

function send() {
  const text = draft.value.trim()
  if (!text || !senderId.value) return
  actions.addMessage({ id: uid('m'), type: 'text', senderId: senderId.value, content: text })
  draft.value = ''
}
function onEnter(e) {
  // isComposing 期间是中文输入法选词，不当作发送
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
    e.preventDefault()
    send()
  }
}
function addTime() {
  actions.addMessage({ id: uid('m'), type: 'time', content: nowHM() })
}
function addSystem() {
  actions.addMessage({ id: uid('m'), type: 'system', content: '' })
}

watch(
  () => store.project.messages.length,
  () => nextTick(() => listRef.value?.scrollTo({ top: 1e9 }))
)
</script>

<template>
  <section class="panel">
    <div class="panel-head">消息（{{ store.project.messages.length }}）</div>
    <div ref="listRef" class="panel-scroll">
      <div v-if="!store.project.messages.length" class="msg-empty">
        还没有消息{{ characters.length ? '，在下方输入第一句对话吧' : '，请先在左侧添加角色' }}
      </div>
      <div v-for="(m, i) in store.project.messages" :key="m.id" class="msg-row">
        <template v-if="m.type === 'text'">
          <select v-model="m.senderId" class="msg-sender">
            <option v-for="c in characters" :key="c.id" :value="c.id">{{ c.name || '未命名' }}{{ c.id === store.project.selfId ? '（右）' : '' }}</option>
          </select>
          <textarea v-model="m.content" v-autosize class="msg-text" placeholder="消息内容"></textarea>
        </template>
        <template v-else>
          <span class="msg-tag" :class="m.type">{{ m.type === 'time' ? '时间' : '系统' }}</span>
          <input v-model="m.content" class="msg-text" :placeholder="m.type === 'time' ? '如：昨天 20:30' : '如：李四 加入群聊'" />
        </template>
        <div class="msg-ops">
          <button title="上移" :disabled="i === 0" @click="actions.moveMessage(m.id, -1)">↑</button>
          <button title="下移" :disabled="i === store.project.messages.length - 1" @click="actions.moveMessage(m.id, 1)">↓</button>
          <button class="danger" title="删除" @click="actions.removeMessage(m.id)">✕</button>
        </div>
      </div>
    </div>
    <div class="composer">
      <div class="composer-row">
        <select v-model="senderId" class="msg-sender">
          <option v-if="!characters.length" value="">请先添加角色</option>
          <option v-for="c in characters" :key="c.id" :value="c.id">{{ c.name || '未命名' }}{{ c.id === store.project.selfId ? '（右）' : '' }}</option>
        </select>
        <button class="btn" :disabled="!characters.length" @click="addTime">＋时间线</button>
        <button class="btn" :disabled="!characters.length" @click="addSystem">＋系统消息</button>
      </div>
      <div class="composer-row">
        <textarea v-model="draft" v-autosize class="msg-text" :disabled="!characters.length" placeholder="输入消息内容，Enter 发送，Shift+Enter 换行" @keydown="onEnter"></textarea>
        <button class="btn primary" :disabled="!characters.length" @click="send">发送</button>
      </div>
    </div>
  </section>
</template>
