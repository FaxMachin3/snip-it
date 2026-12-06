# Electron security upgrade

The renderer now has context isolation and the Chromium sandbox enabled, with Node integration disabled. Renderer code accesses only the explicitly exposed window.snipIt operations. Main-process handlers verify the top-level sender and exact application URL, and validate persisted state. Arbitrary child-window IPC and the Node demo have been removed.

Updates now resolve only against FaxMachin3/snip-it on GitHub, rather than the upstream boilerplate. Automatic installation on quit is disabled. Publish platform-specific, signed release artifacts to that repository before enabling update distribution; no release is created by this source patch. Check, download and installation remain explicit user actions, and installation requires a completed updater download. Use signing/notarization and protect publishing credentials in your release environment.

Verify a packaged build on each supported OS: existing snippets load; create/edit/delete survives restart; window recreation works; window.require and renderer process are unavailable; untrusted frames cannot invoke native operations; rejected store payloads leave the saved state intact; missing releases show an error; a signed owned release completes an update. This patch does not claim packaged-platform validation where it has not been run.

## Dependency security batch (2026-12-06)

Use Node 24 for development and CI. The updater and its redirect-handling dependency are patched. Vite 8, its React plugin, the Electron plugin and electron-builder are upgraded together. The unused renderer integration package is removed; the isolated preload bridge remains the renderer's only native interface. The Vite config is explicitly ESM while the packaged main/preload output remains CommonJS.

The `tar` override selects the patched 8.x archive implementation because electron-builder 26.18 still requests vulnerable 7.x. CI exercises Windows unpacked packaging with this override and blocks high/critical audit findings. Remove the override when upstream requests a patched version.

The full development tree still reports 11 moderate affected package entries through electron-builder's minimatch/glob and legacy Squirrel/temp/rimraf branches. The production dependency tree has no audit findings. Those counts include parents affected by the same underlying advisory; this is not a claim that the full tree is clean. Do not force incompatible major replacements into the packaging chain just to hide the report. Recheck upstream before release.

Local validation covers type checking, main-process policy tests, the real Electron renderer isolation/persistence test and Windows unpacked packaging. It does not establish code signing, macOS notarization or an end-to-end signed update. Complete those release checks before distributing automatic updates.
