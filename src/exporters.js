import { toPng } from 'html-to-image'
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem'
import { Share } from '@capacitor/share'
import { download } from './utils.js'

// 安卓 App 内走「写入缓存 + 系统分享」，浏览器里保持直接下载
function isNative() {
  return !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform())
}

async function shareOrDownload(filename, base64, mime, plainText) {
  if (isNative()) {
    const opts = { path: filename, directory: Directory.Cache }
    const result = plainText
      ? await Filesystem.writeFile({ ...opts, data: plainText, encoding: Encoding.UTF8 })
      : await Filesystem.writeFile({ ...opts, data: base64 })
    await Share.share({ title: filename, url: result.uri, dialogTitle: '分享或保存' })
  } else if (plainText) {
    download(filename, URL.createObjectURL(new Blob([plainText], { type: 'application/json' })))
  } else {
    download(filename, `data:${mime};base64,${base64}`)
  }
}

export function safeFilename(s) {
  return (s || '').replace(/[\\/:*?"<>|]/g, '_').trim() || '未命名作品'
}

export async function exportChatImage(el, title) {
  const dataUrl = await toPng(el, { pixelRatio: 2, backgroundColor: '#ededed' })
  await shareOrDownload(`${safeFilename(title)}.png`, dataUrl.split(',')[1], 'image/png', null)
}

export async function exportProjectJSON(project, title) {
  const text = JSON.stringify(project, null, 2)
  await shareOrDownload(`${safeFilename(title)}.json`, null, null, text)
}

export async function importProjectFile(file, actions) {
  const obj = JSON.parse(await file.text())
  actions.importJSON(obj)
}
