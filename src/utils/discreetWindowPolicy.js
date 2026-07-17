const MAIN_WINDOW_OPTIONS = Object.freeze({
    resizable: true,
    frame: false,
    transparent: true,
    hasShadow: false,
    roundedCorners: false,
    alwaysOnTop: true,
    backgroundColor: '#00000000',
});

const ALL_WORKSPACES_OPTIONS = Object.freeze({ visibleOnFullScreen: true });

function createSecureWebPreferences(preloadPath) {
    return {
        preload: preloadPath,
        nodeIntegration: false,
        contextIsolation: true,
        sandbox: true,
        backgroundThrottling: false,
        webSecurity: true,
        allowRunningInsecureContent: false,
    };
}

function warnPolicyFailure(feature, error) {
    console.warn(`Could not apply discreet window policy (${feature}):`, error.message);
}

function applyDiscreetWindowPolicy(mainWindow, platform = process.platform) {
    mainWindow.setContentProtection(true);
    mainWindow.setVisibleOnAllWorkspaces(true, ALL_WORKSPACES_OPTIONS);

    if (platform === 'darwin') {
        try {
            mainWindow.setHiddenInMissionControl(true);
        } catch (error) {
            warnPolicyFailure('Mission Control', error);
        }
    }

    if (platform === 'win32') {
        try {
            mainWindow.setSkipTaskbar(true);
        } catch (error) {
            warnPolicyFailure('taskbar', error);
        }

        mainWindow.setAlwaysOnTop(true, 'screen-saver', 1);
    }
}

module.exports = {
    ALL_WORKSPACES_OPTIONS,
    MAIN_WINDOW_OPTIONS,
    applyDiscreetWindowPolicy,
    createSecureWebPreferences,
};
