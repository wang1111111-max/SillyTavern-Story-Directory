# Testing / 测试

- Node 22.16: 5 parser unit tests and extension entry syntax check passed. Run `npm test` locally.
- A large private JSONL was checked locally for parsing only; no private data or excerpts are bundled.
- `tests/smoke.html` contains a synthetic ST context and four fabricated messages. Serve the repo using a local static HTTP server and open `/tests/smoke.html` to try the UI without ST. Automated Chromium navigation in the development environment was blocked by administrator policy; browser smoke checks are NOT certified as passed.
- GitHub Actions configuration is included but will only run once pushed to GitHub; matrix results are not yet available.

## Before announcing a stable release

Test against actual ST 1.13.x and the current release, in desktop Chrome and Android Chrome/iOS Safari; also test the staging branch if you intend to support it.

1. Install via HTTPS Git URL in ST. Confirm the extension manager loads the manifest and that the floating launcher appears.
2. Open a plain chat and a custom scene-tag chat. Confirm both all-message and scene lists, title detection, search, paging and bookmarks. Check two separate chats do not share bookmarks.
3. Jump to an unloaded early message, then back to a recent one. Verify the real `mesid` equals the selected floor.
4. Toggle focus mode and verify native collapsible theater, regex-rendered cards and any Tavern Helper/MVU scripts. Exit focus mode and verify ordinary chat is restored.
5. Start/stop generation, swipe/edit/delete a message, switch chats, resize the browser, and check the directory refreshes correctly. Check large histories on a phone without loading every message at once.
6. Check disabled/uninstalled extension after refresh. Verify chat content remains unchanged. For bug reports include ST version, browser, and synthetic reproduction only.

Until these checks are completed, describe this as a public beta, not universally compatible or officially certified.
