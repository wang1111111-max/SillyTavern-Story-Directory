# Story Directory / 剧情阅读器 v1.5.3 (Beta)

SillyTavern native-message reader. Open an existing chat and choose 小说阅读. One character reply = one chapter. No model calls, no rewriting of message text, no upload of chat records. Native message nodes and their existing renderers are preserved.

## 安装 / Installation

Target: SillyTavern 1.13.0+ (not verified on every release). Extensions → Install extension → paste:

```
https://github.com/wang1111111-max/SillyTavern-Story-Directory.git
```

Update existing installations in Manage Extensions, refresh the browser, and check that the version reads v1.5.3. The repository root must contain manifest.json, index.js and style.css.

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
