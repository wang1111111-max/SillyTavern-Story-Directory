# Story Directory · 酒馆剧情目录

SillyTavern frontend extension for long-form fiction and roleplay. 自动生成剧情目录、快速跳转楼层、保留原生渲染。No API key, build step, or external runtime dependency.

## 安装 / Installation

1. 酒馆顶部「扩展 → 安装扩展」/ Extensions → Install Extension.
2. 粘贴**本仓库的 HTTPS Git 地址** / Paste the HTTPS URL of this repository (the repository root, not a ZIP or release URL).
3. Install, refresh if necessary, and open a chat. Click **📖 剧情目录** (Story Directory) near the bottom right.

Alternatively, clone the repository into `data/<your-user>/extensions/sillytavern-story-directory/` in the SillyTavern root, or use the all-users directory `public/scripts/extensions/third-party/sillytavern-story-directory/`. Do not install twice. Restart and refresh. Git must be installed on the server. Mobile clients use the same installed server extension; there is no separate mobile app.

## 功能 / Features

- 自动目录：识别 `Scene_NO` / `Scene_Title`, `Chapter_NO` / `Chapter_Title`, and common Chinese/English chapter headings. If none exist, automatically switches to all messages.
- 所有楼层 / All messages, searchable by title, content or exact zero-based floor (`#123`).
- Native `/chat-jump` navigation; fallback to existing messages or native load-more control.
- 单层阅读 / Single-message focus mode: temporarily hides other native chat messages; does not reconstruct or duplicate their HTML.
- 小剧场筛选 / Side-story tag filter (`RandomTheater`, `Theater`, `SideStory`, `小剧场`). Arbitrary custom formats remain accessible under all messages.
- 上下幕 / Previous-next navigation uses current filter and search. Local bookmarks and last selected floor are scoped to the current chat.
- Responsive layout for desktop and mobile; automatic index refresh on chat changes, edits and generation completion.
- No model calls, telemetry, external requests, or chat-file writes. Only bookmarks and selected floor are stored in browser localStorage. Nothing syncs across devices. On message deletion, bookmarks are cleared to avoid targeting shifted floors; insertions/reordering may still invalidate them.

## Compatibility / 兼容性

Target: SillyTavern 1.13.0+; uses the documented `SillyTavern.getContext()` interface and the native `/chat-jump` command. Older versions are not supported. UI is currently Simplified Chinese. No Tavern Helper, MVU, Regex, or Extras dependency is required for the directory itself. If a card's formatting needs these extensions, install its normal dependencies separately. Rendered messages are the original ST DOM; this does not guarantee every iframe, script, variable or theme will work when other messages are hidden. Exit focus mode if a script requires neighboring messages. Navigation is blocked while generation is active. Very long histories can still be slow because ST must render the requested messages.

Validation: parser tests and syntax checks; synthetic ST browser smoke fixture included (automated browser check blocked; see TESTING.md). Not an official ST extension. Real ST installations, mobile Safari, Tavern Helper/MVU scripts, and arbitrary community themes have not been end-to-end certified. Please report issues with ST version/branch, browser, extensions and a synthetic reproduction (never post private chats).

## Development / 开发

`npm test` (Node 18+; no dependencies to install). GitHub Actions runs parser and syntax checks on Node 20/22/24 after publication. See TESTING.md for a manual integration checklist. Official reference: https://docs.sillytavern.app/for-contributors/writing-extensions/.

## Uninstall / 卸载

Close focus mode, disable or remove this extension from ST's extension manager, and refresh the page. Original chat messages and rendering settings are not altered. No chat exports or character cards are bundled.

## License

MIT (proposed for community distribution; repository publisher should confirm the license and attribution before publishing). See LICENSE.
