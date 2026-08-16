<script setup>
import { ref } from 'vue'
import { store, actions } from '../store'
import { fileToAvatar } from '../utils'

const fileInput = ref(null)
let uploadTargetId = null

function pickAvatar(id) {
  uploadTargetId = id
  fileInput.value.click()
}

async function onFile(e) {
  const file = e.target.files[0]
  e.target.value = ''
  if (!file || !uploadTargetId) return
  try {
    actions.updateCharacter(uploadTargetId, { avatar: await fileToAvatar(file) })
  } catch {
    alert('头像读取失败，请换一张图片')
  }
}

function removeChar(c) {
  if (!confirm(`删除角色「${c.name}」及其全部消息？`)) return
  actions.removeCharacter(c.id)
}
</script>

<template>
  <section class="panel">
    <div class="panel-head">聊天设置</div>
    <div class="panel-sec">
      <label class="field"><span>聊天名称</span><input v-model.trim="store.project.chat.name" maxlength="20" placeholder="如：相亲相爱一家人" /></label>
      <label class="field"><span>状态栏时间</span><input v-model="store.project.chat.statusBarTime" maxlength="10" placeholder="09:41" /></label>
      <label class="check"><input type="checkbox" v-model="store.project.chat.isGroup" />群聊模式（显示成员数和昵称）</label>
    </div>
    <div class="panel-head">角色（{{ store.project.characters.length }}）</div>
    <div class="panel-scroll">
      <div v-for="c in store.project.characters" :key="c.id" class="char-row">
        <button class="avatar-btn" title="点击上传头像" @click="pickAvatar(c.id)">
          <img v-if="c.avatar" :src="c.avatar" alt="" />
          <span v-else class="avatar-fallback" :style="{ background: c.color || '#9aa7b5' }">{{ c.name.trim().slice(0, 1) || '?' }}</span>
        </button>
        <div class="char-main">
          <input v-model="c.name" class="char-name" maxlength="12" placeholder="角色昵称" />
          <button class="self-btn" :class="{ on: c.id === store.project.selfId }" @click="actions.setSelf(c.id)">
            {{ c.id === store.project.selfId ? '✓ 手机主人（右侧气泡）' : '设为手机主人' }}
          </button>
        </div>
        <button class="icon-btn danger" title="删除角色" @click="removeChar(c)">✕</button>
      </div>
      <button class="btn block" @click="actions.addCharacter()">＋ 添加角色</button>
      <input ref="fileInput" type="file" accept="image/*" hidden @change="onFile" />
    </div>
  </section>
</template>
