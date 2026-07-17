# Foundation Upgrade Phase 1 Notes

Date: 2026-07-16 (completed 2026-07-17)

Status: Phase 1 dependency upgrade complete. The macOS SystemAudioDump permission/signing problem discovered during functional verification is explicitly deferred and tracked in [DEFERRED_MACOS_AUDIO_CAPTURE.md](./DEFERRED_MACOS_AUDIO_CAPTURE.md).

## Scope

- Upgraded `@google/genai` from 1.2.0 to 1.52.0.
- Ran `npm dedupe` as required by the foundation upgrade plan.
- Kept Electron at 30.5.1 and direct Electron Forge packages at 7.11.2.
- Made no application source or preload allowlist changes.

## Automated evidence

- Node: 24.18.0
- npm: 12.0.1
- `npm ls --depth=0`: passed; `@google/genai@1.52.0` is installed.
- `npm outdated --long`: completed; the next Google major is 2.x and is intentionally deferred to Phase 5.
- `npm audit --omit=dev`: passed with zero vulnerabilities. The prior production `uuid`/`gaxios` finding is gone; `gaxios@7.2.0` remains in the dependency tree without an advisory.
- `npm run typecheck`: passed.
- `npm test`: passed all eight tests.
- `npm start`: the Electron app launched and registered its configured global shortcuts; the process was then stopped from the terminal.
- `npm run package`: passed for macOS x64.

## SDK compatibility review

The installed 1.52.0 TypeScript declarations retain the APIs used by `src/utils/gemini.js`: `GoogleGenAI`, `Modality.AUDIO`, `live.connect`, `sendRealtimeInput` for audio and text, `generateContentStream`, input/output audio transcription configuration, tools, proactivity, and context-window compression. None of the SDK declarations marked deprecated are used by this file, so no source migration was required.

The package declares a `preinstall` command that only prints `preinstall: no-op`. npm blocked it because it is not in `allowScripts`; no allowlist entry was added because the blocked script performs no installation work.

## Functional verification

- API-key validation passed.
- Gemini Live session initialization passed.
- Gemini and Gemma text requests passed.
- Duplicate typed-message routing was fixed so a message reaches only the selected response model.
- Session reconnect was exercised; context restoration no longer triggers an unsolicited Live response.
- The production dependency audit passes with zero findings.
- SystemAudioDump now reports startup failures accurately and separates diagnostic output from PCM data.
- macOS system-audio capture remains blocked by ScreenCaptureKit permission attribution in development and unsigned packaged builds. This is deferred with reproduction details and must be resolved before an Electron checkpoint or release candidate can pass its macOS functional gate.
