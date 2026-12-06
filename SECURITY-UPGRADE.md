# Electron security upgrade

The renderer now has context isolation and the Chromium sandbox enabled, with Node integration disabled. Renderer code accesses only the explicitly exposed window.snipIt operations. Main-process handlers verify the top-level sender and exact application URL, and validate persisted state. Arbitrary child-window IPC and the Node demo have been removed.

Updates now resolve only against FaxMachin3/snip-it on GitHub, rather than the upstream boilerplate. Automatic installation on quit is disabled. Publish platform-specific, signed release artifacts to that repository before enabling update distribution; no release is created by this source patch. Check, download and installation remain explicit user actions, and installation requires a completed updater download. Use signing/notarization and protect publishing credentials in your release environment.

Verify a packaged build on each supported OS: existing snippets load; create/edit/delete survives restart; window recreation works; window.require and renderer process are unavailable; untrusted frames cannot invoke native operations; rejected store payloads leave the saved state intact; missing releases show an error; a signed owned release completes an update. This patch does not claim packaged-platform validation where it has not been run.
