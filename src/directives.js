// 文本框高度随内容自适应
function fit(el) {
  el.style.height = 'auto'
  el.style.height = Math.min(el.scrollHeight, 300) + 'px'
}

export const vAutosize = {
  mounted: fit,
  updated: fit,
}
