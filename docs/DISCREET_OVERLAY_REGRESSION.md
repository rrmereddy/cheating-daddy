# Discreet Overlay Regression Rules

The assistant is a low-clutter personal overlay. Changes to Electron, window creation, capture, packaging, or the renderer must preserve these rules.

## Automated rules

- Content protection is enabled on the main window.
- The window remains frameless, transparent, shadowless, and always on top.
- The window remains visible across macOS Spaces and above full-screen windows.
- The window is hidden from macOS Mission Control where Electron supports it.
- The global visibility shortcut uses `showInactive()` so restoring the overlay does not intentionally steal focus.
- Click-through mode continues to forward pointer movement while ignoring clicks.

Run `npm test` after changing Electron, Forge, `src/utils/window.js`, global shortcuts, or packaging configuration.

## macOS release gate

Unit tests cannot guarantee exclusion from every macOS recorder. Before releasing an Electron upgrade, test the packaged app—not only `npm start`—on the oldest and newest supported macOS versions.

Record the whole display and an individual window with each available capture path:

| Capture path                         | Display capture | Window capture | Overlay excluded | Notes                                       |
| ------------------------------------ | --------------- | -------------- | ---------------- | ------------------------------------------- |
| macOS Screenshot toolbar / QuickTime | Pending         | Pending        | Pending          | Record macOS and Electron versions.         |
| Zoom screen share                    | Pending         | Pending        | Pending          | Test both screen and window sharing.        |
| Microsoft Teams screen share         | Pending         | Pending        | Pending          | Test both screen and window sharing.        |
| Google Meet screen share             | Pending         | Pending        | Pending          | Test browser tab, window, and screen modes. |
| OBS                                  | Pending         | Pending        | Pending          | Test Display Capture and Window Capture.    |

Also verify:

1. The overlay does not appear in Mission Control.
2. The overlay remains available above a full-screen meeting window.
3. Toggling visibility does not focus or raise an unrelated application.
4. Click-through mode does not block meeting controls below the overlay.
5. The app does not flash its Dock icon, show notifications, or create extra windows.
6. Screen and microphone permission prompts are understandable and occur only when needed.

## Platform limitation

`BrowserWindow.setContentProtection(true)` is a best-effort OS facility, not a guarantee. Modern macOS capture software using ScreenCaptureKit may still include protected windows. Describe this behavior as capture-protected where supported, never as undetectable.
