# Foundation Upgrade Plan

## Objective

Move the application from Electron 30 and its older AI dependencies to a current, maintainable foundation without weakening the discreet macOS overlay, capture pipeline, preload isolation, or packaging behavior.

The work is intentionally split into small upgrades. Do not run a broad `npm update`, `npm audit fix --force`, or combine the React migration with this plan.

## Target state

- Node.js 24 LTS and npm 12 remain pinned.
- The production dependency audit has no known high-severity findings and every remaining finding is documented.
- Electron reaches version 43 through tested intermediate majors.
- Electron Forge packages use one consistent version.
- The renderer remains sandboxed with `nodeIntegration: false` and `contextIsolation: true`.
- macOS overlay, audio capture, permissions, packaging, and recorder behavior are verified at every Electron checkpoint.
- Google Gen AI and Transformers.js are upgraded independently from Electron.

## Non-negotiable rules

1. Make one dependency family change per commit.
2. Keep `package.json` and `package-lock.json` together.
3. Never delete or weaken the preload allowlists to make a migration pass.
4. Never restore `nodeIntegration`, disable the sandbox, or disable `webSecurity` as a workaround.
5. Do not claim capture exclusion based only on `npm start`; test a packaged macOS build.
6. Stop at the first failed gate. Fix or revert that phase before continuing.
7. Follow [DISCREET_OVERLAY_REGRESSION.md](./DISCREET_OVERLAY_REGRESSION.md) after any Electron, window, audio, or packaging change.

## Required evidence for every phase

Save the following in the pull request or development notes:

```bash
node --version
npm --version
npm ls --depth=0
npm outdated --long
npm audit --omit=dev
npm run typecheck
npm test
npm start
npm run package
```

Expected runtime versions:

```text
Node: 24.18.x
npm: 12.x
```

`npm start` must be exercised manually; do not treat seeing “Launched Electron app” as sufficient. Open every main view, start and stop a session, use the visibility shortcut, and toggle click-through mode.

## Phase 0: Capture the baseline

### Implementation

1. Start from a clean working tree on a dedicated branch.
2. Run the required evidence commands without changing dependencies.
3. Package the current Electron 30 build.
4. Complete the macOS recorder matrix for the baseline build.
5. Record:
    - macOS version and hardware architecture.
    - Electron version.
    - Whether the build is signed or unsigned.
    - Screen and microphone permission state.
    - Results for QuickTime, Zoom, Meet, Teams, and OBS.

### Exit gate

- Eight current automated tests pass.
- The current package builds and launches.
- Known recorder behavior is documented so later releases can be compared against it.

## Phase 1: Repair the production Google dependency chain

The current `@google/genai` version is `1.2.0`. Upgrade within major version 1 before changing Electron.

### Implementation

```bash
npm install @google/genai@1.52.0
npm dedupe
npm audit --omit=dev
npm run typecheck
npm test
```

Then exercise:

1. API-key validation.
2. Gemini session initialization.
3. Streaming audio input.
4. Screenshot/image requests.
5. Text messages.
6. Session close and reconnect handling.

Search the installed SDK changelog and TypeScript declarations for changed or deprecated APIs used by `src/utils/gemini.js`.

### Exit gate

- Gemini audio, image, and text flows work.
- The `uuid`/`gaxios` production audit finding is gone, or the residual finding is documented with its dependency path.
- No Electron package changed in this phase.

## Phase 2: Normalize Electron Forge 7

The manifest requests Forge `^7.8.1`, while the lockfile may resolve newer Forge 7 packages. Normalize all Forge packages to the same installed 7.x release before changing Electron.

### Implementation

First inspect the resolved family:

```bash
npm ls @electron-forge/cli @electron-forge/core @electron-forge/maker-dmg @electron-forge/plugin-fuses
npm outdated --long
```

Update every direct `@electron-forge/*` dependency to the same current 7.x version. Do not mix Forge versions. For example, if the selected version is `7.11.2`:

```bash
npm install --save-dev \
  @electron-forge/cli@7.11.2 \
  @electron-forge/maker-deb@7.11.2 \
  @electron-forge/maker-dmg@7.11.2 \
  @electron-forge/maker-rpm@7.11.2 \
  @electron-forge/maker-squirrel@7.11.2 \
  @electron-forge/maker-zip@7.11.2 \
  @electron-forge/plugin-auto-unpack-natives@7.11.2 \
  @electron-forge/plugin-fuses@7.11.2
```

Run all required evidence commands and launch the packaged `.app`.

### Exit gate

- All direct Forge packages use the same release.
- Development launch and macOS packaging both pass.
- Native modules remain unpacked from ASAR as configured.
- SystemAudioDump is present in packaged resources.

## Phase 3: Upgrade Electron through checkpoints

Use these checkpoints:

```text
30 → 35 → 39 → 43
```

Do not combine checkpoints. Each checkpoint is its own commit and verification cycle.

### Implementation for each checkpoint

Replace `<major>` with `35`, then `39`, then `43`:

```bash
npm install --save-dev electron@<major>
npm install-scripts ls
npm run typecheck
npm test
npm start
npm run package
```

If npm 12 reports that the new Electron install script is unreviewed:

```bash
npm install-scripts approve electron
npm rebuild electron
```

Remove obsolete Electron versions from `allowScripts` in `package.json`; keep only the resolved version shown by:

```bash
npm ls electron
```

For each major, read the official Electron breaking-changes entries covering every skipped version. Search the codebase for each affected API rather than assuming it is unused:

```bash
rg "BrowserWindow|desktopCapturer|setDisplayMediaRequestHandler|setContentProtection|setVisibleOnAllWorkspaces|setHiddenInMissionControl|globalShortcut|safeStorage|ipcMain|contextBridge" src forge.config.js
```

### Automated gate for each checkpoint

- `npm run typecheck` passes.
- `npm test` passes.
- No renderer file imports or requires Electron.
- The preload exposes only enumerated IPC channels.
- Popup and navigation blocking remain enabled.
- The restrictive CSP remains present.
- `npm run package` succeeds.

### macOS functional gate for each checkpoint

Test the packaged `.app`:

1. First launch and permission prompts.
2. Microphone capture.
3. SystemAudioDump startup, streaming, stop, and cleanup.
4. Screen source selection and screenshot capture.
5. Gemini audio and image flow.
6. Transparent background and absence of window shadow.
7. Always-on-top behavior over a full-screen meeting.
8. Visibility across Spaces.
9. Mission Control behavior.
10. Visibility shortcut restores with `showInactive()`.
11. Click-through allows interaction with the meeting below.
12. Emergency erase hides the window, clears sensitive state, and quits.
13. QuickTime, Zoom, Meet, Teams, and OBS recorder matrix.

### Stop and rollback criteria

Do not advance if any of these occur:

- The overlay becomes visible in a recorder where the baseline excluded it.
- System or microphone audio is missing, distorted, duplicated, or delayed.
- The app steals focus when restored.
- The preload fails or a renderer regains Node access.
- A native module cannot rebuild or package for macOS.
- The packaged app behaves differently from `npm start` without an understood reason.

Revert only the current checkpoint commit, preserve its failure notes, and fix it on the previous working Electron version.

## Phase 4: Upgrade Electron fuses

Upgrade `@electron/fuses` from 1.x to 2.x only after Electron 43 is stable.

### Implementation

```bash
npm install --save-dev @electron/fuses@2
npm run typecheck
npm test
npm run package
```

Confirm every fuse in `forge.config.js` still exists and retains the intended value:

- RunAsNode disabled.
- Cookie encryption enabled.
- NODE_OPTIONS disabled.
- Node CLI inspect arguments disabled.
- Embedded ASAR integrity validation enabled.
- Only load the application from ASAR enabled.

Launch the packaged application; fuse behavior is applied during packaging, so `npm start` is not enough.

## Phase 5: Upgrade Google Gen AI to version 2

Treat this as an SDK migration, not a routine update.

### Implementation

```bash
npm install @google/genai@2
npm run typecheck
npm test
```

Compare the v2 API with every use in `src/utils/gemini.js`. Verify session initialization, streaming event shapes, tool/search configuration, reconnection, cancellation, and error handling. Repeat the complete Gemini functional checks from Phase 1.

### Exit gate

- No deprecated v1 API remains.
- Streaming and reconnect behavior is verified with a real session.
- Production audit results do not regress.

## Phase 6: Upgrade Transformers.js separately

Transformers.js drives local Whisper behavior and may change model loading, tensor/runtime behavior, caching, or ONNX dependencies. Do not combine it with Gemini or Electron changes.

### Implementation

```bash
npm install @huggingface/transformers@4
npm run typecheck
npm test
npm start
npm run package
```

Test:

1. First-time model download and progress UI.
2. Cached model startup while offline.
3. Whisper inference on a fixed audio fixture.
4. Language selection.
5. Cancellation and session shutdown.
6. Packaged ONNX Runtime and native library loading.
7. Apple Silicon and Intel macOS builds when both are supported.

### Exit gate

- A fixed fixture produces an acceptable transcript compared with the pre-upgrade baseline.
- Model downloads do not block the renderer.
- Packaged local transcription works without missing native binaries.

## Phase 7: Resolve remaining audits deliberately

Run both audits:

```bash
npm audit --omit=dev
npm audit
```

For each remaining advisory, record:

- Direct or transitive dependency.
- Production or development-only exposure.
- Whether the vulnerable code path is reachable.
- Available non-breaking and breaking fixes.
- Decision and target milestone.

Use `npm audit fix` only after inspecting its proposed lockfile diff. Never use `npm audit fix --force` for this repository.

## Phase 8: Final release candidate

### Clean-install verification

Use a disposable checkout or CI runner rather than deleting the working tree's dependencies:

```bash
nvm use
npm ci
npm run format:check
npm run typecheck
npm test
npm run package
```

### Final macOS verification

- Test the oldest and newest supported macOS versions.
- Test Intel and Apple Silicon artifacts if both are distributed.
- Test unsigned development and signed/notarized release builds where applicable.
- Complete the full discreet-overlay recorder matrix.
- Verify microphone, screen recording, and accessibility permission recovery after permissions are denied and later granted.
- Confirm credentials, transcripts, and recordings remain local unless the user explicitly selects a cloud provider.

## Completion checklist

- [ ] Baseline evidence captured.
- [ ] Google Gen AI 1.x dependency chain repaired.
- [ ] Forge 7 versions normalized.
- [ ] Electron 35 passed all gates.
- [ ] Electron 39 passed all gates.
- [ ] Electron 43 passed all gates.
- [ ] Electron fuses 2.x verified in a packaged build.
- [ ] Google Gen AI 2.x migrated and tested.
- [ ] Transformers.js 4.x migrated and tested.
- [ ] Production audit findings resolved or documented.
- [ ] Full audit findings triaged.
- [ ] Clean `npm ci` verification passed.
- [ ] macOS recorder matrix completed for the release candidate.
- [ ] Privacy and capture-protection limitations documented accurately.

## Reference documentation

- [Electron security checklist](https://www.electronjs.org/docs/latest/tutorial/security)
- [Electron breaking changes](https://www.electronjs.org/docs/latest/breaking-changes)
- [Electron releases](https://releases.electronjs.org/)
- [Electron Forge documentation](https://www.electronforge.io/)
- [Node.js release schedule](https://nodejs.org/en/about/previous-releases)
