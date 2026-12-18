# Story Directory / 剧情阅读器 v1.6.5 (Beta)

SillyTavern native-message reader. Open an existing chat and choose 小说阅读. One character reply = one chapter. No model calls, no rewriting of message text, no upload of chat records. Native message nodes and their existing renderers are preserved.

## 安装 / Installation

Target: SillyTavern 1.13.0+ (not verified on every release). Extensions → Install extension → paste:

```
https://github.com/wang1111111-max/SillyTavern-Story-Directory.git
```

Update existing installations in Manage Extensions, refresh the browser, and check that the version reads v1.6.5. The repository root must contain manifest.json, index.js and style.css.

## 章节与目录 / Chapters and directory

- Default chapter list and previous/next navigation are based on character replies, regardless of title format. User messages are excluded from chapter numbering, but can be opened using 全部楼层 or an exact #floor search. The original message ID is preserved and starts at zero.
- Character replies flagged as system are retained when there is generation metadata or the sender matches a known character name. Actual system notices are normally excluded. Classification is heuristic for unusual imported chats; all floors remain accessible.
- Scene_Title, Chapter_Title, Title, 标题, Markdown headings, numbered Chinese/English headings and short bold lines are optional title hints only. Untitled messages use a short plain-text preview as title; no tags are required. A message containing several headings still counts as one chapter.
- On first launch, open the latest rendered character chapter, or load the latest chapter if none is rendered. Later visits restore saved character progress. Bookmarks and progress are browser-local.
- The directory opens to the current chapter's page. It uses a compact two-line list, 40 entries per page, with independent scrolling. Search titles/body or enter #floor. Filters include character chapters, all floors, side-story tag matches and bookmarks. Filtering never changes chapter numbering or previous/next navigation.
- Selecting a floor keeps the directory visible while loading. On success, it closes the directory and displays the original native message. On failure, it preserves the previous message when possible and shows an error/status message. Every floor, including Hide floors, uses the same on-demand rendering path. No sequential history loading or slash commands are required.

## Compatibility / 兼容性

Controls use Shadow DOM and a manual popover top layer, with a fixed-position fallback. The original chat layout is temporarily adjusted and restored on exit. Third-party skins that change the native #chat or .mes[mesid] DOM, or arbitrary JS that intercepts events, may still conflict. Native helpers/MVU are not reimplemented. Read-only mode hides standard send/edit controls; it is not a security sandbox for arbitrary message scripts. Exit before editing or generating. The explicit data-generating=true marker is used for the generation guard; older hosts may not expose this flag. The reader does not require an API key or runtime dependencies.

Previously verified in v1.4.0: Node syntax and synthetic role/title tests; one private 716-message export (358 character chapters, including 350 system-marked character messages; export not distributed); Chromium mock ST at 320/390/1280px with hostile CSS and a 390px fallback; 747-message synthetic dataset with long titles, nonoverlapping list items, delayed historical jumps, visible error and restoration; native details interaction, previous/next and exit. These are simulated host tests, not live SillyTavern, physical Android/iOS, or universal theme verification.

If a jump fails, report the ST version, browser, theme and visible error/status. Do not share private chat records publicly. The diagnostic-information UI has been removed.

Official API references: https://docs.sillytavern.app/for-contributors/writing-extensions/ ; https://github.com/SillyTavern/SillyTavern/discussions/4043

## On-demand native rendering / 按需原生渲染 (1.5.0)

- Reuse an existing native message when available. Otherwise request only the selected message from the current chat array using its actual zero-based ID, and create the host-native element via `updateMessageElement` when exposed, or `getContext().addOneMessage` with `forceId`, `scroll:false`, and `showSwipes:false`. The temporary node is attached under the original chat container, not copied into an isolated HTML viewer. It is removed when changing chapters or exiting, preserving the normal pagination window.
- After creating the node, notify the host's `MORE_MESSAGES_LOADED` historical-render lifecycle (if available), allowing compatible extensions to render their own content. No new-message or generation events are emitted. The historical callback wait is bounded, and scripts may finish later. Third-party listeners may have their own side effects; full compatibility is not guaranteed.
- Both hidden and normal messages follow this same route. Preserve original message IDs and Hide flags, pass a clone to the renderer, and guard the host's synchronous first-greeting text replacement. No `/unhide`, `/hide`, generation, chat save, or array insertion is performed by the plugin. The read-only interface is not a security sandbox for third-party scripts.
- Only if native rendering is unavailable or cannot be displayed, use the isolated static formatter (or literal text), with active elements removed. Static fallback does not reconstruct dynamic Tavern Helper/MVU/iframe content. The 兼容阅读 button rechecks native display first and uses static fallback only if native display fails. The status line identifies the current render mode.
- Removed the diagnostic-information UI from settings and the chapter directory. All navigation, chapter classification, bookmarks, and search remain.

## 1.5.0 regression tests / 回归测试

Node syntax check and Chromium mock-host tests at 320, 390 and 1280 px. A synthetic 1,399-message / 700-character-chapter chat has only four recent DOM messages. The test jumps from the last chapter to the first, then a previously unrendered Hide floor, verifies a simulated asynchronous historical-render listener builds interactive details, forces a native failure and checks static fallback, and returns to a loaded Hide floor. Checks original serialized chat unchanged, no slash commands, no new-message event, no diagnostic button, temporary nodes cleaned on exit, and the original four message nodes restored. Both native API paths are mocked; no actual SillyTavern or Tavern Helper installation, physical phone, or real MVU/iframe rendering was tested. Minimum version remains the existing target (1.13.0+), not a guarantee.

Upstream implementation reference: https://github.com/SillyTavern/SillyTavern/blob/release/public/script.js (native rendering and historical loading lifecycle).

## 1.5.1 rendering isolation

- Only reveal the selected message and, when necessary, one outer native message body. Never force hidden nested source or code containers visible. Prefer a rendered sibling containing an iframe when it has the same long text prefix as a source sibling that contains a code block. No message text is deleted or rewritten.
- Prefer an existing native render in compatibility reading. Static fallback hides the entire native chat container and is only used if native display fails; no extra heading is inserted.
- Track temporary duplicate/replacement nodes created during the bounded historical rendering callback and remove them when leaving the chapter. The native historical event is still emitted once per new floor for extension compatibility. Arbitrary third-party scripts may still append duplicate content inside a single visible body or after the callback; no generic destructive text deduplication is performed.

Regression checks: Node syntax, prior 700-chapter mock-host regression and duplicate/hidden source wrapper, iframe reuse, duplicate temporary node cleanup tests at 320/390/1280 px all passed in Chromium. Actual third-party renderers and the reported phone theme remain unverified.

## 1.5.2 — compact navigation & duplicate chapter ranges

- The directory and exit controls stay in a compact top bar; previous/next are in a fixed bottom bar. The compatibility-reading control is inside the directory. No diagnostics UI. Reading content retains native styling.
- For duplicate output within one native message body, compare substantial matching narrative across sibling ranges. If an earlier copy exposes HTML source and a later copy has corresponding rendered content, hide only the earlier range with reversible styles. Watch the active body for late insertions, without re-running the renderer. No modifications to original chat messages, Hide flags, or iframe contents. Intentionally repeated short phrases, unmatched code samples, and ambiguous duplicates are retained. Different renderer DOM layouts may not match this conservative rule.
- 按 Char 楼层分章，保留 Hide 状态和历史加载上限；顶部目录/退出、底部上一章/下一章；兼容阅读收进目录。只有匹配到较长的重复正文且后份有实际渲染时，临时隐藏前份，退出后恢复。不删除聊天记录。

Verified in Chromium mock hosts at 320, 390 and 1280 px: flat sibling-range duplication, nested duplicate wrappers, a delayed HTML/iframe insertion, original theater expansion, compatibility mode reuse, compact toolbar placement, restoration on exit and the 700-chapter jump regression. Syntax and ZIP integrity checked. The user's exact live theme and renderer DOM have not been inspected, so ambiguous duplication or other markup layouts may remain.


## 1.5.3 — Native-first rendering recovery
- Do not automatically replace a mounted native message with static text based on `.mes_text` size or visibility. Alternate rendered siblings and iframes are considered.
- Duplicate cleanup errors do not trigger fallback. If no native message can be created, show a retry and an explicit static-only option.
- Keep compact top and bottom navigation. No chat writes or changes to history load settings.
- Actual third-party renderer compatibility requires device testing.

### Regression checks (1.5.3)
Chromium mock host at 320, 390 and 1280px: hidden historical messages; 700-chapter jumps; alternate sibling rendering; `display: contents`; delayed iframe; original theme color; duplicate chapter ranges; navigation and cleanup. Static rendering is an explicit opt-in when native rendering cannot be created or the reader requests it. These are simulated tests, not validation of all real SillyTavern themes or helper versions.

## 1.6.0 — 夜间护眼 / Night reading

- Tap the moon/sun in the top reading bar to switch night reading on/off. The preference is saved locally and restored on the next reading session. Exiting reading always removes the dimming effect.
- The reader's own controls and directory use a dark palette. In v1.6.0–1.6.2 a dimming layer reduced native brightness by 38%; v1.6.3 replaced that layer with a scoped dark base; v1.6.4 removes all native color overrides.
- No changes to rendering, chapter classification, Hide flags, message load limits, or the user's SillyTavern theme settings.

Validation: Node syntax check; Chromium mock host at 320/390/1280 px (light OS theme), measured white native background dimmed to RGB 158,158,158, original theater background CSS unchanged, details interaction, directory jump to hidden history, next chapter, temporary node cleanup on exit, session preference restored using a mock storage adapter. Real device, actual theme and browser-persistent storage behavior still require testing.

## 1.6.1 — U+C 合读 / User + Character reading

- 目录新增「阅读方式」：单楼层（默认 C）或 U+C 合读，浏览器记住偏好。全部楼层目录标记 U/C/系统，选择已配对的 U 或 C 都打开同一阅读单元。
- 一个 Char 仍是一章；合读时附上自上一 Char 以来最近的 User 楼层（不重复分配）。无对应 U 的开场白或连续 C 单独显示；其他未配对的 U、系统楼层仍可通过全部楼层直接打开。
- 按原始顺序展示 U 和 C，优先保留原生节点及美化，只按需创建当前组缺失的楼层，最多两个目标 ID；合读组的历史渲染事件批量通知一次。切换或退出释放插件临时节点。保留 Hide 状态、夜间模式、收藏、搜索与原有历史加载设置。
- No extra AI calls. In paired mode, each character chapter is displayed with the most recent user message since the preceding character reply, if any. Unpaired messages can still be read individually in All Floors.

Verification for 1.6.1: Node syntax check and Chromium mock-host regression at 320/390/1280 px with 1,399 messages (700 character chapters). Tests cover U+C selection, hidden historical pair, one history event per newly loaded pair, next/previous, U-floor jump, switching back to single-floor mode, night mode, native details interaction, original chat unchanged and temporary-node cleanup on exit. These are synthetic browser tests; real Tavern Helper/MVU and physical devices have not been re-tested.

## 1.6.2 — 仅更新本插件 / Update this extension only

- 扩展设置新增「仅更新此插件」。仅通过酒馆同源 `/api/extensions/discover` 识别本地/全局安装，再调用 `/api/extensions/update` 更新标准仓库目录 `SillyTavern-Story-Directory`，不触发全部扩展的版本检查、更新或重装。支持全局安装但仍受酒馆管理员权限限制；手动改名的安装需手动更新。
- 使用酒馆自己的请求头及权限校验，不访问外部 API 或提交聊天记录，不更改 Git remote/分支，不强制覆盖本地修改。服务器需要能访问 Git 仓库，更新失败可重试。按钮防止重复提交。更新成功后用户自行确认刷新，未自动重载。
- 旧版可在 Termux 执行 `git -C ~/SillyTavern/data/default-user/extensions/SillyTavern-Story-Directory pull --ff-only` 完成一次升级；确认 GitHub 已发布新版。
- Update only this extension from its settings. Requires the standard Git installation folder, host permissions and working server-side Git connectivity. Manual refresh applies the downloaded files. No rendering changes from 1.6.1.

Validation: Chromium mock host: local/global target selection, up-to-date state, failed update and retry, missing installation, generation guard; the only update request targets this plugin. Existing U+C regression passed at 320/390/1280 px. Live server Git pull and Termux networking are not tested.

## 1.6.3 — Night reading and historical HTML

- The native reading surface now uses a scoped dark base and standard ST theme variables, rather than a gray overlay. It remains active on chapter changes and is removed on exit. Hard-coded colors in custom frontends may remain unchanged; no iframe content is rewritten.
- Native chapter selection mounts and reveals the target U/C nodes before requesting the existing historical-render event, also for previously mounted messages with visible full HTML source and no iframe. Already rendered messages are reused. No synthetic new-message events.
- Static text mode is explicitly current-chapter-only and warns that HTML/iframe frontends are not executed. The next chapter prefers native rendering.
- Tavern Helper render depth, hidden-message filtering, regex depth and other renderer settings are independent of the reader. The reader does not silently change these or bypass them by executing arbitrary HTML scripts. If HTML is still missing, check the renderer settings (see https://n0vi028.github.io/JS-Slash-Runner-Doc/guide/基本用法/渲染器.html). A depth of 0 removes the Helper depth limit, but may increase resource usage.
- 原生正文与静态文字共用夜间偏好；翻章不会恢复灰色遮罩。第三方前端固定配色仍保留。仅文字模式不运行动态小剧场；原生渲染优先。酒馆助手渲染深度是独立限制，插件不会擅自修改。

Verification for 1.6.3: Node syntax check and Chromium mock-host tests at 320, 390 and 1280 px: existing and newly mounted HTML source rendered by a mock historical listener; native dark background persists through previous/next and paired reading; manual static mode returns to native on navigation; original chat unchanged and temporary nodes cleaned on exit. Real Tavern Helper, third-party skins and phones are not verified by these tests.

## 1.6.4 — 仅插件夜间模式 / Controls-only night mode

- 夜间模式仅切换阅读器顶部导航、底部翻章及目录的配色。保留酒馆原生正文、背景、字体颜色、用户美化、HTML 小剧场及 iframe 配色；不加遮罩、不降亮度、不反色、不覆盖 SmartTheme 变量。
- 手动静态阅读正文也不随夜间开关改变配色；其局限仍与旧版相同。原生渲染、U+C 合读、Hide 历史跳转及独立更新逻辑保持 v1.6.3 不变。
- Night mode applies only to the reader header, navigation and directory. Native themes, HTML and iframe contents are untouched. Static text keeps its existing palette. The preference is still saved locally.

Verification for 1.6.4: Node syntax check and Chromium mock-host regression at 320, 390 and 1280 px. Checked dark header, bottom navigation and directory, unchanged custom native background and text colors and SmartTheme variables, native iframe rendering on historical jumps, U+C pairing, static panel palette unchanged by toggle, original chat unchanged and exit cleanup. Actual SillyTavern themes and physical phones still require validation.

## 1.6.5 — 静态阅读配色与模式记忆 / Static palette and persistent reading mode

- 原生阅读：正文及动态小剧场继续由酒馆和用户美化决定，不应用插件的昼夜配色。
- 纯文字备用阅读：插件创建的静态面板跟随昼夜模式（浅色或深色），同时适用于 U+C 合读。动态 HTML、iframe 小剧场仍不会执行。
- 在目录选择「纯文字备用阅读」后，翻章、楼层跳转及重新打开阅读器时保持该模式；选择「原生阅读 / 重试」恢复原生渲染。偏好保存在当前浏览器，不修改酒馆配置或聊天记录。默认原生阅读。静态模式不请求加载历史原生节点。
- Native content and theme colors remain unchanged. Only plugin-owned navigation, directory and static panel use the selected day/night palette. The explicit static/native preference is stored locally; choose native reading to restore dynamic rendering. Static reading does not invoke historical native rendering.

Verification for 1.6.5: Node syntax check; Chromium mock-host tests at 320/390/1280 px (including dark OS color scheme), with a mock local storage adapter. Checked static day/night colors, native background/text/theme variables unchanged, paired U+C static navigation and exact floor jumps without new native history events, preference restored across simulated browser reload, switching back to native iframe rendering, hidden historical chapters, chat data unchanged, and temporary-node cleanup on exit. Real SillyTavern, physical phones and persistent storage on the deployed origin still require validation.
