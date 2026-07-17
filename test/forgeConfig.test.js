const assert = require('node:assert/strict');
const test = require('node:test');

const forgeConfig = require('../forge.config');

test('macOS package declares audio capture permission usage', () => {
    assert.equal(
        forgeConfig.packagerConfig.extendInfo.NSAudioCaptureUsageDescription,
        'Cheating Daddy captures system audio when you start an assistant session.'
    );
    assert.equal(
        forgeConfig.packagerConfig.extendInfo.NSMicrophoneUsageDescription,
        'Cheating Daddy uses the microphone when you start an assistant session.'
    );
});
