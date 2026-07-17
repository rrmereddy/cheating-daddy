const assert = require('node:assert/strict');
const test = require('node:test');

const { assertExternalUrl, isPathInside, validateIpcArguments } = require('../src/utils/ipcSecurity');

test('external links are restricted to approved HTTPS hosts', () => {
    assert.doesNotThrow(() => assertExternalUrl('https://aistudio.google.com/apikey'));
    assert.throws(() => assertExternalUrl('http://aistudio.google.com/apikey'), /not allowed/);
    assert.throws(() => assertExternalUrl('https://aistudio.google.com.evil.example/apikey'), /not allowed/);
});

test('session IDs cannot escape the history directory', () => {
    assert.doesNotThrow(() => validateIpcArguments('storage:get-session', ['session_123']));
    assert.throws(() => validateIpcArguments('storage:get-session', ['../../credentials']), /invalid characters/);
});

test('renderer path checks reject sibling and parent directories', () => {
    assert.equal(isPathInside('/app/src', '/app/src/index.html'), true);
    assert.equal(isPathInside('/app/src', '/app/credentials.json'), false);
    assert.equal(isPathInside('/app/src', '/app/src-evil/index.html'), false);
});

test('media and view payloads are validated', () => {
    assert.doesNotThrow(() => validateIpcArguments('send-audio-content', [{ data: 'AAAA', mimeType: 'audio/pcm' }]));
    assert.throws(() => validateIpcArguments('send-audio-content', [{ mimeType: 'audio/pcm' }]), /data/);
    assert.throws(() => validateIpcArguments('view-changed', ['devtools']), /not allowed/);
});
