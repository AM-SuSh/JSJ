# 进度日志

## 2026-08-16 - Task: 多聊天记录支持（消息列表首页 + 作品切换 + 旧数据迁移 + APK 重打包）

### What was done
- 数据层升级为多作品结构（localStorage 键 `jsj-works-v2`）：作品列表 + 当前活跃项，按最近编辑自动排序；旧版单作品数据（`jsj-project-v1`）首次打开自动迁移为第一条聊天记录，内容无损，旧键保留不删。JSON 导入改为「建立一条新聊天记录」，不再覆盖当前作品。
- 手机端（<1024px）改为微信式两级结构：新增消息列表首页（每栏一条聊天记录，群头像自动拼 1 大图/四宫格/九宫格、最后一条消息预览含群内昵称前缀、今天 HH:mm/昨天/M月D日 时间），点栏目进入聊天，长按 500ms 弹出重命名/删除，右上「🔍」按名称搜索、「＋」新建群聊（多角色）/私聊（两人）；聊天页与列表页之间用 push/pop 滑动动画切换，聊天页左上角新增返回键。
- 桌面端（≥1024px）三栏布局保持不变，顶栏新增「聊天记录」下拉切换器（含「＋ 新建聊天…」选项），并加空作品守卫（删光后有引导新建入口）。
- 重新构建 Web 资源并打包 APK，核验包内为最新 bundle。

### Testing
- Node 单测（`node --input-type=module` 直跑 store.js）：多作品数据层 12 项断言全部 PASS（含旧数据迁移、导入建新记录、增删改查动作）。
- 手机视口（390×844）实测全流程：新建群聊/私聊进入聊天页并发送消息 → 列表出现新栏目（九宫格头像、预览、时间正确）→ 长按重命名（群名带成员数生效）→ 删除聊天 → 搜索过滤命中与无结果空提示均正常。
- 桌面回归（1440×900）：三栏布局、消息数据完整恢复；下拉切换器可切换作品，「＋ 新建聊天…」可新建并进入编辑。
- `npm run build` 通过（主包 129.98 kB）；`gradlew assembleDebug` BUILD SUCCESSFUL（22s 增量），产出 `android/app/build/outputs/apk/debug/app-debug.apk`（4.2MB），已核验 APK 内打包的是含消息列表首页的新版资源（index-3aam0xOY.js / index-BbB7G8w7.css 与 dist 一致）。
- 环境说明：测试中一个旧标签页因反复改视口导致自动化坐标系错乱（点击无响应），关闭重开干净标签页后全部通过，属测试环境问题，与应用无关。

### Notes
- 改动文件清单：
  - `src/store.js` — 重写为 works 多作品数据层（v2 存储键、旧数据迁移、create/open/delete/rename/importJSON 动作、活跃作品 updatedAt 盖章排序、project getter 保持组件旧读法兼容）
  - `src/utils.js` — 新增 formatListTime（列表时间格式化）
  - `src/components/ChatList.vue` — 新建，手机端消息列表首页（九宫格头像、消息预览、长按重命名/删除、搜索、新建菜单）
  - `src/components/MobileApp.vue` — 改为 list/chat 双页结构（返回键、m-push/m-pop 滑动动画过渡）
  - `src/components/WeChatChat.vue` — 新增 back 事件与导航栏返回键（interactive 模式下可点）
  - `src/components/DesktopLayout.vue` — 顶栏新增聊天记录下拉切换器与空作品守卫
  - `src/styles.css` — 新增下拉切换器样式
  - `docs/usage.md` — 更新界面形态、数据保存、数据格式（v2）、二期候选（移除已实现的多作品管理）
  - `android/app/build/outputs/apk/debug/app-debug.apk` — 重新打包（构建产物）
- 回滚方式：仓库尚无 git 提交，按上一轮 progress.md 文件清单恢复 `store.js`、`utils.js`、`MobileApp.vue`、`WeChatChat.vue`、`DesktopLayout.vue`、`styles.css`，删除 `src/components/ChatList.vue`，回退 `docs/usage.md`；数据侧新版写入 `jsj-works-v2`、旧键 `jsj-project-v1` 未删，代码回滚后旧版读 v1 键可恢复迁移前数据（迁移后在新版中的编辑会留在 v2 键中，回滚前可先导出 JSON 备份）。建议尽快 git 提交建立回滚点。

## 2026-08-16 - Task: 封装安卓 App（Capacitor APK）+ 手机端「聊天即创作」适配

### What was done
- 新增手机端「聊天即创作」全屏界面：整屏即聊天记录，底部输入条打字、点头像切换说话身份、点「＋」插入时间线/系统消息、点任意气泡弹出编辑面板（改内容/换发送者/上移/下移/删除），右上「⋯」打开设置抽屉（作品标题、聊天设置、角色管理、导出长图、JSON 导入导出）。窗口宽度 <1024px 自动启用，桌面端三栏界面保持不变。
- 接入 Capacitor 8 封装安卓 App：生成 `android/` 工程（应用 `com.jsj.editor`「捡手机编辑器」），导出长图与 JSON 在 App 内自动走「写入缓存 + 系统分享」通道（可转发微信/QQ），浏览器端保持直接下载。
- 安卓体验适配：viewport-fit=cover + 安全区留白、输入框 16px 防缩放、禁页面滚动回弹。
- 搭建安卓构建工具链：复用本机 JDK 21，安装 Android cmdline-tools 与 platform-36、platform-tools 到用户目录 `%LOCALAPPDATA%\Android\Sdk`（未做系统级改动）。

### Testing
- `npm run build` 通过（含移动端代码与 Capacitor 插件，120KB 主包）。
- 浏览器 390×844 手机视口实测全流程：身份切换面板（3 角色含"手机主人"标记）→ 以「吃瓜群众」身份发送消息（主屏左侧气泡+昵称正确）→ 点气泡弹出编辑面板 → 改内容并更换发送者为「对方」生效 → 「⋯」抽屉内容完整 → 抽屉内「导出长图」触发下载且无报错。
- 桌面端回归：1440 视口刷新后三栏布局、消息面板（5 条消息）、桌面输入区完整恢复，历史数据无损。
- `gradlew assembleDebug` 两次成功：首次冷构建 9m39s（含 Gradle 8.14.3 与依赖下载，BUILD SUCCESSFUL，154 任务），同步新资源后增量构建 26s；产出 `android/app/build/outputs/apk/debug/app-debug.apk`（4.2MB），并核验 APK 内打包的是含移动端界面的新版 Web 资源（index-ropyKvj8.js）。
- 已知环境限制：内嵌浏览器不派发视口 resize 事件与截图捕获失败，属测试环境问题；布局切换经"改视口后刷新"验证逻辑正确，真实浏览器窗口缩放不受影响。

### Notes
- 改动文件清单：
  - `src/App.vue` — 改为桌面/移动布局切换器（matchMedia 响应）
  - `src/components/DesktopLayout.vue` — 新建，承接原桌面三栏界面（逻辑不变，JSON 导入导出改用共享通道）
  - `src/components/MobileApp.vue` — 新建，手机端「聊天即创作」界面（身份切换、插入面板、消息编辑面板、设置抽屉、屏幕外导出渲染节点）
  - `src/components/WeChatChat.vue` — 新增 `showStatusBar`/`interactive` 开关与 `select`/`menu` 事件，供移动端复用
  - `src/components/MessagePanel.vue` — 改用共享 v-autosize 指令（行为不变）
  - `src/components/PhonePreview.vue` — 导出逻辑改用共享 exportChatImage（行为不变）
  - `src/exporters.js` — 新建，图片/JSON 导出双通道（App 内系统分享，浏览器直接下载）
  - `src/directives.js` — 新建，文本框自适应指令抽取共享
  - `src/styles.css` — 移动端媒体查询（禁滚动回弹）
  - `index.html` — viewport 增加 viewport-fit=cover、user-scalable=no
  - `capacitor.config.json` — 新建，Capacitor 应用配置
  - `android/` — 新建，Capacitor 生成的安卓工程（含本机 SDK 路径的 local.properties，勿提交）
  - `docs/usage.md` — 增补移动端使用说明与 APK 构建/联调指南
- 实验均在项目自身环境执行（项目 node_modules；Android SDK 在用户目录，未动系统配置）。
- 回滚方式：删除 `src/components/MobileApp.vue`、`src/components/DesktopLayout.vue`、`src/exporters.js`、`src/directives.js`、`capacitor.config.json`、`android/`，并将 `App.vue`、`WeChatChat.vue`、`MessagePanel.vue`、`PhonePreview.vue`、`styles.css`、`index.html` 恢复到上一版本（git 未提交前，可参考上轮 progress.md 的文件清单）；已安装的 Android SDK 留在 `%LOCALAPPDATA%\Android\Sdk`，如需彻底清理删除该目录即可。建议尽快 git 提交建立回滚点。

## 2026-08-16 - Task: 捡手机编辑器首版搭建（脚手架 + 微信样式编辑器 + 长图导出）

### What was done
- 从零搭建「捡手机文学」编辑器首版：Vue 3 + Vite 纯前端 Web 应用，浏览器打开即用，无后端。
- 实现三栏创作界面：左栏聊天设置（群名/状态栏时间/群聊开关）与角色管理（增删改、头像上传自动压缩、指定"手机主人"）；中栏消息编辑（文本/时间线/系统消息，Enter 发送、行内编辑、上移下移、删除）；右栏微信样式手机预览（状态栏、标题栏带成员数、绿色/白色气泡带小尾巴、群昵称、灰色时间与系统分割）。
- 实现导出长图 PNG（html-to-image，2 倍分辨率，含完整状态栏与标题栏）与作品 JSON 导入/导出；草稿自动写入 localStorage（防抖 300ms，触顶弹窗提醒）。
- 平台渲染器采用注册表分发（当前仅 wechat），为后续 WhatsApp 等样式预留加法入口。

### Testing
- `npm run build` 两次通过（首版及 store.js 调整后），产物 dist/ 正常生成。
- 浏览器实测（Vite dev server + 内置浏览器自动化，1440×900 视口）：
  - 默认 2 角色渲染正确；添加第 3 角色、改名、切换"手机主人"均生效；
  - 发送文本消息（Enter 与按钮两条路径）、插入时间线、系统消息、修改群名，预览区实时正确反映（群名+成员数、左右气泡、昵称、时间/系统分割）；
  - 刷新页面后 3 角色、4 条消息、群名、系统消息全部保留（localStorage 持久化通过）；
  - 「导出长图」与「导出 JSON」均触发浏览器下载事件、无错误弹窗、按钮状态正常恢复；
  - 整体界面截图已输出核验（布局三栏、手机样机、气泡样式符合设计）。
- Node 单测（`node --input-type=module` 直跑 store.js）：JSON 导入合并（缺失字段补默认值）7 项断言全部 PASS，非法文件正确抛错 PASS。
- 说明：浏览器内计算样式读取被浏览器安全策略拒绝，微信配色/圆角以源码 CSS 与截图核验为准；GUI 导入 JSON 因内嵌浏览器不支持文件上传未走界面，以逻辑层单测覆盖。

### Notes
- 改动文件清单（均为新建）：
  - `package.json` / `vite.config.js` / `index.html` / `.gitignore` — Vite + Vue3 项目脚手架与依赖声明
  - `src/main.js` — 应用入口
  - `src/styles.css` — 编辑器界面全局样式（三栏布局、按钮、面板）
  - `src/utils.js` — id 生成、当前时间、头像压缩（128×128 dataURL）、文件下载
  - `src/store.js` — 作品数据模型、localStorage 自动保存、角色/消息操作、JSON 导入合并
  - `src/App.vue` — 顶栏（作品标题、JSON 导入导出）与三栏布局
  - `src/components/CharacterPanel.vue` — 聊天设置与角色管理面板
  - `src/components/MessagePanel.vue` — 消息编辑面板与输入区
  - `src/components/PhonePreview.vue` — 手机样机预览、平台注册表、长图导出
  - `src/components/WeChatChat.vue` — 微信样式渲染器（状态栏/标题栏/气泡/分割线）
  - `docs/usage.md` — 使用说明、数据格式、新增平台样式指引
- 实验均在项目自身环境执行：项目本地 node_modules（Node v22.20.0 / npm 10.9.3），未使用系统级全局安装。
- 回滚方式：仓库当前无历史提交，回滚即删除本轮全部新建文件——`src/` 目录、`docs/` 目录、`progress.md`、`package.json`、`vite.config.js`、`index.html`、`.gitignore`、`node_modules/`、`dist/`（保留 `AGENTS.md` 与 `.git/`）。建议尽快做首次 git 提交建立回滚点。
