# 捡手机编辑器 — 使用说明

一个「捡手机文学」创作工具：自由编排角色对话与群聊记录，实时预览微信聊天界面，一键导出长图 PNG。支持桌面浏览器与安卓 App 两种使用方式。

## 运行

需要 Node.js 18+（当前在 v22 上验证通过）。

```bash
npm install        # 首次安装依赖
npm run dev        # 启动开发服务器，浏览器打开提示的地址（默认 http://localhost:5173）
npm run build      # 产出静态站点到 dist/，可直接部署到 GitHub Pages 等任意静态托管
npm run preview    # 本地预览 build 产物
```

## 界面形态

按窗口宽度自动切换，同一份数据、同一套功能：

- **桌面端（≥1024px）**：三栏布局——左栏角色与聊天设置，中栏消息编辑，右栏手机样机预览；顶栏「聊天记录」下拉可切换/新建不同作品。
- **手机端（<1024px）**：微信式两级结构——
  - **消息列表首页**：每栏一条独立保存的聊天记录（群头像自动拼成微信式九宫格、最后一条消息预览、时间）；点栏目进入聊天，**长按**栏目可重命名/删除；右上「🔍」搜索、「＋」新建群聊/私聊。
  - **聊天创作页**：「聊天即创作」全屏形态——左上角返回键回列表；底部输入条左侧是**当前说话身份**（点头像可切换角色），输入后点「发送」；点「＋」插入**时间分割线**或**系统消息**；**点任意气泡/时间线/系统消息**即可编辑内容、更换发送者、上移、下移、删除；右上「**⋯**」打开设置抽屉：作品标题、聊天设置、角色管理、重命名/删除聊天、导出长图、JSON 导入导出。

### 功能说明（两端通用）

### 聊天设置（左栏上部）
- **聊天名称**：显示在预览顶栏，群聊模式下自动附带成员数，如 `群名(3)`。
- **状态栏时间**：手机状态栏左上角显示的时间，可自由填写（如 `昨天 23:47`）。
- **群聊模式**：勾选后显示成员数与发送者昵称；取消则为私聊样式（不显示昵称）。

### 角色（左栏下部）
- 点击头像可上传自定义头像（自动压缩为 128×128，控制存储体积）；不上传则显示彩色昵称首字。
- 「设为手机主人」：该角色的消息显示在右侧（绿色气泡），即"捡到的手机"的主人；其余角色一律左侧白色气泡。
- 删除角色会连带删除其全部消息（有确认提示）。

### 消息（中栏）
- 底部输入框选择发送者、输入内容，`Enter` 发送，`Shift+Enter` 换行；消息内可换行。
- `＋时间线`：插入灰色居中的时间分割（默认当前时间，可改写成 `昨天 20:30` 等任意文本）。
- `＋系统消息`：插入灰色居中的系统提示，如 `xx 撤回了一条消息`、`xx 邀请 xx 加入了群聊`。
- 每条消息可随时改发送者、改内容、上移/下移排序、删除。

### 预览与导出
- 实时预览微信样式：状态栏、聊天标题栏、气泡（含小尾巴）、群昵称、时间/系统分割。
- **导出长图**：把完整聊天记录（含状态栏与标题栏）以 2 倍分辨率导出为 PNG，文件名取作品标题。
  - 浏览器端：直接下载文件。
  - 安卓 App 内：自动走系统分享面板，可直接转发微信/QQ，或保存到设备。

### 数据保存
- **多聊天记录**：数据为作品列表（works）+ 当前活跃项，自动按最近编辑排序；旧版单作品数据首次打开自动迁移为第一条记录，内容无损。
- 作品自动保存在浏览器/App 本地存储（localStorage，防抖 300ms），刷新/重开不丢。
- **导出 JSON** / **导入 JSON** 用于备份与迁移；**导入会建立一条新聊天记录**，不会覆盖现有作品。
- 注意：localStorage 总容量约 5MB，超多作品、头像或超长记录可能触顶，触顶时会有弹窗提醒，请及时导出 JSON。

## 安卓 App（APK）

Web 应用通过 Capacitor 封装为安卓 App；应用包 `com.jsj.editor`，名称「捡手机编辑器」。

### 构建环境（本机已就绪）
- JDK 21（已在本机）
- Android SDK 位于 `C:\Users\<用户名>\AppData\Local\Android\Sdk`（含 platform-36、platform-tools）
- `android/local.properties` 指向该 SDK（此文件不应提交到 git）

### 构建步骤
```bash
npm run build                  # 1. 构建 Web 产物
npx cap sync android           # 2. 同步到安卓工程
cd android
gradlew assembleDebug          # 3. 打 debug 包
```
产物：`android/app/build/outputs/apk/debug/app-debug.apk`（约 4MB），传到手机安装即可（需允许"未知来源应用"）。

### 日常开发联调
改完 Web 代码后重复上面三步即可；若想免重打包、实时看效果，可在 `capacitor.config.json` 里临时加：
```json
{ "server": { "url": "http://<本机IP>:5173", "cleartext": true } }
```
手机与电脑同一局域网，App 直接加载开发服务器（调试完务必移除）。

### 注意
- iOS 版需要 Mac + Xcode，本机无法产出（iPhone 用户可用浏览器访问网页版）。
- debug 包未做正式签名，适合自己用与分发好友；上架应用商店需另行生成签名 release 包。
- 应用图标目前为 Capacitor 默认图标；换图标可用 `@capacitor/assets` 生成后替换 `android/app/src/main/res` 各 mipmap 目录。

## 数据格式（v2）

localStorage 键 `jsj-works-v2`（旧键 `jsj-project-v1` 仅作迁移来源保留）：

```jsonc
{
  "activeId": "w_xxx",
  "works": [
    {
      "version": 1,
      "id": "w_xxx",
      "updatedAt": 1755350400000,
      "title": "作品标题（用于导出文件命名）",
      "platform": "wechat",          // 平台样式，当前支持 wechat
      "selfId": "c_xxx",             // 手机主人对应的角色 id
      "chat": { "name": "群名", "isGroup": true, "statusBarTime": "09:41" },
      "characters": [{ "id": "c_xxx", "name": "昵称", "avatar": "dataURL 或 null", "color": "#hex" }],
      "messages": [
        { "id": "m_xxx", "type": "text", "senderId": "c_xxx", "content": "内容" },
        { "id": "m_xxx", "type": "time", "content": "昨天 20:30" },
        { "id": "m_xxx", "type": "system", "content": "xx 加入群聊" }
      ]
    }
  ]
}
```

单条 works 元素即可作为 JSON 导入文件（导入时自动生成新 id，作为新聊天记录加入列表）。

## 如何新增平台样式（如 WhatsApp）

平台渲染器注册在 `src/components/PhonePreview.vue` 的 `platformRenderers`。新增平台只需：
1. 新建 `src/components/XxxChat.vue`，接收 `project` prop，参照 `WeChatChat.vue` 渲染对应平台的界面；
2. 在 `platformRenderers` / `platformNames` 中注册 `xxx: XxxChat`。

消息数据模型与平台无关，多平台可共用同一份聊天记录。

## 二期候选（尚未实现）

- 图片消息、语音条、红包/转账、撤回消息等富消息类型
- WhatsApp / QQ / iMessage 等平台样式
- IndexedDB 存储（突破 localStorage 容量限制）
