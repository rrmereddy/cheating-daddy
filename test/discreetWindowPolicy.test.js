const assert = require('node:assert/strict');
const test = require('node:test');

const {
    ALL_WORKSPACES_OPTIONS,
    MAIN_WINDOW_OPTIONS,
    applyDiscreetWindowPolicy,
    createSecureWebPreferences,
} = require('../src/utils/discreetWindowPolicy');

function createWindowDouble() {
    const calls = [];
    const mainWindow = new Proxy(
        {},
        {
            get:
                (_target, method) =>
                (...args) =>
                    calls.push({ method, args }),
        }
    );

    return { calls, mainWindow };
}

function findCall(calls, method) {
    return calls.find(call => call.method === method);
}

test('main window remains a low-clutter transparent overlay', () => {
    assert.deepEqual(MAIN_WINDOW_OPTIONS, {
        resizable: true,
        frame: false,
        transparent: true,
        hasShadow: false,
        roundedCorners: false,
        alwaysOnTop: true,
        backgroundColor: '#00000000',
    });
});

test('renderer stays isolated from Node and Electron internals', () => {
    assert.deepEqual(createSecureWebPreferences('/app/preload.js'), {
        preload: '/app/preload.js',
        nodeIntegration: false,
        contextIsolation: true,
        sandbox: true,
        backgroundThrottling: false,
        webSecurity: true,
        allowRunningInsecureContent: false,
    });
});

test('macOS policy enables capture protection and stays out of Mission Control', () => {
    const { calls, mainWindow } = createWindowDouble();

    applyDiscreetWindowPolicy(mainWindow, 'darwin');

    assert.deepEqual(findCall(calls, 'setContentProtection').args, [true]);
    assert.deepEqual(findCall(calls, 'setVisibleOnAllWorkspaces').args, [true, ALL_WORKSPACES_OPTIONS]);
    assert.deepEqual(findCall(calls, 'setHiddenInMissionControl').args, [true]);
    assert.equal(findCall(calls, 'setSkipTaskbar'), undefined);
});

test('Windows policy preserves taskbar hiding and screen-saver window level', () => {
    const { calls, mainWindow } = createWindowDouble();

    applyDiscreetWindowPolicy(mainWindow, 'win32');

    assert.deepEqual(findCall(calls, 'setContentProtection').args, [true]);
    assert.deepEqual(findCall(calls, 'setSkipTaskbar').args, [true]);
    assert.deepEqual(findCall(calls, 'setAlwaysOnTop').args, [true, 'screen-saver', 1]);
});
