const path = require('node:path');
const { fileURLToPath } = require('node:url');
const { getTextResponseProvider } = require('./modelRouting');

const RENDERER_ROOT = path.resolve(__dirname, '..');
const ALLOWED_EXTERNAL_HOSTS = new Set([
    'aistudio.google.com',
    'cheatingdaddy.com',
    'console.groq.com',
    'discord.gg',
    'forms.gle',
    'github.com',
    'ollama.com',
    'www.cheatingdaddy.com',
]);

function assertBoolean(value, name) {
    if (typeof value !== 'boolean') throw new TypeError(`${name} must be a boolean`);
}

function assertPlainObject(value, name) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
        throw new TypeError(`${name} must be an object`);
    }
}

function assertString(value, name, maxLength = 10_000) {
    if (typeof value !== 'string' || value.length > maxLength) {
        throw new TypeError(`${name} must be a string no longer than ${maxLength} characters`);
    }
}

function assertSessionId(value) {
    assertString(value, 'sessionId', 128);
    if (!/^[A-Za-z0-9_-]+$/.test(value)) throw new TypeError('sessionId contains invalid characters');
}

function assertExternalUrl(value) {
    assertString(value, 'url', 2_048);
    const url = new URL(value);
    if (url.protocol !== 'https:' || !ALLOWED_EXTERNAL_HOSTS.has(url.hostname)) {
        throw new TypeError('External URL is not allowed');
    }
}

function assertMediaPayload(value, channel) {
    assertPlainObject(value, `${channel} payload`);
    assertString(value.data, `${channel}.data`, 32 * 1024 * 1024);
    if ('mimeType' in value) assertString(value.mimeType, `${channel}.mimeType`, 128);
    if ('prompt' in value) assertString(value.prompt, `${channel}.prompt`, 20_000);
}

function validateIpcArguments(channel, args) {
    if (channel === 'open-external') assertExternalUrl(args[0]);
    if (['storage:get-session', 'storage:delete-session'].includes(channel)) assertSessionId(args[0]);
    if (channel === 'storage:save-session') {
        assertSessionId(args[0]);
        assertPlainObject(args[1], 'session data');
    }
    if (['storage:set-config', 'storage:set-credentials', 'storage:set-preferences', 'storage:set-keybinds', 'update-keybinds'].includes(channel)) {
        assertPlainObject(args[0], `${channel} value`);
    }
    if (['storage:update-config', 'storage:update-preference'].includes(channel)) assertString(args[0], `${channel} key`, 128);
    if (['storage:set-api-key', 'storage:set-groq-api-key'].includes(channel)) assertString(args[0], `${channel} value`, 8_192);
    if (['send-audio-content', 'send-mic-audio-content', 'send-image-content'].includes(channel)) assertMediaPayload(args[0], channel);
    if (channel === 'send-text-message') {
        assertString(args[0], 'message', 100_000);
        assertString(args[1], 'model', 128);
        getTextResponseProvider(args[1]);
    }
    if (channel === 'update-google-search-setting') assertBoolean(args[0], 'enabled');
    if (channel === 'view-changed') {
        assertString(args[0], 'view', 32);
        if (!['ai-customize', 'assistant', 'customize', 'feedback', 'help', 'history', 'main', 'onboarding'].includes(args[0])) {
            throw new TypeError('view is not allowed');
        }
    }
}

function isPathInside(parentPath, childPath) {
    const relativePath = path.relative(parentPath, childPath);
    return relativePath === '' || (!relativePath.startsWith('..') && !path.isAbsolute(relativePath));
}

function assertTrustedSender(event) {
    const senderFrame = event.senderFrame;
    if (!senderFrame || senderFrame !== event.sender.mainFrame) {
        throw new Error('IPC request rejected: sender is not the main frame');
    }

    let senderPath;
    try {
        senderPath = fileURLToPath(senderFrame.url);
    } catch {
        throw new Error('IPC request rejected: sender is not a local file');
    }

    if (!isPathInside(RENDERER_ROOT, senderPath)) {
        throw new Error('IPC request rejected: sender is outside the renderer root');
    }
}

function secureHandle(ipcMain, channel, handler) {
    ipcMain.handle(channel, (event, ...args) => {
        assertTrustedSender(event);
        validateIpcArguments(channel, args);
        return handler(event, ...args);
    });
}

function secureOn(ipcMain, channel, handler) {
    ipcMain.on(channel, (event, ...args) => {
        try {
            assertTrustedSender(event);
            validateIpcArguments(channel, args);
            handler(event, ...args);
        } catch (error) {
            console.warn(`Rejected IPC message on ${channel}:`, error.message);
        }
    });
}

module.exports = {
    assertTrustedSender,
    assertExternalUrl,
    isPathInside,
    secureHandle,
    secureOn,
    validateIpcArguments,
};
