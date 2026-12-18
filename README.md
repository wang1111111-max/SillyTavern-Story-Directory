# Story Directory / 剧情阅读器 v1.2.1 (Beta)

SillyTavern 原生章节阅读模式。打开任意角色聊天，点击「📖 小说阅读」或扩展设置中的「进入小说阅读模式」，立即进入单幕只读界面；目录可切换全部楼层，上一幕/下一幕按剧情标题切换，退出恢复原聊天。无标题聊天回退到楼层导航。章节即一个带章节标题的消息，不自动合并多个消息。

Uses existing native message DOM rather than copying HTML or running custom renderers. No API requests, generation calls, chat writes or external runtime dependencies. UI read-only mode is not a security sandbox; existing third-party script behavior remains unchanged.

## 安装 / Install

上传本目录中的文件（不是压缩包，也不是外层目录）至 GitHub 仓库默认分支的根目录。`manifest.json`, `index.js`, `style.css` 必须并列。然后在 SillyTavern > Extensions > Install extension 粘贴仓库 URL。

面向 SillyTavern 1.13.0+，使用 `SillyTavern.getContext()` 和原生楼层定位，旧消息加载按钮为回退。第三方美化/酒馆助手脚本可能影响显示，不保证所有动态小剧场都能正常运行。手机与电脑使用相同插件。

## 排查未出现扩展

在运行 SillyTavern 的 Termux 终端（另开会话）执行：

```sh
cd ~/SillyTavern
find data -path '*/extensions/SillyTavern-Story-Directory/manifest.json' -print
find public/scripts/extensions/third-party -name manifest.json -path '*Story-Directory*' -print
```

如果是默认用户本地安装：

```sh
git -C data/default-user/extensions/SillyTavern-Story-Directory log -1 --oneline
cat data/default-user/extensions/SillyTavern-Story-Directory/manifest.json
ls data/default-user/extensions/SillyTavern-Story-Directory
```

确认版本 1.2.1、三个入口文件并列；检查酒馆版本、当前用户、扩展是否启用。更新后完整刷新页面，必要时重启酒馆。若仍不显示，查看服务端日志与浏览器控制台中的 `[Story Directory]` 报错。

## Testing

Node syntax check; headless Chromium with mocked SillyTavern context at 390×844 and 1280×800: launch, jump to unloaded floor via mocked native command, next scene, native details expansion, all-floor jump, exit and restored input. This is not a live SillyTavern or physical phone test. Existing scripts may have separate side effects. Public package excludes all private conversation data.

## v1.2.1

修复主题 CSS 导致的生成状态误判、预运行事件残留锁定，以及移动端扩展设置按钮被压缩成竖排。根据宿主实时生成标记及旧版内联停止按钮状态判断；不依赖主题的计算样式。

### v1.2.1 regression tests

Headless Chromium, mocked host: 320×720, 390×844, 1280×800. Passed forced-visible stop via theme CSS, dry-run and unmatched generation events, full-width horizontal settings button, chapter navigation and native details, true generation block/exit, recovery without end event, and legacy inline stop. Not a physical device or live SillyTavern test.
