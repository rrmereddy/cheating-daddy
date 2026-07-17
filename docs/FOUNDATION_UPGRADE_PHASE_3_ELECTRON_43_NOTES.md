# Foundation Upgrade Phase 3: Electron 43 Checkpoint

Date: 2026-07-17

Status: Complete. Automated, packaging, and user-confirmed manual gates pass. Phase 3 has reached its Electron 43 target.

## Scope

- Upgraded Electron from `39.8.10` to `43.1.1`.
- Removed the obsolete Electron install-script allowlist entry because Electron 42 and newer use a lazy binary download instead of a postinstall script.
- Explicitly disabled rounded window corners to preserve the undecorated frameless overlay after Electron 43's Linux default change.
- Kept Electron Forge at `7.11.2`, Electron fuses at `1.8.0`, macOS audio usage descriptions, and the existing preload and IPC security model unchanged.

## Breaking-change review

Reviewed the official Electron 40, 41, 42, and 43 release notes and searched the repository for affected APIs. The app does not use renderer clipboard access, PDF WebContents detection, cookie change causes, notifications, Electron offscreen rendering, storage quotas, `ELECTRON_SKIP_BINARY_DOWNLOAD`, `nativeImage`, dialogs with `showHiddenFiles`, Window Controls Overlay, or Chrome extensions. Electron 43 changes Linux frameless windows to rounded corners by default; this checkpoint sets `roundedCorners: false` and tests the setting.

## Automated evidence

- Node: 24.18.0
- npm: 12.0.1
- Electron: 43.1.1
- Electron Forge family: 7.11.2
- `npm install-scripts ls`: Electron has no install script; only the documented `@google/genai` no-op preinstall remains blocked.
- `npm ls --depth=0`: passed.
- `npm outdated --long`: passed; Electron is at the Phase 3 target major.
- `npm audit --omit=dev`: passed with zero vulnerabilities.
- `npm run typecheck`: passed.
- `npm test`: passed all 16 tests.
- Renderer component Electron-import search: passed with no matches.
- Security-policy search: sandbox, context isolation, disabled Node integration, enabled web security, navigation blocking, popup blocking, CSP, and disabled rounded corners remain present.
- `npm run package`: passed for macOS x64.
- Packaged Electron Framework version: 43.1.1.
- Packaged `Info.plist` retains `NSAudioCaptureUsageDescription` and `NSMicrophoneUsageDescription`.
- `SystemAudioDump` is present and executable in packaged resources.
- The configured Transformers/native dependency tree remains under `app.asar.unpacked`.

## Manual gate

The user confirmed the packaged Electron 43 checkpoint on 2026-07-17. Phase 3 is complete at Electron 43.1.1. The previously documented unsigned-helper limitation remains tracked in [DEFERRED_MACOS_AUDIO_CAPTURE.md](./DEFERRED_MACOS_AUDIO_CAPTURE.md).
