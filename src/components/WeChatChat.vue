<script setup>
import { computed, ref, watch, onMounted } from 'vue'

const props = defineProps({
  project: { type: Object, required: true },
  showStatusBar: { type: Boolean, default: true },
  // 手机端「聊天即创作」模式：气泡/分割线可点选，右上菜单可点
  interactive: { type: Boolean, default: false },
})
const emit = defineEmits(['select', 'menu', 'back'])

const bodyRef = ref(null)
const memberCount = computed(() => props.project.characters.length)

const charMap = computed(() => {
  const m = new Map()
  for (const c of props.project.characters) m.set(c.id, c)
  return m
})
function char(id) {
  return charMap.value.get(id)
}

function scrollToBottom() {
  requestAnimationFrame(() => bodyRef.value?.scrollTo({ top: 1e9 }))
}
watch(() => props.project.messages.length, scrollToBottom)
onMounted(scrollToBottom)
</script>

<template>
  <div class="wc">
    <!-- 状态栏 -->
    <div v-if="showStatusBar" class="wc-status">
      <span class="wc-status-time">{{ project.chat.statusBarTime }}</span>
      <span class="wc-status-icons">
        <svg width="17" height="11" viewBox="0 0 17 11" fill="currentColor">
          <rect x="0" y="7" width="3" height="4" rx="0.5" />
          <rect x="4.5" y="5" width="3" height="6" rx="0.5" />
          <rect x="9" y="2.5" width="3" height="8.5" rx="0.5" />
          <rect x="13.5" y="0" width="3" height="11" rx="0.5" />
        </svg>
        <svg width="16" height="12" viewBox="0 0 16 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round">
          <path d="M1.5 4.4a9.6 9.6 0 0 1 13 0" />
          <path d="M4.1 7.1a5.9 5.9 0 0 1 7.8 0" />
          <circle cx="8" cy="10.2" r="1.3" fill="currentColor" stroke="none" />
        </svg>
        <svg width="25" height="12" viewBox="0 0 25 12">
          <rect x="0.5" y="0.5" width="20" height="11" rx="3" fill="none" stroke="currentColor" opacity="0.35" />
          <rect x="2" y="2" width="14" height="8" rx="1.6" fill="currentColor" />
          <path d="M22.5 4v4c1.3-.4 1.3-3.6 0-4z" fill="currentColor" opacity="0.35" />
        </svg>
      </span>
    </div>
    <!-- 导航栏 -->
    <div class="wc-nav">
      <span class="wc-back" :class="{ clickable: interactive }" @click="interactive && emit('back')">
        <svg width="13" height="21" viewBox="0 0 13 21" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M10.5 2 3.5 10.5 10.5 19" />
          <path d="M3.5 10.5H12" />
        </svg>
      </span>
      <span class="wc-title">{{ project.chat.name }}<template v-if="project.chat.isGroup">({{ memberCount }})</template></span>
      <span class="wc-menu" :class="{ clickable: interactive }" @click="interactive && emit('menu')">···</span>
    </div>
    <!-- 消息区 -->
    <div ref="bodyRef" class="wc-body">
      <div v-if="!project.messages.length" class="wc-empty">暂无消息，在中间面板开始创作</div>
      <template v-for="m in project.messages" :key="m.id">
        <div
          v-if="m.type === 'time' || m.type === 'system'"
          class="wc-center"
          :class="{ clickable: interactive }"
          @click="interactive && emit('select', m)"
        >{{ m.content }}</div>
        <div
          v-else-if="char(m.senderId)"
          class="wc-row"
          :class="{ right: m.senderId === project.selfId, clickable: interactive }"
          @click="interactive && emit('select', m)"
        >
          <img v-if="char(m.senderId).avatar" class="wc-avatar" :src="char(m.senderId).avatar" alt="" />
          <div v-else class="wc-avatar" :style="{ background: char(m.senderId).color || '#9aa7b5' }">{{ char(m.senderId).name.trim().slice(0, 1) || '?' }}</div>
          <div class="wc-col">
            <div v-if="project.chat.isGroup && m.senderId !== project.selfId" class="wc-name">{{ char(m.senderId).name }}</div>
            <div class="wc-bubble">{{ m.content }}</div>
          </div>
        </div>
      </template>
    </div>
  </div>
</template>

<style scoped>
.wc {
  flex: 1;
  min-height: 0;
  width: 100%;
  display: flex;
  flex-direction: column;
  background: #ededed;
  color: #111;
  font-family: -apple-system, 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', sans-serif;
}

/* 状态栏 */
.wc-status {
  flex: none;
  height: 30px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6px 14px 2px 22px;
}
.wc-status-time {
  font-size: 13px;
  font-weight: 600;
}
.wc-status-icons {
  display: flex;
  align-items: center;
  gap: 5px;
}

/* 导航栏 */
.wc-nav {
  flex: none;
  position: relative;
  height: 44px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-bottom: 1px solid #dcdcdc;
}
.wc-back {
  position: absolute;
  left: 12px;
  top: 50%;
  transform: translateY(-50%);
  display: flex;
}
.wc-title {
  font-size: 16px;
  font-weight: 600;
  max-width: 200px;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.wc-menu {
  position: absolute;
  right: 12px;
  top: 50%;
  transform: translateY(-50%);
  font-size: 15px;
  font-weight: 700;
  letter-spacing: 1.5px;
}
.wc-back.clickable {
  padding: 6px 8px 6px 0;
  margin-left: -6px;
  cursor: pointer;
}
.wc-menu.clickable {
  padding: 6px 4px;
  cursor: pointer;
}
.wc-row.clickable,
.wc-center.clickable {
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}
.wc-row.clickable:active .wc-bubble {
  filter: brightness(0.96);
}

/* 消息区 */
.wc-body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 4px 12px 24px;
  scrollbar-width: none;
}
.wc-body::-webkit-scrollbar {
  display: none;
}
.wc-center {
  text-align: center;
  font-size: 12px;
  color: #a5a5a5;
  margin: 12px 0 2px;
}
.wc-empty {
  text-align: center;
  color: #b3b3b3;
  font-size: 13px;
  margin-top: 40%;
}

/* 气泡行 */
.wc-row {
  display: flex;
  align-items: flex-start;
  margin-top: 12px;
}
.wc-row.right {
  flex-direction: row-reverse;
}
.wc-avatar {
  flex: none;
  width: 40px;
  height: 40px;
  border-radius: 5px;
  object-fit: cover;
  color: #fff;
  font-size: 17px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.wc-col {
  max-width: 219px;
  margin: 0 9px;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
}
.wc-row.right .wc-col {
  align-items: flex-end;
}
.wc-name {
  font-size: 11px;
  color: #8f8f8f;
  margin: 0 0 3px 3px;
}
.wc-bubble {
  position: relative;
  max-width: 100%;
  background: #fff;
  border-radius: 6px;
  padding: 8px 11px;
  font-size: 16px;
  line-height: 1.45;
  white-space: pre-wrap;
  overflow-wrap: break-word;
}
.wc-row.right .wc-bubble {
  background: #95ec69;
}
.wc-bubble::before {
  content: '';
  position: absolute;
  top: 13px;
  left: -6px;
  width: 0;
  height: 0;
  border-top: 5px solid transparent;
  border-bottom: 5px solid transparent;
  border-right: 6px solid #fff;
}
.wc-row.right .wc-bubble::before {
  left: auto;
  right: -6px;
  border-right: none;
  border-left: 6px solid #95ec69;
}
</style>
