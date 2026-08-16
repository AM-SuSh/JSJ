import { reactive, watch } from 'vue'
import { uid } from './utils.js'

const STORAGE_KEY = 'jsj-works-v2'
const LEGACY_KEY = 'jsj-project-v1' // 单作品旧结构，仅作迁移来源，不删除（便于回滚）

const AVATAR_COLORS = ['#6ea8f7', '#f5a97b', '#87d987', '#f0a3c8', '#b3a3f2', '#f2d06b', '#7ccccc', '#e59aa0']

export function defaultWork(name = '新聊天', isGroup = true) {
  const self = { id: uid('c'), name: '我', avatar: null, color: '#6ea8f7' }
  const other = { id: uid('c'), name: '对方', avatar: null, color: '#f5a97b' }
  return {
    version: 1,
    id: uid('w'),
    title: name,
    platform: 'wechat',
    selfId: self.id,
    chat: { name, isGroup, statusBarTime: '09:41' },
    characters: [self, other],
    messages: [],
    updatedAt: Date.now(),
  }
}

// 旧单作品数据 → 作品对象（迁移用，导出以便单测）
export function parseLegacyProject(raw) {
  try {
    const p = JSON.parse(raw)
    if (!Array.isArray(p.characters) || !Array.isArray(p.messages) || !p.chat) return null
    return { ...p, id: uid('w'), updatedAt: Date.now() }
  } catch {
    return null
  }
}

function validWork(w) {
  return w && Array.isArray(w.characters) && Array.isArray(w.messages) && w.chat
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const s = JSON.parse(raw)
      const works = Array.isArray(s.works) ? s.works.filter(validWork) : []
      if (works.length) {
        const activeId = works.some((w) => w.id === s.activeId) ? s.activeId : works[0].id
        return { works, activeId }
      }
      if (works.length === 0 && Array.isArray(s.works)) return { works: [], activeId: null }
    }
  } catch {
    /* 数据损坏则继续尝试迁移 */
  }
  try {
    const legacy = parseLegacyProject(localStorage.getItem(LEGACY_KEY) || '')
    if (legacy) return { works: [legacy], activeId: legacy.id }
  } catch {
    /* 忽略 */
  }
  const first = defaultWork('群聊')
  return { works: [first], activeId: first.id }
}

const initialState = loadState()

export const store = reactive({
  works: initialState.works,
  activeId: initialState.activeId,
  // 当前活跃作品；getter 保证依赖追踪，现有组件的 store.project 读法不变
  get project() {
    return this.works.find((w) => w.id === this.activeId) || null
  },
})

let saveTimer = null
let lastContent = null
let quotaWarned = false
watch(
  () => [store.works, store.activeId],
  () => {
    clearTimeout(saveTimer)
    saveTimer = setTimeout(() => {
      const content = JSON.stringify({ works: store.works, activeId: store.activeId })
      if (content === lastContent) return
      const active = store.works.find((w) => w.id === store.activeId)
      if (active) active.updatedAt = Date.now() // 盖章会多触发一轮保存，内容未变即自动收敛
      const stamped = JSON.stringify({ works: store.works, activeId: store.activeId })
      try {
        localStorage.setItem(STORAGE_KEY, stamped)
        lastContent = stamped
      } catch (e) {
        console.error('草稿保存失败', e)
        if (!quotaWarned) {
          quotaWarned = true
          alert('草稿保存失败（本地存储空间可能已满），请尽快「导出 JSON」备份作品。')
        }
      }
    }, 300)
  },
  { deep: true }
)

export const actions = {
  createWork(isGroup = true) {
    const w = defaultWork(isGroup ? '新聊天' : '新私聊', isGroup)
    store.works.push(w)
    store.activeId = w.id
    return w
  },
  openWork(id) {
    if (store.works.some((w) => w.id === id)) store.activeId = id
  },
  deleteWork(id) {
    const i = store.works.findIndex((w) => w.id === id)
    if (i === -1) return
    store.works.splice(i, 1)
    if (store.activeId === id) store.activeId = null
  },
  renameWork(id, name) {
    const w = store.works.find((w) => w.id === id)
    if (w && name.trim()) w.chat.name = name.trim().slice(0, 20)
  },
  addCharacter() {
    const p = store.project
    if (!p) return
    const c = {
      id: uid('c'),
      name: `角色${p.characters.length + 1}`,
      avatar: null,
      color: AVATAR_COLORS[p.characters.length % AVATAR_COLORS.length],
    }
    p.characters.push(c)
    if (!p.selfId) p.selfId = c.id
    return c
  },
  removeCharacter(id) {
    const p = store.project
    if (!p) return
    const i = p.characters.findIndex((c) => c.id === id)
    if (i === -1) return
    p.characters.splice(i, 1)
    p.messages = p.messages.filter((m) => m.senderId !== id)
    if (p.selfId === id) p.selfId = p.characters[0]?.id ?? null
  },
  setSelf(id) {
    if (store.project?.characters.some((c) => c.id === id)) store.project.selfId = id
  },
  updateCharacter(id, patch) {
    const c = store.project?.characters.find((c) => c.id === id)
    if (c) Object.assign(c, patch)
  },
  addMessage(msg) {
    store.project?.messages.push(msg)
  },
  removeMessage(id) {
    const p = store.project
    if (!p) return
    const i = p.messages.findIndex((m) => m.id === id)
    if (i !== -1) p.messages.splice(i, 1)
  },
  moveMessage(id, dir) {
    const ms = store.project?.messages
    if (!ms) return
    const i = ms.findIndex((m) => m.id === id)
    const j = i + dir
    if (i === -1 || j < 0 || j >= ms.length) return
    ;[ms[i], ms[j]] = [ms[j], ms[i]]
  },
  // 导入总是建立一条新聊天记录，不覆盖当前作品
  importJSON(obj) {
    if (!validWork(obj)) throw new Error('不是有效的作品文件')
    const w = { ...obj, id: uid('w'), updatedAt: Date.now() }
    store.works.push(w)
    store.activeId = w.id
    return w
  },
}
