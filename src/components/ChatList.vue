<script setup>
import { ref, computed } from 'vue'
import { store, actions } from '../store'
import { formatListTime } from '../utils.js'

const emit = defineEmits(['open'])

const searchOn = ref(false)
const search = ref('')
const plusOpen = ref(false)
const renameId = ref(null)
const renameText = ref('')

const sortedWorks = computed(() => [...store.works].sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0)))
const filtered = computed(() => {
  const q = search.value.trim()
  if (!q) return sortedWorks.value
  return sortedWorks.value.filter((w) => (w.chat?.name || '').includes(q))
})

function preview(w) {
  const last = [...(w.messages || [])].reverse().find((m) => (m.content || '').trim())
  if (!last) return '暂无消息'
  if (last.type === 'text') {
    const who = w.characters?.find((c) => c.id === last.senderId)?.name
    return w.chat?.isGroup && who ? `${who}：${last.content}` : last.content
  }
  return last.content
}

function open(w) {
  actions.openWork(w.id)
  emit('open')
}

function create(isGroup) {
  plusOpen.value = false
  actions.createWork(isGroup)
  emit('open')
}

/* 长按 500ms 弹出操作；松开早于 500ms 视为点击进入 */
let pressTimer = null
function onDown(w) {
  cancelPress()
  pressTimer = setTimeout(() => {
    pressTimer = null
    renameId.value = w.id
    renameText.value = w.chat.name
  }, 500)
}
function onUp(w) {
  if (pressTimer) {
    clearTimeout(pressTimer)
    pressTimer = null
    open(w)
  }
}
function cancelPress() {
  if (pressTimer) {
    clearTimeout(pressTimer)
    pressTimer = null
  }
}

function confirmRename() {
  if (renameId.value) actions.renameWork(renameId.value, renameText.value)
  renameId.value = null
}
function removeWork(w) {
  if (confirm(`删除聊天「${w.chat.name}」？此操作不可恢复。`)) actions.deleteWork(w.id)
}

/* 群头像：1 人大图 / 2-4 人四宫格 / 5-9 人九宫格 */
function avatarGrid(chars) {
  const list = (chars || []).slice(0, 9)
  if (list.length <= 1) return { cells: list.length ? list : [null], cols: 1 }
  if (list.length <= 4) return { cells: [...list, ...Array(4 - list.length).fill(null)].slice(0, 4), cols: 2 }
  return { cells: [...list, ...Array(9 - list.length).fill(null)], cols: 3 }
}
</script>

<template>
  <div class="cl-page">
    <!-- 顶栏 -->
    <div class="cl-nav">
      <span class="cl-title">微信</span>
      <div class="cl-actions">
        <button class="cl-icon" title="搜索" @click="searchOn = !searchOn; if (!searchOn) search = ''">
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round">
            <circle cx="8" cy="8" r="5.4" />
            <path d="M12.2 12.2 16 16" />
          </svg>
        </button>
        <button class="cl-icon" title="新建聊天" @click="plusOpen = true">
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round">
            <circle cx="9" cy="9" r="7.4" />
            <path d="M9 5.6v6.8M5.6 9h6.8" />
          </svg>
        </button>
      </div>
    </div>

    <!-- 搜索框 -->
    <div v-if="searchOn" class="cl-search">
      <input v-model="search" placeholder="搜索聊天名称" />
    </div>

    <!-- 列表 -->
    <div class="cl-list">
      <div
        v-for="w in filtered"
        :key="w.id"
        class="cl-row"
        @pointerdown="onDown(w)"
        @pointerup.prevent="onUp(w)"
        @pointercancel="cancelPress"
        @pointerleave="cancelPress"
        @contextmenu.prevent
      >
        <div class="cl-avatar" :style="{ gridTemplateColumns: `repeat(${avatarGrid(w.characters).cols}, 1fr)` }">
          <template v-for="(c, i) in avatarGrid(w.characters).cells" :key="i">
            <img v-if="c && c.avatar" :src="c.avatar" alt="" />
            <span v-else-if="c" class="cl-avatar-cell" :style="{ background: c.color || '#9aa7b5' }">{{ c.name.trim().slice(0, 1) || '?' }}</span>
            <span v-else class="cl-avatar-cell empty"></span>
          </template>
        </div>
        <div class="cl-main">
          <div class="cl-row-top">
            <span class="cl-name">{{ w.chat.name }}</span>
            <span class="cl-time">{{ formatListTime(w.updatedAt) }}</span>
          </div>
          <div class="cl-preview">{{ preview(w) }}</div>
        </div>
      </div>

      <div v-if="!filtered.length" class="cl-empty">
        {{ store.works.length ? '没有匹配的聊天' : '还没有聊天记录' }}<br />
        点右上角「＋」开始一段新的对话
      </div>
    </div>

    <!-- ＋ 菜单 -->
    <Transition name="m-fade">
      <div v-if="plusOpen" class="m-mask" @click="plusOpen = false">
        <div class="m-sheet" @click.stop>
          <div class="m-sheet-title">新建聊天</div>
          <button class="m-act-row" @click="create(true)">👥 新建群聊（多角色）</button>
          <button class="m-act-row" @click="create(false)">💬 新建私聊（两人对话）</button>
        </div>
      </div>
    </Transition>

    <!-- 长按：重命名 -->
    <Transition name="m-fade">
      <div v-if="renameId" class="m-mask" @click="renameId = null">
        <div class="m-sheet" @click.stop>
          <div class="m-sheet-title">重命名聊天</div>
          <input v-model="renameText" class="m-edit-text" maxlength="20" placeholder="聊天名称" @keydown.enter="confirmRename" />
          <div class="m-edit-ops">
            <button
              class="danger"
              @click="removeWork(store.works.find(w => w.id === renameId)); renameId = null"
            >
              删除聊天
            </button>
            <button class="primary" @click="confirmRename">保存</button>
          </div>
        </div>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.cl-page {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  background: #fff;
  padding-top: env(safe-area-inset-top);
}

/* 顶栏 */
.cl-nav {
  flex: none;
  height: 44px;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  background: #ededed;
  border-bottom: 0.5px solid #dcdcdc;
}
.cl-title {
  font-size: 16px;
  font-weight: 600;
  color: #111;
}
.cl-actions {
  position: absolute;
  right: 10px;
  top: 50%;
  transform: translateY(-50%);
  display: flex;
  gap: 4px;
}
.cl-icon {
  width: 34px;
  height: 34px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #111;
  border-radius: 8px;
  -webkit-tap-highlight-color: transparent;
}
.cl-icon:active {
  background: #e0e0e0;
}

/* 搜索 */
.cl-search {
  flex: none;
  padding: 8px 12px;
  background: #ededed;
}
.cl-search input {
  width: 100%;
  font-size: 16px;
  padding: 8px 12px;
  border-radius: 8px;
  border: none;
  background: #fff;
}

/* 列表 */
.cl-list {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  background: #fff;
}
.cl-row {
  position: relative;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  user-select: none;
  -webkit-user-select: none;
  -webkit-tap-highlight-color: transparent;
  cursor: pointer;
}
.cl-row:active {
  background: #ececec;
}
/* 分隔线与头像左对齐（微信样式） */
.cl-row + .cl-row::after {
  content: '';
  position: absolute;
  left: 72px;
  right: 0;
  top: 0;
  height: 0.5px;
  background: #ececec;
}
.cl-avatar {
  flex: none;
  width: 48px;
  height: 48px;
  display: grid;
  gap: 1.5px;
  background: #e6e6e6;
  border-radius: 6px;
  overflow: hidden;
}
.cl-avatar img,
.cl-avatar-cell {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 11px;
}
.cl-avatar-cell.empty {
  background: transparent;
}
.cl-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.cl-row-top {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
}
.cl-name {
  font-size: 16px;
  color: #111;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.cl-time {
  flex: none;
  font-size: 11px;
  color: #b2b2b2;
}
.cl-preview {
  font-size: 13px;
  color: #9a9a9a;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.cl-empty {
  text-align: center;
  color: #b2b2b2;
  font-size: 13px;
  line-height: 1.8;
  padding: 40% 20px 0;
}
</style>
