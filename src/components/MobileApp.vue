<script setup>
import { ref, computed, watch, nextTick } from 'vue'
import { store, actions } from '../store'
import { vAutosize } from '../directives.js'
import { exportChatImage, exportProjectJSON, importProjectFile } from '../exporters.js'
import { uid, nowHM } from '../utils.js'
import WeChatChat from './WeChatChat.vue'
import CharacterPanel from './CharacterPanel.vue'
import ChatList from './ChatList.vue'

const page = ref('list') // list 消息列表 / chat 聊天创作

const draft = ref('')
const senderId = ref('')

const characters = computed(() => store.project?.characters || [])
const sender = computed(() => characters.value.find((c) => c.id === senderId.value))

watch(
  () => [store.activeId, store.project?.characters.map((c) => c.id).join(',')],
  () => {
    if (!characters.value.some((c) => c.id === senderId.value)) {
      senderId.value = store.project?.selfId || characters.value[0]?.id || ''
    }
  },
  { immediate: true }
)

function send() {
  const text = draft.value.trim()
  if (!text || !senderId.value || !store.project) return
  actions.addMessage({ id: uid('m'), type: 'text', senderId: senderId.value, content: text })
  draft.value = ''
}

/* ---------- 面板开关 ---------- */
const pickerOpen = ref(false) // 切换说话身份
const plusOpen = ref(false) // 插入时间线/系统消息
const drawerOpen = ref(false) // 设置抽屉
const sheetMsgId = ref(null) // 正在编辑的消息
const renameOpen = ref(false) // 重命名当前聊天
const renameText = ref('')
const deleteOpen = ref(false) // 删除当前聊天
const sheetMsg = computed(() => store.project?.messages.find((m) => m.id === sheetMsgId.value) || null)

function insertTime() {
  plusOpen.value = false
  const m = { id: uid('m'), type: 'time', content: nowHM() }
  actions.addMessage(m)
  sheetMsgId.value = m.id
}
function insertSystem() {
  plusOpen.value = false
  const m = { id: uid('m'), type: 'system', content: '' }
  actions.addMessage(m)
  sheetMsgId.value = m.id
}

/* ---------- 重命名 / 删除当前聊天 ---------- */
function openRename() {
  renameText.value = store.project.chat.name
  drawerOpen.value = false
  renameOpen.value = true
}
function confirmRename() {
  actions.renameWork(store.project.id, renameText.value)
  renameOpen.value = false
}
function confirmDelete() {
  actions.deleteWork(store.project.id)
  deleteOpen.value = false
  page.value = 'list'
}

/* ---------- 导出 ---------- */
const exportNode = ref(null)
const exporting = ref(false)
const jsonInput = ref(null)

async function exportImage() {
  if (exporting.value || !exportNode.value) return
  exporting.value = true
  drawerOpen.value = false
  await nextTick()
  await new Promise((r) => setTimeout(r, 80))
  try {
    await exportChatImage(exportNode.value, store.project.title)
  } catch (err) {
    alert('导出失败：' + (err?.message || err))
  } finally {
    exporting.value = false
  }
}

function exportJSON() {
  exportProjectJSON(store.project, store.project.title).catch((err) => alert('导出失败：' + err.message))
}

async function onImportFile(e) {
  const file = e.target.files[0]
  e.target.value = ''
  if (!file) return
  try {
    await importProjectFile(file, actions)
    drawerOpen.value = false
  } catch (err) {
    alert('导入失败：' + err.message)
  }
}
</script>

<template>
  <div class="m-app">
    <Transition :name="page === 'chat' ? 'm-push' : 'm-pop'" mode="out-in">
      <!-- 消息列表首页 -->
      <ChatList v-if="page === 'list'" key="list" class="m-page" @open="page = 'chat'" />

      <!-- 聊天创作页 -->
      <div v-else-if="store.project" key="chat" class="m-page m-chatpage">
        <WeChatChat
          class="m-chat"
          :project="store.project"
          :show-status-bar="false"
          interactive
          @select="(m) => (sheetMsgId = m.id)"
          @menu="drawerOpen = true"
          @back="page = 'list'"
        />

        <!-- 底部输入条 -->
        <div class="m-composer">
          <div class="m-composer-row">
            <button class="m-ident" @click="pickerOpen = true">
              <img v-if="sender && sender.avatar" :src="sender.avatar" alt="" />
              <span v-else-if="sender" class="m-ident-fallback" :style="{ background: sender.color || '#9aa7b5' }">{{
                sender.name.trim().slice(0, 1) || '?'
              }}</span>
              <span class="m-ident-name">{{ sender ? sender.name : '添加角色' }}</span>
            </button>
            <textarea
              v-model="draft"
              v-autosize
              rows="1"
              class="m-input"
              :disabled="!characters.length"
              placeholder="说点什么..."
            ></textarea>
            <button v-if="!draft.trim()" class="m-plus" title="插入时间线/系统消息" @click="plusOpen = true">＋</button>
            <button v-else class="m-send" :disabled="!senderId" @click="send">发送</button>
          </div>
        </div>

        <!-- 切换说话身份 -->
        <Transition name="m-fade">
          <div v-if="pickerOpen" class="m-mask" @click="pickerOpen = false">
            <div class="m-sheet" @click.stop>
              <div class="m-sheet-title">以谁的身份发送</div>
              <button
                v-for="c in characters"
                :key="c.id"
                class="m-ident-row"
                :class="{ on: c.id === senderId }"
                @click="senderId = c.id; pickerOpen = false"
              >
                <img v-if="c.avatar" :src="c.avatar" alt="" />
                <span v-else class="m-ident-fallback" :style="{ background: c.color || '#9aa7b5' }">{{ c.name.trim().slice(0, 1) || '?' }}</span>
                <span class="m-ident-row-name">{{ c.name || '未命名' }}</span>
                <span v-if="c.id === store.project.selfId" class="m-badge">手机主人</span>
                <span v-if="c.id === senderId" class="m-check">✓</span>
              </button>
            </div>
          </div>
        </Transition>

        <!-- 插入时间线 / 系统消息 -->
        <Transition name="m-fade">
          <div v-if="plusOpen" class="m-mask" @click="plusOpen = false">
            <div class="m-sheet" @click.stop>
              <div class="m-sheet-title">插入</div>
              <button class="m-act-row" @click="insertTime">🕒 时间分割线</button>
              <button class="m-act-row" @click="insertSystem">💬 系统消息（如：xx 加入群聊）</button>
            </div>
          </div>
        </Transition>

        <!-- 编辑消息 -->
        <Transition name="m-fade">
          <div v-if="sheetMsg" class="m-mask" @click="sheetMsgId = null">
            <div class="m-sheet" @click.stop>
              <div class="m-sheet-title">编辑消息</div>
              <div v-if="sheetMsg.type === 'text'" class="m-edit-row">
                <select v-model="sheetMsg.senderId" class="m-edit-sender">
                  <option v-for="c in characters" :key="c.id" :value="c.id">{{ c.name || '未命名' }}{{ c.id === store.project.selfId ? '（右）' : '' }}</option>
                </select>
                <textarea v-model="sheetMsg.content" v-autosize rows="2" class="m-edit-text" placeholder="消息内容"></textarea>
              </div>
              <div v-else class="m-edit-row">
                <span class="m-tag" :class="sheetMsg.type">{{ sheetMsg.type === 'time' ? '时间' : '系统' }}</span>
                <input v-model="sheetMsg.content" class="m-edit-text" :placeholder="sheetMsg.type === 'time' ? '如：昨天 20:30' : '如：李四 加入群聊'" />
              </div>
              <div class="m-edit-ops">
                <button @click="actions.moveMessage(sheetMsg.id, -1)">↑ 上移</button>
                <button @click="actions.moveMessage(sheetMsg.id, 1)">↓ 下移</button>
                <button class="danger" @click="actions.removeMessage(sheetMsg.id); sheetMsgId = null">删除</button>
                <button class="primary" @click="sheetMsgId = null">完成</button>
              </div>
            </div>
          </div>
        </Transition>

        <!-- 重命名当前聊天 -->
        <Transition name="m-fade">
          <div v-if="renameOpen" class="m-mask" @click="renameOpen = false">
            <div class="m-sheet" @click.stop>
              <div class="m-sheet-title">重命名聊天</div>
              <input v-model="renameText" class="m-edit-text" maxlength="20" placeholder="聊天名称" @keydown.enter="confirmRename" />
              <div class="m-edit-ops">
                <button @click="renameOpen = false">取消</button>
                <button class="primary" @click="confirmRename">保存</button>
              </div>
            </div>
          </div>
        </Transition>

        <!-- 删除当前聊天 -->
        <Transition name="m-fade">
          <div v-if="deleteOpen" class="m-mask" @click="deleteOpen = false">
            <div class="m-sheet" @click.stop>
              <div class="m-sheet-title">删除聊天</div>
              <p class="m-delete-tip">删除「{{ store.project.chat.name }}」后无法恢复，可先导出 JSON 备份。</p>
              <div class="m-edit-ops">
                <button @click="deleteOpen = false">取消</button>
                <button class="danger" @click="confirmDelete">删除</button>
              </div>
            </div>
          </div>
        </Transition>

        <!-- 设置抽屉 -->
        <Transition name="m-drawer-t">
          <div v-if="drawerOpen" class="m-mask" @click="drawerOpen = false">
            <div class="m-drawer" @click.stop>
              <div class="m-drawer-head">
                <span>聊天设置</span>
                <button class="m-close" @click="drawerOpen = false">✕</button>
              </div>
              <div class="m-drawer-body">
                <div class="m-drawer-sec">
                  <div class="m-drawer-label">作品标题（用于导出文件命名）</div>
                  <input v-model.trim="store.project.title" class="m-drawer-input" placeholder="未命名作品" />
                </div>
                <div class="m-drawer-sec grow">
                  <CharacterPanel class="m-drawer-chars" />
                </div>
                <div class="m-drawer-sec">
                  <button class="m-btn-primary block" :disabled="exporting || !store.project.messages.length" @click="exportImage">
                    {{ exporting ? '导出中…' : '导出长图' }}
                  </button>
                  <div class="m-drawer-io">
                    <button class="m-btn" @click="jsonInput.click()">导入 JSON</button>
                    <button class="m-btn" @click="exportJSON">导出 JSON</button>
                  </div>
                  <input ref="jsonInput" type="file" accept="application/json,.json" hidden @change="onImportFile" />
                  <div class="m-drawer-io">
                    <button class="m-btn" @click="openRename">重命名聊天</button>
                    <button class="m-btn m-btn-danger" @click="drawerOpen = false; deleteOpen = true">删除聊天</button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Transition>
      </div>
    </Transition>

    <!-- 导出专用：带状态栏的完整渲染节点，脱离屏幕放置 -->
    <div v-if="store.project" class="m-export-node" aria-hidden="true">
      <div ref="exportNode" class="m-export-screen">
        <WeChatChat :project="store.project" />
      </div>
    </div>
  </div>
</template>

<style scoped>
.m-app {
  position: fixed;
  inset: 0;
  overflow: hidden;
  background: #ededed;
}

/* 两级页面容器与切换 */
.m-page {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  background: #fff;
  padding-top: env(safe-area-inset-top);
}
.m-chatpage {
  background: #ededed;
}
.m-chat {
  flex: 1;
  min-height: 0;
}

/* 底部输入条（微信样式） */
.m-composer {
  flex: none;
  background: #f7f7f7;
  border-top: 0.5px solid #e0e0e0;
  padding: 8px 10px calc(8px + env(safe-area-inset-bottom));
}
.m-composer-row {
  display: flex;
  align-items: flex-end;
  gap: 8px;
}
.m-ident {
  flex: none;
  width: 40px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  color: #7f8389;
  font-size: 10px;
  -webkit-tap-highlight-color: transparent;
}
.m-ident img,
.m-ident-fallback {
  width: 30px;
  height: 30px;
  border-radius: 5px;
  object-fit: cover;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 13px;
}
.m-ident-name {
  max-width: 48px;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.m-input {
  flex: 1;
  min-width: 0;
  font-size: 16px; /* 防聚焦缩放 */
  border-radius: 6px;
  border: none;
  padding: 8px 12px;
  line-height: 22px;
  max-height: 110px;
}
.m-plus {
  flex: none;
  width: 30px;
  height: 30px;
  border-radius: 50%;
  border: 1.6px solid #b7b7b7;
  color: #7f8389;
  font-size: 17px;
  line-height: 1;
  margin-bottom: 3px;
  -webkit-tap-highlight-color: transparent;
}
.m-plus:active {
  background: #e8e8e8;
}
.m-send {
  flex: none;
  height: 34px;
  padding: 0 14px;
  border-radius: 6px;
  background: #07c160;
  color: #fff;
  font-size: 14px;
  margin-bottom: 3px;
}
.m-send:disabled {
  opacity: 0.5;
}

/* 身份选择列表 */
.m-ident-row {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 10px 4px;
}
.m-ident-row + .m-ident-row {
  border-top: 0.5px solid #f0f2f5;
}
.m-ident-row img,
.m-ident-row .m-ident-fallback {
  width: 40px;
  height: 40px;
  border-radius: 5px;
  flex: none;
  font-size: 17px;
}
.m-ident-row-name {
  flex: 1;
  text-align: left;
  font-size: 15px;
  color: #111;
}
.m-ident-row.on .m-ident-row-name {
  color: #07c160;
  font-weight: 600;
}
.m-badge {
  font-size: 11px;
  color: #8a919c;
  background: #f1f3f6;
  border-radius: 4px;
  padding: 2px 6px;
}
.m-check {
  color: #07c160;
  font-weight: 700;
}

/* 设置抽屉 */
.m-drawer {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  width: min(84vw, 360px);
  background: #fff;
  display: flex;
  flex-direction: column;
  border-radius: 14px 0 0 14px;
}
.m-drawer-head {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 16px;
  font-weight: 600;
  border-bottom: 0.5px solid #eef1f4;
}
.m-close {
  color: #9ca3af;
  font-size: 14px;
  padding: 4px 8px;
}
.m-drawer-body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 14px 16px calc(14px + env(safe-area-inset-bottom));
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.m-drawer-sec {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.m-drawer-sec.grow {
  flex: 1;
}
.m-drawer-label {
  font-size: 12px;
  color: #8a919c;
}
.m-drawer-input {
  width: 100%;
  font-size: 16px;
  padding: 9px 10px;
}
.m-drawer-chars {
  flex: 1;
  min-height: 0;
  border: none;
  border-radius: 0;
}
.m-drawer-io {
  display: flex;
  gap: 8px;
}

/* 移动端按钮 */
.m-btn {
  flex: 1;
  height: 40px;
  border-radius: 10px;
  border: none;
  background: #f2f3f5;
  color: #333;
  font-size: 15px;
}
.m-btn:active {
  background: #e5e7ea;
}
.m-btn-danger {
  color: #e64340;
}
.m-delete-tip {
  margin: 0;
  font-size: 14px;
  color: #555;
  line-height: 1.6;
  text-align: center;
}
.m-btn-primary {
  width: 100%;
  height: 44px;
  border-radius: 10px;
  border: none;
  background: #07c160;
  color: #fff;
  font-size: 16px;
}
.m-btn-primary:active {
  background: #06ad56;
}
.m-btn-primary:disabled {
  opacity: 0.5;
}

/* 页面推入/推出（微信式） */
.m-push-enter-active,
.m-push-leave-active,
.m-pop-enter-active,
.m-pop-leave-active {
  transition: transform 0.26s ease;
}
.m-push-enter-from {
  transform: translateX(100%);
}
.m-push-leave-to {
  transform: translateX(-26%);
}
.m-pop-enter-from {
  transform: translateX(-26%);
}
.m-pop-leave-to {
  transform: translateX(100%);
}

/* 导出专用渲染节点：屏幕外，自然高度 */
.m-export-node {
  position: absolute;
  top: 0;
  left: -9999px;
  width: 375px;
}
.m-export-screen {
  width: 375px;
  background: #ededed;
}

/* 抽屉滑入动画 */
.m-drawer-t-enter-active,
.m-drawer-t-leave-active {
  transition: opacity 0.18s ease;
}
.m-drawer-t-enter-active .m-drawer {
  transition: transform 0.24s ease;
}
.m-drawer-t-leave-active .m-drawer {
  transition: transform 0.18s ease;
}
.m-drawer-t-enter-from,
.m-drawer-t-leave-to {
  opacity: 0;
}
.m-drawer-t-enter-from .m-drawer,
.m-drawer-t-leave-to .m-drawer {
  transform: translateX(100%);
}
</style>
