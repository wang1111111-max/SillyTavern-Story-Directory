# Story Directory / 剧情阅读器 v1.3.1 (Beta)

SillyTavern 原生剧情阅读扩展。点击「小说阅读」即可切换为单章节只读界面；目录、上一章/下一章、楼层跳转、搜索、收藏与小剧场筛选。保留酒馆原生消息节点，不复制小剧场 HTML，不改写聊天内容，不调用模型或向第三方发送聊天记录。

## 安装 / Installation

SillyTavern 1.13.0+ (target, not fully verified). Extensions → Install extension → paste the repository URL:

```
https://github.com/wang1111111-max/SillyTavern-Story-Directory.git
```

已有版本在管理扩展中更新并刷新页面。请确认扩展设置显示 v1.3.1。GitHub 仓库根目录必须包含 manifest.json, index.js, style.css。

Open an existing chat, then click the floating 小说阅读 button or the entry in extension settings. On first launch, the reader prefers the latest currently rendered scene to avoid loading an entire long chat; on later visits it restores the saved floor. Use the directory or # floor input to choose any message. The "全部楼层" filter also includes messages with no explicit scene title. The chapter detection is heuristic, not AI segmentation.

## v1.3.1 改动 / Changes

- Navigation is now pinned to the top of the viewport. A manual browser popover promotes only the control layer (not the chat) to the top layer; older browsers fall back to a fixed root outside the body stacking context. The transparent layer leaves native message interactions accessible. Exit removes the popover and restores the previous layout. Directory includes floor jump, search, bookmarks and diagnostics.
- Navigation layer mode and dock dimensions are included in diagnostics.


- Shadow DOM isolates controls from theme CSS; floating controls, settings and menu entries have independent styles. Light/dark controls follow the browser color preference, not a particular ST skin.
- Immediate reader status and visible errors in settings; diagnostic fields report context availability, number of indexed messages, rendered nodes, generation flag and slash API availability. No full chat text is included by design; review diagnostics before sharing.
- Only the explicit host `data-generating=true` is used as a generation guard. No reliance on whether a stop button is visible. On versions not exposing that flag, generation detection may be incomplete; do not start reading while generating.
- Uses original message DOM and the native `/chat-jump` command for older floors, with a bounded load-more fallback. Temporary layout properties are restored on exit. Loading historical nodes may increase memory usage. Extremely long or script-heavy chats may take time.
- No required API key or third-party runtime dependency. Bookmarks/progress are browser-local, and not synced across devices.

## Compatibility / 兼容性

The UI is theme-isolated, not a guarantee against arbitrary custom JavaScript or layouts that replace the native `#chat` / `.mes[mesid]` DOM. Dynamic helpers, MVU and custom message scripts are not reimplemented; their behavior depends on the installed host extension and its own lifecycle. Read-only mode hides standard editing/sending controls, not a security sandbox for arbitrary third-party scripts. Exit before editing or generating. If the renderer fails, exit and use normal chat.

Verified for v1.3.1: JS syntax; Chromium mock ST page at widths 320, 390, 1280 with hostile CSS, a maximum-z-index theme blocker, transformed body stacking context, hit-testing navigation controls, previous/next chapter, directory selection, native details toggle, exit/restoration, actual generation flag, and missing context error. A 390px run with the Popover API disabled verified the fixed fallback. Not verified: live ST release installation, physical Android/iOS, arbitrary custom themes and third-party scripts. Report issues with ST version, browser, theme and diagnostic text, not private chats.

Official API references: https://docs.sillytavern.app/for-contributors/writing-extensions/ ; https://github.com/SillyTavern/SillyTavern/discussions/4043
