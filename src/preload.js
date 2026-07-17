const { contextBridge, ipcRenderer } = require('electron');

const INVOKE_CHANNELS = new Set([
    'close-session',
    'get-app-version',
    'get-current-session',
    'initialize-cloud',
    'initialize-gemini',
    'initialize-local',
    'open-external',
    'quit-application',
    'send-audio-content',
    'send-image-content',
    'send-mic-audio-content',
    'send-text-message',
    'start-macos-audio',
    'start-new-session',
    'stop-macos-audio',
    'storage:clear-all',
    'storage:delete-all-sessions',
    'storage:delete-session',
    'storage:get-all-sessions',
    'storage:get-api-key',
    'storage:get-config',
    'storage:get-credentials',
    'storage:get-groq-api-key',
    'storage:get-keybinds',
    'storage:get-preferences',
    'storage:get-session',
    'storage:get-today-limits',
    'storage:save-session',
    'storage:set-api-key',
    'storage:set-config',
    'storage:set-credentials',
    'storage:set-groq-api-key',
    'storage:set-keybinds',
    'storage:set-preferences',
    'storage:update-config',
    'storage:update-preference',
    'toggle-window-visibility',
    'update-google-search-setting',
    'window-minimize',
]);

const SEND_CHANNELS = new Set(['log-message', 'update-keybinds', 'view-changed']);
const RECEIVE_CHANNELS = new Set([
    'clear-sensitive-data',
    'click-through-toggled',
    'navigate-next-response',
    'navigate-previous-response',
    'new-response',
    'reconnect-failed',
    'save-conversation-turn',
    'save-screen-analysis',
    'save-session-context',
    'scroll-response-down',
    'scroll-response-up',
    'update-response',
    'update-status',
    'whisper-downloading',
]);

const listenerWrappers = new Map();

function assertAllowed(channels, channel) {
    if (!channels.has(channel)) {
        throw new Error(`IPC channel is not allowed: ${channel}`);
    }
}

function getListenerMap(channel) {
    if (!listenerWrappers.has(channel)) {
        listenerWrappers.set(channel, new Map());
    }
    return listenerWrappers.get(channel);
}

const desktopApi = Object.freeze({
    platform: process.platform,
    invoke(channel, ...args) {
        assertAllowed(INVOKE_CHANNELS, channel);
        return ipcRenderer.invoke(channel, ...args);
    },
    send(channel, ...args) {
        assertAllowed(SEND_CHANNELS, channel);
        ipcRenderer.send(channel, ...args);
    },
    on(channel, listener) {
        assertAllowed(RECEIVE_CHANNELS, channel);
        const wrappedListener = (_event, ...args) => listener(undefined, ...args);
        getListenerMap(channel).set(listener, wrappedListener);
        ipcRenderer.on(channel, wrappedListener);
    },
    removeListener(channel, listener) {
        assertAllowed(RECEIVE_CHANNELS, channel);
        const wrappedListener = getListenerMap(channel).get(listener);
        if (wrappedListener) {
            ipcRenderer.removeListener(channel, wrappedListener);
            getListenerMap(channel).delete(listener);
        }
    },
    removeAllListeners(channel) {
        assertAllowed(RECEIVE_CHANNELS, channel);
        ipcRenderer.removeAllListeners(channel);
        listenerWrappers.delete(channel);
    },
});

contextBridge.exposeInMainWorld('desktopApi', desktopApi);
