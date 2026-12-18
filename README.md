# Story Directory / 剧情阅读器 v1.4.1 (Beta)

SillyTavern native-message reader. Open an existing chat and choose 小说阅读. One character reply = one chapter. No model calls, no rewriting of message text, no upload of chat records. Native message nodes and their existing renderers are preserved.

## 安装 / Installation

Target: SillyTavern 1.13.0+ (not verified on every release). Extensions → Install extension → paste:

```
https://github.com/wang1111111-max/SillyTavern-Story-Directory.git
```

Update existing installations in Manage Extensions, refresh the browser, and check that the version reads v1.4.1. The repository root must contain manifest.json, index.js and style.css.

## 章节与目录 / Chapters and directory

- Default chapter list and previous/next navigation are based on character replies, regardless of title format. User messages are excluded from chapter numbering, but can be opened using 全部楼层 or an exact #floor search. The original message ID is preserved and starts at zero.
- Character replies flagged as system are retained when there is generation metadata or the sender matches a known character name. Actual system notices are normally excluded. Classification is heuristic for unusual imported chats; all floors remain accessible.
- Scene_Title, Chapter_Title, Title, 标题, Markdown headings, numbered Chinese/English headings and short bold lines are optional title hints only. Untitled messages use a short plain-text preview as title; no tags are required. A message containing several headings still counts as one chapter.
- On first launch, open the latest rendered character chapter, or load the latest chapter if none is rendered. Later visits restore saved character progress. Bookmarks and progress are browser-local.
- The directory opens to the current chapter's page. It uses a compact two-line list, 40 entries per page, with independent scrolling. Search titles/body or enter #floor. Filters include character chapters, all floors, side-story tag matches and bookmarks. Filtering never changes chapter numbering or previous/next navigation.
- Selecting a floor keeps the directory visible while loading. On success, it closes the directory and displays the original native message. On failure, it preserves the previous message when possible and shows a diagnostic message. Historical floors use native /chat-jump, then bounded load-more fallback. No chat data is modified by this extension.

## Compatibility / 兼容性

Controls use Shadow DOM and a manual popover top layer, with a fixed-position fallback. The original chat layout is temporarily adjusted and restored on exit. Third-party skins that change the native #chat or .mes[mesid] DOM, or arbitrary JS that intercepts events, may still conflict. Native helpers/MVU are not reimplemented. Read-only mode hides standard send/edit controls; it is not a security sandbox for arbitrary message scripts. Exit before editing or generating. The explicit data-generating=true marker is used for the generation guard; older hosts may not expose this flag. The reader does not require an API key or runtime dependencies.

Previously verified in v1.4.0: Node syntax and synthetic role/title tests; one private 716-message export (358 character chapters, including 350 system-marked character messages; export not distributed); Chromium mock ST at 320/390/1280px with hostile CSS and a 390px fallback; 747-message synthetic dataset with long titles, nonoverlapping list items, delayed historical jumps, visible error and restoration; native details interaction, previous/next and exit. These are simulated host tests, not live SillyTavern, physical Android/iOS, or universal theme verification.

If a jump fails, use 诊断 and report ST version, browser, theme and diagnostic text. Do not share private chat records publicly.

Official API references: https://docs.sillytavern.app/for-contributors/writing-extensions/ ; https://github.com/SillyTavern/SillyTavern/discussions/4043

## Hide / prompt-excluded floors

The reader never calls /unhide or changes is_system. It temporarily reveals the selected hidden native message and standard content wrappers, restoring their styles on switch/exit. If an external theme or extension removes the native node or prevents its rendering, the excluded floor can be read as plain text instead; interactive theater is unavailable in that fallback. Hide is marked in the directory.

V1.4.1 regression: Chromium mock host at 320/390/1280px with CSS-hidden native messages and wrappers, a missing hidden message node, historical lazy loading, native details, and exit restoration. The full chat data remained identical and only native /chat-jump commands were issued. No real-device or arbitrary-theme certification.
