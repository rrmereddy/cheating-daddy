const test = require('node:test');
const assert = require('node:assert/strict');
const { DEFAULT_TEXT_RESPONSE_MODEL, getTextResponseProvider } = require('../src/utils/modelRouting');
const { validateIpcArguments } = require('../src/utils/ipcSecurity');

test('text response models route to exactly one provider', () => {
    assert.equal(getTextResponseProvider(DEFAULT_TEXT_RESPONSE_MODEL), 'google');
    assert.equal(getTextResponseProvider('gemma-4-26b-a4b-it'), 'gemma');
    assert.equal(getTextResponseProvider('qwen/qwen3-32b'), 'groq');
    assert.throws(() => getTextResponseProvider('gemini-3.1-flash-live-preview'), /Unsupported/);
    assert.throws(() => getTextResponseProvider('gemini-2.5-flash'), /Unsupported/);
});

test('text message IPC requires a supported model', () => {
    assert.doesNotThrow(() => validateIpcArguments('send-text-message', ['hello', 'gemini-3.5-flash']));
    assert.throws(() => validateIpcArguments('send-text-message', ['hello', 'unknown-model']), /Unsupported/);
    assert.throws(() => validateIpcArguments('send-text-message', ['hello']), /model/);
});
