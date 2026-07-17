# Deferred macOS System Audio Capture

Status: Deferred after Foundation Upgrade Phase 1 on 2026-07-17.

## Summary

`SystemAudioDump` captures macOS system audio through ScreenCaptureKit and streams PCM data to the main process. The arm64 helper works when launched directly from an authorized terminal, but exits with code 1 when launched by development Electron or the unsigned packaged application because macOS does not grant that responsible application Screen & System Audio Recording access reliably.

This issue is not caused by the `@google/genai` 1.52.0 dependency upgrade. Gemini Live session initialization and Google text requests work independently.

## Reproduction

From `npm start` or the unsigned packaged app, starting a session produces:

```text
Starting SystemAudioDump...
Checking permissions...
Screen recording permission required!
Permission denied. Exiting.
```

Running `src/assets/SystemAudioDump` directly from an authorized terminal succeeds, reaches `Entering main loop...`, and streams PCM audio.

## Work completed

- Display-source acquisition failures are caught instead of becoming unhandled promise rejections.
- SystemAudioDump must reach its `Entering main loop...` readiness marker before startup succeeds.
- Human-readable startup output is separated from PCM bytes and is no longer sent to Gemini as audio.
- Immediate exits, spawn errors, and readiness failures return actionable errors to the renderer.
- If screen capture fails after audio starts, the renderer stops SystemAudioDump.
- Unexpected post-startup helper exits update application status.
- Automated tests cover process startup and readiness behavior.

## Signing investigation

The unsigned packaged app has bundle identifier `com.electron.cheating-daddy`. A local ad-hoc signing experiment made the bundle pass static deep-signature verification but failed at launch because Electron Framework and the application had no compatible Apple Team ID under library validation. That experimental Forge configuration was removed and is not part of the committed fix.

## Follow-up requirements

Before advancing an Electron checkpoint or release candidate through its macOS functional gate:

1. Configure a proper Apple Development or Developer ID Application signing identity for the app and embedded helper.
2. Package the native architecture for the test Mac; the current package command produced an x64 app while SystemAudioDump is arm64-only.
3. Grant the signed application Screen & System Audio Recording permission and restart it.
4. Verify SystemAudioDump startup, continuous PCM streaming, stop, cleanup, and permission recovery.
5. Verify screenshot capture after the display-source handler succeeds.
6. Complete the recorder matrix in `DISCREET_OVERLAY_REGRESSION.md` using the packaged app.

Do not treat `npm start` or direct helper execution as sufficient evidence for packaged capture behavior.
